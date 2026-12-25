import { expect, it } from 'vitest'
import { parseSchema } from '@erdy/core/schema/parse'
import { layoutKey } from './layout'

const key = (yaml: string) => {
  const { tables, refs, groups } = parseSchema(yaml)
  return layoutKey(tables, refs, groups)
}

it('ignores edits that move nothing', () => {
  const base = 'a:\n  id: int pk\nb:\n  id: int pk\n  a_id: int > a.id\n'
  expect(key('# a comment\n' + base)).toBe(key(base))
  expect(key(base.replace('a:\n', 'a:\n  _note: hello\n'))).toBe(key(base))
  expect(key(base + '  name: string\n')).not.toBe(key(base))
  expect(key(base.replace('> a.id', ''))).not.toBe(key(base))
})
