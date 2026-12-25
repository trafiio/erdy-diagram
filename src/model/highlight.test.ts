import { describe, expect, it } from 'vitest'
import { parseSchema } from '@erdy/core/schema/parse'
import { activeRefs, edgeEmphasis, litColumns } from './highlight'

const { refs } = parseSchema(`users:
  id: int pk
  name: string
posts:
  id: int pk
  author_id: int > users.id
  editor_id: int > users.id
`)
const none = new Set<string>()

describe('hovering a column', () => {
  it('lights every relation through it and both ends', () => {
    const at = { table: 'users', column: 'id' }
    const active = activeRefs(refs, null, at)
    expect(active).toHaveLength(2)
    expect(litColumns(active, at, 'posts')).toEqual(['author_id', 'editor_id'])
    expect(litColumns(active, at, 'users')).toContain('id')
  })
  it('lights only its own relation from the referring side', () => {
    const at = { table: 'posts', column: 'author_id' }
    const active = activeRefs(refs, null, at)
    expect(active).toHaveLength(1)
    expect(refs.map((r) => edgeEmphasis(r, active, none))).toEqual(['hovered', null])
  })
  it('lights a column with no relation on its own', () => {
    const at = { table: 'users', column: 'name' }
    expect(activeRefs(refs, null, at)).toEqual([])
    expect(litColumns([], at, 'users')).toEqual(['name'])
    expect(litColumns([], at, 'posts')).toBeUndefined()
  })
})

it('hovering a line lights that relation', () => {
  const active = activeRefs(refs, refs[1].id, null)
  expect(active).toEqual([refs[1]])
  expect(litColumns(active, null, 'posts')).toEqual(['editor_id'])
})
