import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { X, CheckCircle2 } from 'lucide-react'
import type { Status, Stage } from './store'

/* -------- router (hash based so it works on GitHub Pages without 404s) -------- */
export function useRoute() {
  const get = () => window.location.hash.replace(/^#/, '') || '/'
  const [route, setRoute] = useState(get)
  useEffect(() => {
    const on = () => { setRoute(get()); window.scrollTo(0, 0) }
    window.addEventListener('hashchange', on); return () => window.removeEventListener('hashchange', on)
  }, [])
  return route
}
export const go = (path: string) => { window.location.hash = path }

/* -------- toasts -------- */
type Toast = { id: number; text: string }
const ToastCtx = createContext<(t: string) => void>(() => {})
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Toast[]>([])
  const push = useCallback((text: string) => {
    const id = Date.now() + Math.random()
    setItems(x => [...x, { id, text }])
    setTimeout(() => setItems(x => x.filter(t => t.id !== id)), 2600)
  }, [])
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {items.map(t => <div key={t.id} className="toast"><CheckCircle2 size={16} />{t.text}</div>)}
      </div>
    </ToastCtx.Provider>
  )
}
export const useToast = () => useContext(ToastCtx)

/* -------- modal -------- */
export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k)
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="overlay" onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <div className={'modal' + (wide ? ' wide' : '')} role="dialog" aria-modal="true" aria-label={title}>
        <header><h3>{title}</h3><button className="icon-btn" onClick={onClose} aria-label="Close"><X size={18} /></button></header>
        {children}
      </div>
    </div>
  )
}

export function StatusBadge({ s }: { s: Status }) {
  return <span className={'badge ' + s}><i />{s[0].toUpperCase() + s.slice(1)}</span>
}
export const STAGES: { key: Stage; label: string }[] = [
  { key: 'lead', label: 'Lead' }, { key: 'proposal', label: 'Proposal' }, { key: 'negotiation', label: 'Negotiation' },
  { key: 'won', label: 'Won' }, { key: 'lost', label: 'Lost' },
]

export function Empty({ title, sub, action }: { title: string; sub: string; action?: ReactNode }) {
  return <div className="empty"><div className="empty-art" /><h4>{title}</h4><p>{sub}</p>{action}</div>
}

/* count-up for KPI numbers */
export function useCountUp(target: number, ms = 900) {
  const [v, setV] = useState(0)
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setV(target); return }
    let raf = 0; const t0 = performance.now(); const from = 0
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / ms); const e = 1 - Math.pow(1 - p, 3)
      setV(from + (target - from) * e); if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick); return () => cancelAnimationFrame(raf)
  }, [target, ms])
  return v
}

export function initials(s: string) { return s.split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase() }
const HUES = [222, 262, 160, 24, 330, 190, 45]
export function Avatar({ name, size = 32 }: { name: string; size?: number }) {
  const h = HUES[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % HUES.length]
  return <span className="avatar" style={{ width: size, height: size, fontSize: size * 0.38, background: `hsl(${h} 70% 94%)`, color: `hsl(${h} 55% 38%)` }}>{initials(name)}</span>
}
