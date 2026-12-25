import { getSmoothStepPath, Position } from '@xyflow/system'
import type { Column, Group, RelationOp, StickyNote, Table } from '@erdy/core/schema/model'
import type { Positions } from './positions'

export type Side = 'l' | 'r'
export interface Box {
  x: number
  y: number
  width: number
  height: number
}
export interface EdgeEnds {
  sx: number
  sy: number
  tx: number
  ty: number
  sourceSide: Side
  targetSide: Side
}
export interface GroupBox extends Box {
  name: string
  note: string
  color: string
}

export const HEADER = 34
export const ROW = 26
export const CHAR = 7.3 // width of one 12px monospace character

export const badges = (c: Column) => [c.pk && 'PK', c.unique && 'UQ', (c.refs.length || c.fk) && 'FK', c.check && 'CK', c.note && 'ⓘ'].filter(Boolean).join(' ')
export const typeLabel = (c: Pick<Column, 'type' | 'nullable'>) => c.type + (c.nullable ? '?' : '')

const MAX_DEFAULT = 24
/** Long defaults are cut so tables do not stretch. */
export function defaultLabel(c: Pick<Column, 'def'>): string {
  if (c.def == null) return ''
  const chars = [...c.def]
  return ` = ${chars.length > MAX_DEFAULT ? `${chars.slice(0, MAX_DEFAULT - 1).join('')}…` : c.def}`
}

export function sizeOf(table: Table) {
  const row = Math.max(0, ...table.columns.map((c) => c.name.length + typeLabel(c).length + defaultLabel(c).length + badges(c).length + 4))
  const width = Math.ceil(Math.max(180, row * CHAR + 24, tableTitle(table).length * 8.5 + 48))
  return { width, height: HEADER + ROW * table.columns.length + 4 }
}

const ENDS: Record<RelationOp, [string, string]> = { '>': ['n', '1'], '<': ['1', 'n'], '-': ['1', '1'], '<>': ['n', 'n'] }

export function sides(a: Box, b: Box, self: boolean): [Side, Side] {
  if (self) return ['r', 'r']
  if (a.x + a.width < b.x) return ['r', 'l']
  if (b.x + b.width < a.x) return ['l', 'r']
  return ['r', 'r']
}

export function edgePath({ sx, sy, tx, ty, sourceSide, targetSide }: EdgeEnds): string {
  const pos = (s: Side) => (s === 'l' ? Position.Left : Position.Right)
  const [path] = getSmoothStepPath({
    sourceX: sx, sourceY: sy, targetX: tx, targetY: ty,
    sourcePosition: pos(sourceSide), targetPosition: pos(targetSide), borderRadius: 8, offset: 24,
  })
  return path
}

export function endLabels(op: RelationOp, { sx, sy, tx, ty, sourceSide, targetSide }: EdgeEnds) {
  const [a, b] = ENDS[op]
  const dx = (s: Side) => (s === 'l' ? -10 : 10)
  return [
    { text: a, x: sx + dx(sourceSide), y: sy - 5 },
    { text: b, x: tx + dx(targetSide), y: ty - 5 },
  ]
}

export const GROUP_PAD = 16
export const GROUP_HEAD = 22

export function groupBoxes(groups: Group[], tables: Table[], positions: Positions): GroupBox[] {
  return groups.flatMap((g) => {
    const boxes = g.tables.flatMap((name) => {
      const table = tables.find((t) => t.name === name)
      return table && positions[name] ? [{ ...positions[name], ...sizeOf(table) }] : []
    })
    if (!boxes.length) return []
    const x = Math.min(...boxes.map((b) => b.x)) - GROUP_PAD
    const y = Math.min(...boxes.map((b) => b.y)) - GROUP_PAD - GROUP_HEAD
    const width = Math.max(...boxes.map((b) => b.x + b.width)) + GROUP_PAD - x
    const height = Math.max(...boxes.map((b) => b.y + b.height)) + GROUP_PAD - y
    return [{ name: g.name, note: g.note, color: g.color || '#64748b', x, y, width, height }]
  })
}

export const tableTitle = (t: Table) => (t.alias ? `${t.name} (${t.alias})` : t.name)

export const NOTE_WIDTH = 220
export const NOTE_LINE = 17
const NOTE_CHARS = 28

/** Note text wrapped by words, so the screen and the image break it alike. */
export function noteLines(text: string): string[] {
  return text.split('\n').flatMap((line) => {
    const out: string[] = []
    let current = ''
    for (const word of line.split(' ').flatMap((w) => w.match(new RegExp(`.{1,${NOTE_CHARS}}`, 'gu')) ?? [''])) {
      const next = current ? `${current} ${word}` : word
      if (next.length <= NOTE_CHARS) current = next
      else {
        out.push(current)
        current = word
      }
    }
    return [...out, current]
  })
}

export const noteSize = (note: StickyNote) => ({ width: NOTE_WIDTH, height: 36 + NOTE_LINE * noteLines(note.text).length })
export const noteId = (name: string) => `note:${name}`

/** Dragged notes stay; the others stack to the left of the tables. */
export function placeNotes(notes: StickyNote[], tables: Table[], positions: Positions, pinned: Positions): Positions {
  const placed = tables.flatMap((t) => positions[t.name] ?? [])
  const x = placed.length ? Math.min(...placed.map((p) => p.x)) - NOTE_WIDTH - 60 : 0
  let y = placed.length ? Math.min(...placed.map((p) => p.y)) : 0
  return Object.fromEntries(notes.map((note) => {
    const id = noteId(note.name)
    const at = pinned[id] ?? { x, y }
    y += noteSize(note).height + 24
    return [id, at]
  }))
}
