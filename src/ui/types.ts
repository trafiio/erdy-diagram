import type { Edge, Node } from '@xyflow/react'
import type { GroupBox } from '../model/geometry'
import type { Ref, StickyNote, Table } from '@erdy/core/schema/model'

export type TableNodeType = Node<{ table: Table; lit?: string[] }, 'table'>
export type GroupNodeType = Node<{ group: GroupBox }, 'group'>
export type NoteNodeType = Node<{ note: StickyNote }, 'note'>
export type DiagramNode = TableNodeType | GroupNodeType | NoteNodeType
export type RelationEdgeType = Edge<{ ref: Ref; tables: Record<string, Table> }, 'relation'>
