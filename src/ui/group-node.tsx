import type { NodeProps } from '@xyflow/react'
import type { GroupNodeType } from './types'

export default function GroupNode({ data: { group } }: NodeProps<GroupNodeType>) {
  return (
    <div className="group" title={group.note || undefined} style={{ width: group.width, height: group.height, borderColor: group.color, background: `color-mix(in srgb, ${group.color} 8%, transparent)` }}>
      <div style={{ color: group.color }}>{group.name}</div>
    </div>
  )
}
