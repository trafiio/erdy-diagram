/** Table positions, keyed by table name. */
export type Positions = Record<string, { x: number; y: number }>

/** Unreadable data counts as not arranged yet. */
export const parsePositions = (text: string): Positions => {
  try { return JSON.parse(text) || {} } catch { return {} }
}
