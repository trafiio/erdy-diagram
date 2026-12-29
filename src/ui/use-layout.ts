import { useCallback, useRef, useState } from 'react'
import { useReactFlow, type Node, type NodeChangeset } from '@xyflow/react'
import { placeNotes } from '../model/geometry'
import { autoLayout, layoutKey, merge } from '../model/layout'
import type { Positions } from '../model/positions'
import type { Schema } from '@erdy/core/schema/model'

/** Where the tables of a schema are drawn, including what the user dragged. */
export function useLayout(saved: Positions, onPositions: (positions: Positions) => void) {
  const [schema, setSchema] = useState<Schema>({ tables: [], refs: [], groups: [], notes: [] })
  const [positions, setPositions] = useState<Positions>({})
  const pinned = useRef(saved) // positions the user dragged
  const seq = useRef(0)
  const first = useRef(true)
  const count = useRef(0)
  const drawn = useRef<Schema | null>(null)
  const flow = useReactFlow()
  const cache = useRef<{ key: string; auto: Positions } | null>(null)

  const fit = () => setTimeout(() => flow.fitView({ duration: 250 }), 60)

  const rebuild = useCallback(async (next: Schema) => {
    const id = ++seq.current
    let auto: Positions = {}
    // the layout only places tables that the user has not dragged
    if (!next.tables.every((t) => pinned.current[t.name])) {
      const key = layoutKey(next.tables, next.refs, next.groups)
      auto = cache.current?.key === key ? cache.current.auto : await autoLayout(next.tables, next.refs, next.groups)
      if (id !== seq.current) return
      cache.current = { key, auto }
    }
    drawn.current = next
    setSchema(next)
    const placed = merge(next.tables, auto, pinned.current)
    setPositions({ ...placed, ...placeNotes(next.notes, next.tables, placed, pinned.current) })
  }, [])

  /** Draws a schema, and fits the view when tables came or went. */
  const show = async (next: Schema) => {
    const changed = next.tables.length !== count.current
    count.current = next.tables.length
    await rebuild(next)
    if (first.current || changed) fit()
    first.current = false
  }

  // React Flow 13 passes a Changeset; applyTo() applies it to a node list
  const onNodesChange = useCallback((changes: NodeChangeset<Node>) => {
    setPositions((old) => {
      const next = changes.applyTo(Object.entries(old).map(([id, position]): Node => ({ id, position, data: {} })))
      const moved = next.filter((n) => n.position !== old[n.id])
      return moved.length ? { ...old, ...Object.fromEntries(moved.map((n) => [n.id, n.position])) } : old
    })
  }, [])

  const onDragStop = useCallback(() => setPositions((now) => {
    pinned.current = { ...now }
    onPositions(pinned.current)
    return now
  }), [])

  /**
   * Keeps a table where it is under its new name; call it before showing the
   * renamed schema. Every table is pinned so that nothing else moves, and the
   * old name keeps its place, for undo.
   */
  const rename = useCallback((from: string, to: string) => setPositions((now) => {
    if (!now[from]) return now
    pinned.current = { ...pinned.current, ...now, [to]: now[from] }
    onPositions(pinned.current)
    return now
  }), [])

  /** Positions that came from elsewhere, such as another person dragging; not reported back. */
  const place = useCallback((next: Positions) => {
    pinned.current = { ...next }
    if (drawn.current) void rebuild(drawn.current)
  }, [rebuild])

  const forgetPositions = () => {
    pinned.current = {}
    onPositions({})
  }

  const rearrange = async () => {
    forgetPositions()
    await rebuild(schema)
    fit()
  }

  /** The next schema shown counts as a new diagram. */
  const startOver = () => {
    forgetPositions()
    first.current = true
  }

  return { schema, positions, show, isFirst: () => first.current, onNodesChange, onDragStop, rearrange, rename, place, startOver }
}
