import type { ELK } from 'elkjs/lib/elk-api.js'
import type { Group, Ref, Table } from '@erdy/core/schema/model'
import type { ElkNode } from 'elkjs/lib/elk-api.js'
import type { Positions } from './positions'
import { sizeOf, GROUP_PAD, GROUP_HEAD } from './geometry'

let workerUrl: string | undefined
/** Lays out in a Web Worker, so large schemas do not freeze the page. Call before the first layout. */
export function setLayoutWorker(url: string) {
  workerUrl = url
}

type Engine = Pick<ELK, 'layout'>

const loadBundled = async (): Promise<Engine> => {
  const { default: Bundled } = await import('elkjs/lib/elk.bundled.js')
  return new Bundled()
}

/** Falls back to the main thread if the worker cannot start, e.g. its file is gone after a deployment. */
const loadInWorker = async (url: string): Promise<Engine> => {
  const { default: Api } = await import('elkjs/lib/elk-api.js')
  const worker = new Worker(url)
  const broken = new Promise<never>((_, reject) => worker.addEventListener('error', reject))
  broken.catch(() => {})
  const elk = new Api({ workerFactory: () => worker })
  let fallback: Promise<Engine> | undefined
  return {
    layout: (graph) => Promise.race([elk.layout(graph), broken]).catch(async () => (await (fallback ??= loadBundled())).layout(graph)),
  }
}

// the layout engine is large, so it is downloaded on first use
let engine: Promise<Engine> | undefined
const getElk = () => (engine ??= (workerUrl ? loadInWorker(workerUrl) : loadBundled()).catch((error) => {
  engine = undefined
  throw error
}))

// ELK does not pass spacing down to child groups, so repeat it per group
const SPACING = { 'elk.spacing.nodeNode': '40', 'elk.layered.spacing.nodeNodeBetweenLayers': '90' }
const LAYERED = { 'elk.algorithm': 'layered', 'elk.direction': 'RIGHT', 'elk.separateConnectedComponents': 'true' }
const GROUP_INSET = `[top=${GROUP_PAD + GROUP_HEAD},left=${GROUP_PAD},bottom=${GROUP_PAD},right=${GROUP_PAD}]`

/** Above this many tables, groups are packed as tiles: less flow between them, a far smaller picture. */
const PACK_ABOVE = 50

const leaf = (t: Table) => ({ id: t.name, ...sizeOf(t) })

/** Changes only when the automatic layout would. */
export const layoutKey = (tables: Table[], refs: Ref[], groups: Group[]) => JSON.stringify([
  tables.map((t) => [t.name, sizeOf(t)]),
  refs.map((r) => [r.from.table, r.to.table, r.op]),
  groups.map((g) => [g.name, g.tables]),
])

/** Referenced tables go to the left. */
const edgesOf = (refs: Ref[]) => refs.map((r, i) => {
  const [parent, child] = r.op === '<' ? [r.from, r.to] : [r.to, r.from]
  return { id: `e${i}`, sources: [parent.table], targets: [child.table] }
})

/** Lays out each group on its own, then places the group frames side by side in rows. */
async function packLayout(tables: Table[], refs: Ref[], groups: Group[]): Promise<Positions> {
  const elk = await getElk()
  const grouped = new Set(groups.flatMap((g) => g.tables))
  const blocks = [
    ...groups.map((g) => ({ members: tables.filter((t) => g.tables.includes(t.name)), padding: GROUP_INSET })),
    { members: tables.filter((t) => !grouped.has(t.name)), padding: '[top=0,left=0,bottom=0,right=0]' },
  ].filter((b) => b.members.length)
  const laid = await Promise.all(blocks.map(({ members, padding }): Promise<ElkNode> => {
    const names = new Set(members.map((t) => t.name))
    return elk.layout({
      id: 'block',
      layoutOptions: {
        ...LAYERED, 'elk.padding': padding, 'elk.aspectRatio': '1.4',
        'elk.spacing.nodeNode': '24', 'elk.layered.spacing.nodeNodeBetweenLayers': '60',
      },
      children: members.map(leaf),
      edges: edgesOf(refs.filter((r) => names.has(r.from.table) && names.has(r.to.table))),
    })
  }))
  const packed = await elk.layout({
    id: 'root',
    layoutOptions: { 'elk.algorithm': 'rectpacking', 'elk.aspectRatio': '1.6', 'elk.spacing.nodeNode': '80' },
    children: laid.map((block, i) => ({ id: `${i}`, width: block.width!, height: block.height! })),
  })
  return Object.fromEntries(packed.children!.flatMap((at) =>
    laid[Number(at.id)].children!.map((c): [string, { x: number; y: number }] => [c.id, { x: at.x! + c.x!, y: at.y! + c.y! }])))
}

export async function autoLayout(tables: Table[], refs: Ref[], groups: Group[] = []): Promise<Positions> {
  const filled = groups.filter((g) => tables.some((t) => g.tables.includes(t.name)))
  if (tables.length > PACK_ABOVE && filled.length > 1) return packLayout(tables, refs, filled)
  const grouped = new Set(groups.flatMap((g) => g.tables))
  const elk = await getElk()
  const graph = await elk.layout({
    id: 'root',
    layoutOptions: { ...LAYERED, ...SPACING, 'elk.hierarchyHandling': 'INCLUDE_CHILDREN' },
    children: [
      ...groups.map((g, i) => ({
        id: `group:${i}`,
        layoutOptions: { 'elk.padding': GROUP_INSET, ...SPACING },
        children: tables.filter((t) => g.tables.includes(t.name)).map(leaf),
      })),
      ...tables.filter((t) => !grouped.has(t.name)).map(leaf),
    ],
    edges: edgesOf(refs),
  })
  // positions inside a group are relative to the group
  const flat = graph.children!.flatMap((n): [string, { x: number; y: number }][] =>
    n.id.startsWith('group:') ? n.children!.map((c) => [c.id, { x: n.x! + c.x!, y: n.y! + c.y! }]) : [[n.id, { x: n.x!, y: n.y! }]])
  return Object.fromEntries(flat)
}

/** Keeps pinned positions; new tables go below to avoid overlap. */
export function merge(tables: Table[], auto: Positions, pinned: Positions): Positions {
  const fixed = tables.filter((t) => pinned[t.name])
  if (!fixed.length) return auto
  const fresh = tables.filter((t) => !pinned[t.name])
  const bottom = Math.max(...fixed.map((t) => pinned[t.name].y + sizeOf(t).height))
  const left = Math.min(...fixed.map((t) => pinned[t.name].x))
  const x0 = Math.min(...fresh.map((t) => auto[t.name].x))
  const y0 = Math.min(...fresh.map((t) => auto[t.name].y))
  return Object.fromEntries(tables.map((t) => [
    t.name,
    pinned[t.name] ?? { x: left + auto[t.name].x - x0, y: bottom + 40 + auto[t.name].y - y0 },
  ]))
}
