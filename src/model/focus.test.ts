import { describe, expect, it } from 'vitest'
import { parseSchema } from '@erdy/core/schema/parse'
import { focusedTables, UNGROUPED, visibleSchema } from './focus'

const schema = parseSchema(`_groups:
  accounts: [users]
  content: [posts, tags]
users:
  id: int pk
posts:
  id: int pk
  author: int > users.id
tags:
  id: int pk
  post: int > posts.id
logs:
  id: int pk
`)

describe('group filter', () => {
  const names = (hidden: string[]) => visibleSchema(schema, new Set(hidden)).tables.map((t) => t.name)

  it('hides the tables of a group and their relations', () => {
    expect(names(['accounts'])).toEqual(['posts', 'tags', 'logs'])
    expect(visibleSchema(schema, new Set(['accounts'])).refs).toHaveLength(1)
    expect(visibleSchema(schema, new Set(['accounts'])).groups.map((g) => g.name)).toEqual(['content'])
  })

  it('hides tables without a group', () => {
    expect(names([UNGROUPED])).toEqual(['users', 'posts', 'tags'])
  })

  it('keeps everything when nothing is hidden', () => {
    expect(visibleSchema(schema, new Set())).toBe(schema)
  })
})

describe('focus mode', () => {
  it('keeps the selected table and its direct neighbours', () => {
    expect([...focusedTables(schema.refs, new Set(['users']))!].sort()).toEqual(['posts', 'users'])
    expect([...focusedTables(schema.refs, new Set(['posts']))!].sort()).toEqual(['posts', 'tags', 'users'])
  })

  it('is off without a selection', () => {
    expect(focusedTables(schema.refs, new Set())).toBeNull()
  })
})
