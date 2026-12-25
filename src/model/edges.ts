// Shared by the on-screen diagram and the exported image.
import type { Ref, Table } from '@erdy/core/schema/model'
import { HEADER, ROW, sides, type Box, type EdgeEnds } from './geometry'

export interface PlacedTable extends Box {
  table: Table
}

const rowY = (placed: PlacedTable, column: string) =>
  placed.y + HEADER + ROW * placed.table.columns.findIndex((c) => c.name === column) + ROW / 2

export function edgeEnds(ref: Ref, from: PlacedTable, to: PlacedTable): EdgeEnds {
  const [sourceSide, targetSide] = sides(from, to, ref.from.table === ref.to.table)
  return {
    sx: from.x + (sourceSide === 'r' ? from.width : 0), sy: rowY(from, ref.from.column),
    tx: to.x + (targetSide === 'r' ? to.width : 0), ty: rowY(to, ref.to.column),
    sourceSide, targetSide,
  }
}
