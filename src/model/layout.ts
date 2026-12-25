import type { ELK } from 'elkjs/lib/elk-api.js'
import type { Group, Ref, Table } from '@erdy/core/schema/model'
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

/** Changes only when the automatic layout would. */
export const layoutKey = (tables: Table[], refs: Ref[], groups: Group[]) => JSON.stringify([
  tables.map((t) => [t.name, sizeOf(t)]),
  refs.map((r) => [r.from.table, r.to.table, r.op]),
  groups.map((g) => [g.name, g.tables]),
])

/** Referenced tables go to the left. */
export async function autoLayout(tables: Table[], refs: Ref[], groups: Group[] = []): Promise<Positions> {
  const leaf = (t: Table) => ({ id: t.name, ...sizeOf(t) })
  const grouped = new Set(groups.flatMap((g) => g.tables))
  const elk = await getElk()
  const graph = await elk.layout({
    id: 'root',
    layoutOptions: {
      'elk.algorithm': 'layered',
      'elk.direction': 'RIGHT',
      ...SPACING,
      'elk.separateConnectedComponents': 'true',
      'elk.hierarchyHandling': 'INCLUDE_CHILDREN',
    },
    children: [
      ...groups.map((g, i) => ({
        id: `group:${i}`,
        layoutOptions: { 'elk.padding': `[top=${GROUP_PAD + GROUP_HEAD},left=${GROUP_PAD},bottom=${GROUP_PAD},right=${GROUP_PAD}]`, ...SPACING },
        children: tables.filter((t) => g.tables.includes(t.name)).map(leaf),
      })),
      ...tables.filter((t) => !grouped.has(t.name)).map(leaf),
    ],
    edges: refs.map((r, i) => {
      const [parent, child] = r.op === '<' ? [r.from, r.to] : [r.to, r.from]
      return { id: `e${i}`, sources: [parent.table], targets: [child.table] }
    }),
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
