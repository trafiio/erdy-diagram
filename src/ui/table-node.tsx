import { useLabels } from './labels'
import { Handle, Position, type NodeProps } from '@xyflow/react'
import { columnHint, tableHint } from '../model/describe'
import { HEADER, ROW, sizeOf, badges, typeLabel, defaultLabel, tableTitle } from '../model/geometry'
import type { TableNodeType } from './types'

export default function TableNode({ data: { table, lit }, selected }: NodeProps<TableNodeType>) {
  const labels = useLabels()
  return (
    <div className={selected ? 'table selected' : 'table'} style={{ ...sizeOf(table) }}>
      <div className={table.color ? 'table-name tinted' : 'table-name'} style={{ height: HEADER, '--table': table.color || undefined } as React.CSSProperties} title={tableHint(table)}>
        {tableTitle(table)}{table.note || table.records ? ' ⓘ' : ''}
      </div>
      {table.columns.map((c) => (
        <div className={lit?.includes(c.name) ? 'row lit' : 'row'} key={c.name} data-column={c.name} style={{ height: ROW }} title={columnHint(c, labels.default)}>
          <span className={c.pk ? 'col pk' : 'col'}>{c.name} <small>{badges(c)}</small></span>
          <span className="type"><span className={c.custom ? 'custom' : undefined}>{typeLabel(c)}</span><span className="default">{defaultLabel(c)}</span></span>
          {(['l', 'r'] as const).map((s) => (['source', 'target'] as const).map((kind) => (
            <Handle key={kind + s} id={`${kind}:${c.name}:${s}`} type={kind}
              position={s === 'l' ? Position.Left : Position.Right} isConnectable={false} />
          )))}
        </div>
      ))}
    </div>
  )
}
