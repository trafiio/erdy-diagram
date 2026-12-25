import { describe, expect, it } from 'vitest'
import { locate } from './locate'

const text = `_partials:
  stamps:
    created_at: datetime
users:
  id: int pk
  name: string
  _use: stamps
shop.orders:
  id: int pk
  user_id: int > users.id
`
const at = (table: string, column?: string) => {
  const found = locate(text, table, column)
  return found && [text.slice(0, found.from).split('\n').length, text.slice(found.from, found.to)]
}

describe('locate', () => {
  it('finds tables and columns', () => {
    expect(at('users')).toEqual([4, 'users'])
    expect(at('users', 'name')).toEqual([6, 'name'])
    expect(at('shop.orders', 'id')).toEqual([9, 'id'])
  })
  it('points partial columns at the partial block', () => {
    expect(at('users', 'created_at')).toEqual([3, 'created_at'])
  })
  it('falls back to the table, or null without a table', () => {
    expect(at('users', 'missing')).toEqual([4, 'users'])
    expect(locate(text, 'nope')).toBeNull()
    expect(locate('', 'users')).toBeNull()
  })
})
