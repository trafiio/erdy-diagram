import { useT } from './locale'
import { Panel, useReactFlow, useViewport } from '@xyflow/react'
import { Icon } from './icon'
import type { ReactNode } from 'react'

interface Props {
  /** null when read only */
  onArrange: (() => void) | null
  empty: boolean
  focus: boolean
  onFocus: () => void
  /** the group filter */
  filter: ReactNode
}

export default function Toolbar({ onArrange, empty, focus, onFocus, filter }: Props) {
  const t = useT()
  const flow = useReactFlow()
  const { zoom } = useViewport()
  return (
    <Panel position="bottom-center" className="toolbar" role="toolbar" aria-label={t('toolbar.label')}>
      {onArrange && (
        <>
          <button type="button" className="ghost" onClick={onArrange} disabled={empty}><Icon name="grid" />{t('toolbar.arrange')}</button>
          <span className="divider" />
        </>
      )}
      <button type="button" className={focus ? 'ghost keep active' : 'ghost keep'} aria-pressed={focus} title={t('toolbar.focusHint')} aria-label={t('toolbar.focus')} onClick={onFocus} disabled={empty}>
        <Icon name="focus" /><span className="long">{t('toolbar.focus')}</span>
      </button>
      {filter}
      <span className="divider" />
      <button type="button" className="ghost icon" aria-label={t('toolbar.zoomOut')} onClick={() => flow.zoomOut({ duration: 150 })}><Icon name="minus" /></button>
      <span className="zoom">{Math.round(zoom * 100)}%</span>
      <button type="button" className="ghost icon" aria-label={t('toolbar.zoomIn')} onClick={() => flow.zoomIn({ duration: 150 })}><Icon name="plus" /></button>
      <button type="button" className="ghost icon" aria-label={t('toolbar.fit')} onClick={() => flow.fitView({ duration: 250 })}><Icon name="fit" /></button>
    </Panel>
  )
}
