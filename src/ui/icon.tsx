import { mdiFilterVariant, mdiFitToScreenOutline, mdiImageFilterCenterFocus, mdiMinus, mdiPlus, mdiViewGridOutline } from '@mdi/js'

const ICONS = { filter: mdiFilterVariant, fit: mdiFitToScreenOutline, focus: mdiImageFilterCenterFocus, grid: mdiViewGridOutline, minus: mdiMinus, plus: mdiPlus }

export const Icon = ({ name }: { name: keyof typeof ICONS }) => (
  <svg width={18} height={18} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d={ICONS[name]} /></svg>
)
