import { expect, it } from 'vitest'
import { parseSchema } from '@erdy/core/schema/parse'
import { groupBoxes, sizeOf } from './geometry'
import { autoLayout } from './layout'

/** groups of tables in a chain, plus one table in no group */
const schema = (groups: number, size: number) => {
  const names = (g: number) => Array.from({ length: size }, (_, i) => `t${g}_${i}`)
  const tables = Array.from({ length: groups }, (_, g) => names(g)
    .map((name, i) => `${name}:\n  id: int pk\n${i ? `  up: int > t${g}_${i - 1}.id\n` : ''}`).join(''))
  const frames = Array.from({ length: groups }, (_, g) => `  g${g}: [${names(g).join(', ')}]\n`)
  return parseSchema(`_groups:\n${frames.join('')}${tables.join('')}alone:\n  id: int pk\n`)
}

const overlaps = (boxes: { x: number; y: number; width: number; height: number }[]) => boxes.some((a, i) =>
  boxes.slice(i + 1).some((b) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height))

it('packs the groups of a large schema without overlaps', async () => {
  const { tables, refs, groups } = schema(6, 10)
  const at = await autoLayout(tables, refs, groups)
  const boxes = tables.map((t) => ({ ...at[t.name], ...sizeOf(t) }))
  const frames = groupBoxes(groups, tables, at)
  expect(Object.keys(at)).toHaveLength(tables.length)
  expect(overlaps(boxes)).toBe(false)
  expect(overlaps(frames)).toBe(false)
  expect(overlaps([...frames, boxes.at(-1)!])).toBe(false)
  // chains of ten run sideways, so frames end up in more than one row
  expect(new Set(frames.map((f) => Math.round(f.y))).size).toBeGreaterThan(1)
})
