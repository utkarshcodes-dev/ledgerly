import { useEffect, useMemo, useRef, useState } from 'react'
import { LayoutDashboard, FileText, Users, KanbanSquare, Settings as Cog, Search, Plus, Command, Menu, Moon, Sun } from 'lucide-react'
import { StoreProvider, useStore } from './store'
import { ToastProvider, useRoute, go } from './ui'
import Dashboard from './pages/Dashboard'
import Invoices from './pages/Invoices'
import InvoiceEditor from './pages/InvoiceEditor'
import InvoiceView from './pages/InvoiceView'
import Clients from './pages/Clients'
import Pipeline from './pages/Pipeline'
import Settings from './pages/Settings'

const NAV = [
  { path: '/', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/invoices', label: 'Invoices', icon: FileText },
  { path: '/clients', label: 'Clients', icon: Users },
  { path: '/pipeline', label: 'Pipeline', icon: KanbanSquare },
  { path: '/settings', label: 'Settings', icon: Cog },
]

function Palette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state } = useStore()
  const [q, setQ] = useState('')
  const [i, setI] = useState(0)
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => { if (open) { setQ(''); setI(0); setTimeout(() => input.current?.focus(), 10) } }, [open])
  const items = useMemo(() => {
    const base = [
      { label: 'New invoice', hint: 'Action', run: () => go('/invoices/new') },
      { label: 'Add client', hint: 'Action', run: () => go('/clients?new=1') },
      ...NAV.map(n => ({ label: 'Go to ' + n.label, hint: 'Page', run: () => go(n.path) })),
      ...state.invoices.map(inv => {
        const c = state.clients.find(c => c.id === inv.clientId)
        return { label: `${inv.number} · ${c?.company ?? ''}`, hint: 'Invoice', run: () => go('/invoices/' + inv.id) }
      }),
      ...state.clients.map(c => ({ label: `${c.company} · ${c.name}`, hint: 'Client', run: () => go('/clients?id=' + c.id) })),
    ]
    const t = q.toLowerCase().trim()
    return (t ? base.filter(x => x.label.toLowerCase().includes(t)) : base).slice(0, 9)
  }, [q, state])
  if (!open) return null
  const pick = (k: number) => { items[k]?.run(); onClose() }
  return (
    <div className="overlay" onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <div className="palette" role="dialog" aria-label="Command palette">
        <div className="palette-in"><Search size={16} />
          <input ref={input} value={q} placeholder="Search invoices, clients, actions…" onChange={e => { setQ(e.target.value); setI(0) }}
            onKeyDown={e => {
              if (e.key === 'ArrowDown') { e.preventDefault(); setI(x => Math.min(items.length - 1, x + 1)) }
              if (e.key === 'ArrowUp') { e.preventDefault(); setI(x => Math.max(0, x - 1)) }
              if (e.key === 'Enter') pick(i)
              if (e.key === 'Escape') onClose()
            }} />
          <kbd>esc</kbd>
        </div>
        <ul>
          {items.map((x, k) => (
            <li key={k} className={k === i ? 'on' : ''} onMouseEnter={() => setI(k)} onClick={() => pick(k)}>
              <span>{x.label}</span><em>{x.hint}</em>
            </li>
          ))}
          {!items.length && <li className="none">No results</li>}
        </ul>
      </div>
    </div>
  )
}

function Shell() {
  const route = useRoute()
  const [pal, setPal] = useState(false)
  const [nav, setNav] = useState(false)
  const [dark, setDark] = useState(() => { try { return localStorage.getItem('ledgerly:theme') === 'dark' } catch { return false } })
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    try { localStorage.setItem('ledgerly:theme', dark ? 'dark' : 'light') } catch { /* ignore */ }
  }, [dark])
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPal(p => !p) } }
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k)
  }, [])
  useEffect(() => setNav(false), [route])

  const [path, query] = route.split('?')
  const params = new URLSearchParams(query)
  let page
  if (path === '/') page = <Dashboard />
  else if (path === '/invoices') page = <Invoices />
  else if (path === '/invoices/new') page = <InvoiceEditor />
  else if (path.startsWith('/invoices/') && path.endsWith('/edit')) page = <InvoiceEditor id={path.split('/')[2]} />
  else if (path.startsWith('/invoices/')) page = <InvoiceView id={path.split('/')[2]} />
  else if (path === '/clients') page = <Clients openId={params.get('id')} openNew={params.get('new') === '1'} />
  else if (path === '/pipeline') page = <Pipeline />
  else if (path === '/settings') page = <Settings />
  else page = <Dashboard />

  const active = (p: string) => p === '/' ? path === '/' : path.startsWith(p)
  return (
    <div className={'shell' + (nav ? ' nav-open' : '')}>
      <aside className="side">
        <a className="brand" href="#/"><span className="logo">L</span>Ledgerly</a>
        <button className="new-btn" onClick={() => go('/invoices/new')}><Plus size={16} />New invoice</button>
        <nav>
          {NAV.map(n => (
            <a key={n.path} href={'#' + n.path} className={active(n.path) ? 'on' : ''}><n.icon size={18} />{n.label}</a>
          ))}
        </nav>
        <div className="side-foot">
          <p className="demo-pill">Demo data · saved in your browser</p>
          <p className="credit">Built by <a href="https://utkarshcodes.dev" target="_blank" rel="noopener">Utkarsh Singh</a></p>
        </div>
      </aside>
      <div className="scrim" onClick={() => setNav(false)} />
      <main>
        <div className="topbar no-print">
          <button className="icon-btn mob" onClick={() => setNav(true)} aria-label="Open menu"><Menu size={20} /></button>
          <button className="search" onClick={() => setPal(true)}><Search size={16} /><span>Search or jump to…</span><kbd><Command size={11} />K</kbd></button>
          <button className="icon-btn" onClick={() => setDark(d => !d)} aria-label="Toggle theme">{dark ? <Sun size={18} /> : <Moon size={18} />}</button>
        </div>
        <div className="page" key={path}>{page}</div>
      </main>
      <Palette open={pal} onClose={() => setPal(false)} />
    </div>
  )
}

export default function App() {
  return <StoreProvider><ToastProvider><Shell /></ToastProvider></StoreProvider>
}
