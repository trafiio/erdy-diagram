import type { NodeProps } from '@xyflow/react'
import { NOTE_LINE, noteLines, noteSize } from '../model/geometry'
import type { NoteNodeType } from './types'

export default function NoteNode({ data: { note } }: NodeProps<NoteNodeType>) {
  return (
    <div className="sticky" style={noteSize(note)}>
      <strong>{note.name}</strong>
      <div style={{ lineHeight: `${NOTE_LINE}px` }}>{noteLines(note.text).map((line, i) => <div key={i}>{line || ' '}</div>)}</div>
    </div>
  )
}
