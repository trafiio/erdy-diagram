import type { Ref, Schema } from '@erdy/core/schema/model'

/** Filter key for tables that are in no group; a group cannot be named this. */
export const UNGROUPED = ''

/** The schema without the tables of hidden groups. */
export function visibleSchema(schema: Schema, hidden: ReadonlySet<string>): Schema {
  if (!hidden.size) return schema
  const groupOf = new Map(schema.groups.flatMap((g) => g.tables.map((name): [string, string] => [name, g.name])))
  const tables = schema.tables.filter((t) => !hidden.has(groupOf.get(t.name) ?? UNGROUPED))
  const shown = new Set(tables.map((t) => t.name))
  return {
    ...schema,
    tables,
    refs: schema.refs.filter((r) => shown.has(r.from.table) && shown.has(r.to.table)),
    groups: schema.groups.filter((g) => !hidden.has(g.name)),
  }
}

/** The selected tables and those a relation away; null when nothing is selected. */
export function focusedTables(refs: Ref[], selected: ReadonlySet<string>): Set<string> | null {
  if (!selected.size) return null
  const out = new Set(selected)
  for (const { from, to } of refs) {
    if (selected.has(from.table)) out.add(to.table)
    if (selected.has(to.table)) out.add(from.table)
  }
  return out
}
