import { parseSchema } from '@erdy/core/schema/parse'
import { describe, it, expect } from 'vitest'
import type { Table } from '@erdy/core/schema/model'
import { defaultLabel, sizeOf, placeNotes, noteLines, tableTitle } from './geometry'

describe('defaultLabel', () => {
  it('is empty without a default and keeps 0', () => {
    expect(defaultLabel({ def: null })).toBe('')
    expect(defaultLabel({ def: '0' })).toBe(' = 0')
  })
  it('cuts long strings', () => {
    expect([...defaultLabel({ def: 'x'.repeat(100) })]).toHaveLength(3 + 24)
  })
  it('widens the table to fit the default', () => {
    const table = (def: string | null): Table => ({
      name: 't', indexes: [], checks: [], note: '', color: '',
      columns: [{ name: 'created_at', type: 'datetime', def, refs: [], nullable: false, pk: false, unique: false, unknown: [] }],
    })
    expect(sizeOf(table('now()')).width).toBeGreaterThan(sizeOf(table(null)).width)
  })
})

describe('aliases and sticky notes', () => {
  const schema = parseSchema('users:\n  _alias: U\n  id: int pk\n')

  it('shows the alias in the table title', () => {
    expect(tableTitle(schema.tables[0])).toBe('users (U)')
  })

  it('stacks sticky notes left of the tables unless dragged', () => {
    const positions = { users: { x: 100, y: 50 } }
    const two = [{ name: 'a', text: 'x' }, { name: 'b', text: 'y' }]
    const placed = placeNotes(two, schema.tables, positions, {})
    expect(placed['note:a']).toEqual({ x: -180, y: 50 })
    expect(placed['note:b'].y).toBeGreaterThan(50)
    expect(placeNotes(two, schema.tables, positions, { 'note:a': { x: 1, y: 2 } })['note:a']).toEqual({ x: 1, y: 2 })
    expect(noteLines('one two three four five six seven eight')).toEqual(['one two three four five six', 'seven eight'])
  })
})
