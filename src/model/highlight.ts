import type { Ref } from '@erdy/core/schema/model'

export interface ColumnAt {
  table: string
  column: string
}

const uses = (ref: Ref, { table, column }: ColumnAt) =>
  [ref.from, ref.to].some((end) => end.table === table && end.columns.includes(column))

/** The relations under the pointer: the hovered line, or every one through the hovered column. */
export const activeRefs = (refs: Ref[], line: string | null, at: ColumnAt | null): Ref[] =>
  refs.filter((ref) => ref.id === line || (!!at && uses(ref, at)))

/** Both ends of the active relations, and the hovered column even if nothing refers to it. */
export function litColumns(active: Ref[], at: ColumnAt | null, table: string): string[] | undefined {
  const lit = active.flatMap((ref) => [ref.from, ref.to]).filter((end) => end.table === table).flatMap((end) => end.columns)
  if (at?.table === table) lit.push(at.column)
  return lit.length ? lit : undefined
}

export function edgeEmphasis(ref: Ref, active: Ref[], selected: ReadonlySet<string>): 'hovered' | 'related' | null {
  if (active.includes(ref)) return 'hovered'
  return selected.has(ref.from.table) || selected.has(ref.to.table) ? 'related' : null
}

export const sameSelection = (selected: ReadonlySet<string>, names: string[]) =>
  names.length === selected.size && names.every((name) => selected.has(name))
