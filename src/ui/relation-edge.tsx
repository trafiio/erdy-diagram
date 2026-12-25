import { BaseEdge, useInternalNode, type EdgeProps, type InternalNode } from '@xyflow/react'
import { edgeEnds } from '../model/edges'
import { sizeOf, edgePath, endLabels } from '../model/geometry'
import type { RelationEdgeType } from './types'

export default function RelationEdge({ source, target, data }: EdgeProps<RelationEdgeType>) {
  const a = useInternalNode(source), b = useInternalNode(target)
  if (!a || !b || !data) return null
  const { ref, tables } = data
  const place = (n: InternalNode, name: string) => ({ ...n.internals.positionAbsolute, ...sizeOf(tables[name]), table: tables[name] })
  const p = edgeEnds(ref, place(a, source), place(b, target))
  return (
    <>
      <BaseEdge path={edgePath(p)} />
      {endLabels(ref.op, p).map((l, i) => <text key={i} className="card" x={l.x} y={l.y} textAnchor="middle">{l.text}</text>)}
    </>
  )
}
