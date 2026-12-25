import type { Ref } from '@erdy/core/schema/model'

export const litColumns = (active: Ref | undefined, table: string): string[] | undefined =>
  active && [active.from, active.to].filter((end) => end.table === table).flatMap((end) => end.columns)

export function edgeEmphasis(ref: Ref, hovered: string | null, selected: ReadonlySet<string>): 'hovered' | 'related' | null {
  if (ref.id === hovered) return 'hovered'
  return selected.has(ref.from.table) || selected.has(ref.to.table) ? 'related' : null
}

export const sameSelection = (selected: ReadonlySet<string>, names: string[]) =>
  names.length === selected.size && names.every((name) => selected.has(name))
