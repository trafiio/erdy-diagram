import { useEffect, useRef, useState, type ReactNode } from 'react'

/** Closes on choice, outside click or Escape. */
interface MenuProps {
  label?: string
  trigger: ReactNode
  className?: string
  buttonClass?: string
  children: ReactNode
}

export function Menu({ label, trigger, className = '', buttonClass = '', children }: MenuProps) {
  const [open, setOpen] = useState(false)
  const host = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const outside = (e: PointerEvent) => !host.current!.contains(e.target as Node) && setOpen(false)
    const escape = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    addEventListener('pointerdown', outside)
    addEventListener('keydown', escape)
    return () => {
      removeEventListener('pointerdown', outside)
      removeEventListener('keydown', escape)
    }
  }, [open])
  return (
    <div className={`menu ${className}`} ref={host}>
      <button type="button" className={buttonClass} aria-label={label} aria-expanded={open} onClick={() => setOpen(!open)}>{trigger}</button>
      {open && <div className="menu-list" onClick={(e) => !(e.target as Element).closest('[data-keep]') && setOpen(false)}>{children}</div>}
    </div>
  )
}
