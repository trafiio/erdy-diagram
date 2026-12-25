import { UNGROUPED } from '../model/focus'
import type { Schema } from '@erdy/core/schema/model'
import { Icon } from './icon'
import { Menu } from './menu'
import { useLabels } from './labels'

interface Props {
  schema: Schema
  hidden: ReadonlySet<string>
  onChange: (hidden: ReadonlySet<string>) => void
}

/** Shows or hides table groups; only offered when the schema has some. */
export default function GroupFilter({ schema, hidden, onChange }: Props) {
  const labels = useLabels()
  if (!schema.groups.length) return null
  const grouped = new Set(schema.groups.flatMap((g) => g.tables))
  const entries = [
    ...schema.groups.map((g) => ({ key: g.name, label: g.name, count: g.tables.length })),
    ...(grouped.size < schema.tables.length ? [{ key: UNGROUPED, label: labels.ungrouped, count: schema.tables.length - grouped.size }] : []),
  ]
  const toggle = (key: string) => {
    const next = new Set(hidden)
    if (!next.delete(key)) next.add(key)
    onChange(next)
  }
  const off = entries.filter((e) => hidden.has(e.key)).length
  return (
    <Menu className="up" label={labels.groups} buttonClass={off ? 'ghost keep active' : 'ghost keep'}
      trigger={<><Icon name="filter" /><span className="long">{labels.groups}</span>{off ? ` ${entries.length - off}/${entries.length}` : ''}</>}>
      {entries.map((e) => (
        <label key={e.key} className="check" data-keep>
          <input type="checkbox" checked={!hidden.has(e.key)} onChange={() => toggle(e.key)} />
          <span>{e.label}</span><small>{e.count}</small>
        </label>
      ))}
      <button type="button" data-keep disabled={!off} onClick={() => onChange(new Set())}>{labels.showAll}</button>
    </Menu>
  )
}
