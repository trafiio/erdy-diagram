import { useState, type MouseEvent } from 'react'
import { ReactFlow, Background, Panel, useReactFlow, type Node, type NodeChangeset } from '@xyflow/react'
import { sizeOf, groupBoxes, noteId, noteSize } from '../model/geometry'
import { focusedTables, visibleSchema } from '../model/focus'
import { edgeEmphasis, litColumns, sameSelection } from '../model/highlight'
import type { Positions } from '../model/positions'
import type { Schema } from '@erdy/core/schema/model'
import GroupFilter from './group-filter'
import GroupNode from './group-node'
import NoteNode from './note-node'
import RelationEdge from './relation-edge'
import TableNode from './table-node'
import Toolbar from './toolbar'
import type { DiagramNode, RelationEdgeType } from './types'

const nodeTypes = { table: TableNode, group: GroupNode, note: NoteNode }
const edgeTypes = { relation: RelationEdge }

interface Props {
  schema: Schema
  positions: Positions
  onNodesChange: (changes: NodeChangeset<Node>) => void
  onDragStop: () => void
  onArrange: (() => void) | null
  /** double-click on a table, optionally on one of its columns */
  onJump: (table: string, column?: string) => void
  /** names of the groups filtered out */
  hidden: ReadonlySet<string>
  onHidden: (hidden: ReadonlySet<string>) => void
}

export default function Diagram({ schema: full, positions, onNodesChange, onDragStop, onArrange, onJump, hidden, onHidden }: Props) {
  const [hovered, setHovered] = useState<string | null>(null)
  const [selected, setSelected] = useState<Set<string>>(() => new Set())
  const [focus, setFocus] = useState(false)
  const flow = useReactFlow()
  const schema = visibleSchema(full, hidden)
  const near = focus ? focusedTables(schema.refs, selected) : null
  const filterGroups = (next: ReadonlySet<string>) => {
    onHidden(next)
    setTimeout(() => flow.fitView({ duration: 250 }), 60)
  }
  const tables = Object.fromEntries(schema.tables.map((t) => [t.name, t]))
  // both ends of the hovered relation light up
  const active = schema.refs.find((r) => r.id === hovered)
  const nodes: DiagramNode[] = [
    ...groupBoxes(schema.groups, schema.tables, positions).map((g): DiagramNode => ({
      id: `group:${g.name}`, type: 'group', position: { x: g.x, y: g.y }, data: { group: g },
      width: g.width, height: g.height, measured: { width: g.width, height: g.height },
      draggable: false, selectable: false, zIndex: -1,
    })),
    ...schema.tables.filter((t) => positions[t.name]).map((t): DiagramNode => ({
      id: t.name, type: 'table', position: positions[t.name], data: { table: t, lit: litColumns(active, t.name) }, selected: selected.has(t.name),
      ...sizeOf(t), measured: sizeOf(t), className: near && !near.has(t.name) ? 'dim' : undefined,
    })),
    ...schema.notes.filter((n) => positions[noteId(n.name)]).map((n): DiagramNode => ({
      id: noteId(n.name), type: 'note', position: positions[noteId(n.name)], data: { note: n }, selectable: false,
      ...noteSize(n), measured: noteSize(n),
    })),
  ]
  const edges = schema.refs.filter((r) => positions[r.from.table] && positions[r.to.table]).map((r): RelationEdgeType => {
    // the hovered line is drawn on top so it shows fully where lines overlap
    const emphasis = edgeEmphasis(r, hovered, selected)
    return {
      id: r.id, type: 'relation', source: r.from.table, target: r.to.table,
      sourceHandle: `source:${r.from.column}:r`, targetHandle: `target:${r.to.column}:l`,
      data: { ref: r, tables },
      ...(emphasis && { className: emphasis, zIndex: emphasis === 'hovered' ? 2 : 1 }),
      ...(near && !emphasis && { className: 'dim' }),
    }
  })
  // selection lives here; position changes go to the parent
  const change = (changes: NodeChangeset<DiagramNode>) => {
    const next = changes.applyTo(nodes)
    const names = next.filter((n) => n.type === 'table' && n.selected).map((n) => n.id)
    if (!sameSelection(selected, names)) setSelected(new Set(names))
    onNodesChange(changes as unknown as NodeChangeset<Node>)
  }
  const jump = (event: MouseEvent, node: DiagramNode) => {
    if (node.type === 'table') onJump(node.id, (event.target as Element).closest<HTMLElement>('[data-column]')?.dataset.column)
  }
  return (
    <ReactFlow<DiagramNode, RelationEdgeType> nodes={nodes} edges={edges} nodeTypes={nodeTypes} edgeTypes={edgeTypes}
      onNodesChange={change} onNodeDoubleClick={jump} zoomOnDoubleClick={false}
      onEdgeMouseEnter={(_, edge) => setHovered(edge.id)} onEdgeMouseLeave={() => setHovered(null)}
      onNodeDragStop={onDragStop} onSelectionDragStop={onDragStop}
      nodesConnectable={false} deleteKeyCode={null} minZoom={0.1} fitView>
      <Background />
      {schema.project && (schema.project.name || schema.project.note) && (
        <Panel position="top-left" className="project">
          <strong>{schema.project.name}</strong> <small>{schema.project.database}</small>
          {schema.project.note && <p>{schema.project.note}</p>}
        </Panel>
      )}
      <Toolbar onArrange={onArrange} empty={!schema.tables.length} focus={focus} onFocus={() => setFocus(!focus)}
        filter={<GroupFilter schema={full} hidden={hidden} onChange={filterGroups} />} />
    </ReactFlow>
  )
}
