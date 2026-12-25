// Tooltips of columns and table names.
import type { Translate } from '@erdy/core/i18n'
import type { Column, Table } from '@erdy/core/schema/model'

export const columnHint = (c: Column, t: Translate): string | undefined => [
  c.enum ? `${c.enum.name}: ${c.enum.values.join(' | ')}` : c.custom && `${c.custom} = ${c.base}`,
  c.def && t('diagram.default', { value: c.def }),
  c.check && `check: ${c.check}`,
  c.note,
].filter(Boolean).join('\n') || undefined

export const tableHint = (t: Table): string | undefined => [
  t.note,
  ...t.indexes.map((i) => `${i.unique ? 'unique' : 'index'}${i.type ? ` ${i.type}` : ''} (${i.columns.join(', ')})`),
  ...t.checks.map((c) => `check: ${c}`),
  ...(t.records ?? []).slice(0, 5).map((row) => `data: ${JSON.stringify(row)}`),
].filter(Boolean).join('\n') || undefined
