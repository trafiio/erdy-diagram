import type { Schema, Table } from '@erdy/core/schema/model'
import { HEADER, ROW, sizeOf, type Box } from './geometry'
import type { Positions } from './positions'

export interface Thumbnail {
  viewBox: string
  tables: { table: Table; box: Box; headerLine: string; rows: { key: string; x: number; y: number; width: number }[] }[]
  links: { id: string; path: string }[]
}

const center = (b: Box) => [b.x + b.width / 2, b.y + b.height / 2]

export function thumbnail(schema: Schema, positions: Positions): Thumbnail {
  const boxes = Object.fromEntries(schema.tables.map((t) => [t.name, { ...positions[t.name], ...sizeOf(t) }]))
  const list = Object.values(boxes)
  const x = Math.min(...list.map((b) => b.x)), y = Math.min(...list.map((b) => b.y))
  const right = Math.max(...list.map((b) => b.x + b.width)), bottom = Math.max(...list.map((b) => b.y + b.height))
  // minimum frame, so one or two tables are not blown up
  const w = Math.max(700, right - x), h = Math.max(320, bottom - y)
  const cx = x + (right - x) / 2, cy = y + (bottom - y) / 2
  return {
    viewBox: `${cx - w / 2 - 30} ${cy - h / 2 - 30} ${w + 60} ${h + 60}`,
    tables: schema.tables.map((table) => {
      const box = boxes[table.name]
      return {
        table, box,
        headerLine: `M${box.x} ${box.y + HEADER}h${box.width}`,
        rows: table.columns.map((c, i) => ({ key: c.name, x: box.x + 14, y: box.y + HEADER + 9 + ROW * i, width: box.width * 0.6 })),
      }
    }),
    links: schema.refs.map((r) => {
      const [ax, ay] = center(boxes[r.from.table]), [bx, by] = center(boxes[r.to.table])
      return { id: r.id, path: `M${ax} ${ay}H${(ax + bx) / 2}V${by}H${bx}` }
    }),
  }
}
