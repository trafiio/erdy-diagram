import { parseDocument, isMap, isSeq, isScalar, type Pair } from 'yaml'

export interface Span {
  from: number
  to: number
}

type AnyPair = Pair<any, any>
const keyOf = (pair: AnyPair) => String(pair.key?.value ?? pair.key)
const find = (map: unknown, name: string): AnyPair | undefined => (isMap(map) ? (map.items as AnyPair[]).find((p) => keyOf(p) === name) : undefined)
const span = (pair: AnyPair): Span => {
  const [from, to] = pair.key.range
  return { from, to }
}

/**
 * Where a table or column is in the YAML text, for the editor to jump to.
 * A column from _partials points into the partial; null if no such table.
 */
export function locate(text: string, table: string, column?: string): Span | null {
  const root = parseDocument(text, { prettyErrors: false }).contents
  const pair = find(root, table)
  if (!pair) return null
  if (!column) return span(pair)
  const own = find(pair.value, column)
  if (own) return span(own)
  const use = find(pair.value, '_use')?.value
  // a later partial overrides an earlier one
  const names = (isSeq(use) ? use.items : [use]).filter(isScalar).map((item) => String((item as { value: unknown }).value)).reverse()
  const partials = find(root, '_partials')?.value
  for (const name of names) {
    const found = find(find(partials, name)?.value, column)
    if (found) return span(found)
  }
  return span(pair)
}
