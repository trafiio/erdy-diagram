import { useEffect, useState } from 'react'
import { autoLayout, merge } from '../model/layout'
import type { Positions } from '../model/positions'
import { thumbnail } from '../model/thumbnail'
import type { Schema } from '@erdy/core/schema/model'

export default function Thumbnail({ schema, positions }: { schema: Schema; positions: Positions }) {
  const [placed, setPlaced] = useState<Positions | null>(null)
  useEffect(() => {
    let live = true
    autoLayout(schema.tables, schema.refs, schema.groups)
      .then((auto) => live && setPlaced(merge(schema.tables, auto, positions)), () => {})
    return () => { live = false }
  }, [schema])

  if (!placed || !schema.tables.length) return null
  const { viewBox, tables, links } = thumbnail(schema, placed)

  return (
    <svg viewBox={viewBox} width="100%" height="100%" aria-hidden="true">
      {links.map((l) => <path key={l.id} d={l.path} fill="none" stroke="var(--edge)" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />)}
      {tables.map(({ table, box, headerLine, rows }) => (
        <g key={table.name}>
          <rect x={box.x} y={box.y} width={box.width} height={box.height} rx="10" fill="var(--bg)" stroke="var(--line)" vectorEffect="non-scaling-stroke" />
          <path d={headerLine} stroke={table.color || 'var(--accent)'} strokeWidth="2" vectorEffect="non-scaling-stroke" />
          {rows.map((r) => <rect key={r.key} x={r.x} y={r.y} width={r.width} height="8" rx="4" fill="var(--dot)" />)}
        </g>
      ))}
    </svg>
  )
}
