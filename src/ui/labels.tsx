import { createContext, useContext } from 'react'

/** Every word the diagram shows. It has none of its own: the host gives them all. */
export interface Labels {
  /** name of the toolbar, for screen readers */
  toolbar: string
  arrange: string
  zoomOut: string
  zoomIn: string
  fit: string
  focus: string
  focusHint: string
  groups: string
  /** the tables that belong to no group */
  ungrouped: string
  showAll: string
  /** the default of a column, in its tooltip */
  default: (value: string) => string
}

const Context = createContext<Labels | null>(null)

export const DiagramLabels = Context.Provider

export function useLabels() {
  const labels = useContext(Context)
  if (!labels) throw new Error('Wrap the diagram in DiagramLabels')
  return labels
}
