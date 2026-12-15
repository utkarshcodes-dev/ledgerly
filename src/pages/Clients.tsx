import { useEffect, useMemo, useState } from 'react'
import { Search, Mail, Phone, MapPin, Plus, X } from 'lucide-react'
import { useStore, totals, effectiveStatus, money, fmtDate, uid, STATES, type Client } from '../store'
import { Avatar, Modal, StatusBadge, go, useToast, Empty } from '../ui'

const blank = (): Client => ({ id: uid(), name: '', company: '', email: '', phone: '', state: 'Delhi', gstin: '', tags: [], notes: '', createdAt: new Date().toISOString().slice(0, 10) })

function ClientForm({ initial, onDone }: { initial: Client; onDone: () => void }) {
  const { dispatch } = useStore()
  const toast = useToast()
  const [c, setC] = useState(initial)
  const [tag, setTag] = useState('')
  const [err, setErr] = useState<Record<string, string>>({})
  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const x: Record<string, string> = {}
    if (!c.name.trim()) x.name = 'Required'
    if (!c.company.trim()) x.company = 'Required'
    if (!/^\S+@\S+\.\S+$/.test(c.email)) x.email = 'Enter a valid email'
    if (c.gstin && !/^[0-9]{2}[A-Z0-9]{13}$/.test(c.gstin.toUpperCase())) x.gstin = 'GSTIN is 15 characters'
    setErr(x); if (Object.keys(x).length) return
    dispatch({ type: 'upsertClient', client: { ...c, gstin: c.gstin.toUpperCase() } }); toast('Client saved'); onDone()
  }
  const f = (k: keyof Client, label: string, type = 'text') => (
    <label>{label}<input type={type} value={c[k] as string} onChange={e => setC({ ...c, [k]: e.target.value })} aria-invalid={!!err[k]} />{err[k] && <span className="err">{err[k]}</span>}</label>
  )
  return (
    <form onSubmit={submit} className="form" noValidate>
      <div className="fgrid">{f('name', 'Contact name')}{f('company', 'Company')}{f('email', 'Email', 'email')}{f('phone', 'Phone', 'tel')}
        <label>State<select value={c.state} onChange={e => setC({ ...c, state: e.target.value })}>{STATES.map(s => <option key={s}>{s}</option>)}</select></label>
        {f('gstin', 'GSTIN (optional)')}
      </div>
      <label>Tags
        <div className="tags-in">
          {c.tags.map(t => <span key={t} className="tag">{t}<button type="button" onClick={() => setC({ ...c, tags: c.tags.filter(x => x !== t) })} aria-label={'Remove ' + t}><X size={12} /></button></span>)}
          <input value={tag} placeholder="Type and press Enter" onChange={e => setTag(e.target.value)} onKeyDown={e => {
            if (e.key === 'Enter' && tag.trim()) { e.preventDefault(); if (!c.tags.includes(tag.trim())) setC({ ...c, tags: [...c.tags, tag.trim().toLowerCase()] }); setTag('') }
          }} />
        </div>
      </label>
      <label>Notes<textarea rows={3} value={c.notes} onChange={e => setC({ ...c, notes: e.target.value })} /></label>
      <div className="row end"><button type="button" className="btn" onClick={onDone}>Cancel</button><button className="btn primary">Save client</button></div>
    </form>
  )
}

export default function Clients({ openId, openNew }: { openId: string | null; openNew: boolean }) {
  const { state, dispatch } = useStore()
  const toast = useToast()
  const [q, setQ] = useState('')
  const [tag, setTag] = useState('')
  const [detail, setDetail] = useState<string | null>(openId)
  const [form, setForm] = useState<Client | null>(openNew ? blank() : null)
  useEffect(() => { setDetail(openId) }, [openId])
  useEffect(() => { if (openNew) setForm(blank()) }, [openNew])

  const stats = useMemo(() => new Map(state.clients.map(c => {
    const inv = state.invoices.filter(i => i.clientId === c.id)
    const billed = inv.filter(i => i.status !== 'draft').reduce((s, i) => s + totals(i, state.business, c).total, 0)
    const due = inv.filter(i => ['sent', 'overdue'].includes(effectiveStatus(i))).reduce((s, i) => s + totals(i, state.business, c).total, 0)
    const last = inv.map(i => i.issueDate).sort().pop()
    return [c.id, { billed, due, count: inv.length, last }]
  })), [state])
  const allTags = [...new Set(state.clients.flatMap(c => c.tags))]
  const shown = state.clients.filter(c => (!tag || c.tags.includes(tag)) && (!q || (c.name + c.company + c.email).toLowerCase().includes(q.toLowerCase())))
  const dc = state.clients.find(c => c.id === detail)

  return (
    <>
      <div className="page-head">
        <div><h1>Clients</h1><p className="muted">{state.clients.length} clients · {money([...stats.values()].reduce((s, x) => s + x.due, 0))} outstanding</p></div>
        <button className="btn primary" onClick={() => setForm(blank())}><Plus size={16} />Add client</button>
      </div>
      <div className="toolbar">
        <label className="field-search"><Search size={15} /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Search clients" /></label>
        <div className="chips">
          <button className={'chip' + (!tag ? ' on' : '')} onClick={() => setTag('')}>All</button>
          {allTags.map(t => <button key={t} className={'chip' + (tag === t ? ' on' : '')} onClick={() => setTag(t)}>{t}</button>)}
        </div>
      </div>
      {shown.length ? (
        <div className="client-grid stagger">
          {shown.map(c => {
            const s = stats.get(c.id)!
            return (
              <button key={c.id} className="card client" onClick={() => setDetail(c.id)}>
                <div className="row"><Avatar name={c.company} size={40} /><div className="grow"><b>{c.company}</b><div className="muted sm">{c.name} · {c.state}</div></div></div>
                <div className="client-stats"><div><small>Billed</small><b>{money(s.billed)}</b></div><div><small>Outstanding</small><b className={s.due ? 'warn-t' : ''}>{money(s.due)}</b></div><div><small>Invoices</small><b>{s.count}</b></div></div>
                <div className="chips">{c.tags.map(t => <span key={t} className="tag">{t}</span>)}</div>
              </button>
            )
          })}
        </div>
      ) : <Empty title="No clients match" sub="Clear filters or add a new client." />}

      <Modal open={!!form} onClose={() => setForm(null)} title={form && state.clients.some(c => c.id === form.id) ? 'Edit client' : 'Add client'}>
        {form && <ClientForm initial={form} onDone={() => setForm(null)} />}
      </Modal>

      {dc && (
        <div className="drawer-wrap" onMouseDown={e => e.target === e.currentTarget && setDetail(null)}>
          <aside className="drawer" role="dialog" aria-label={dc.company}>
            <header><Avatar name={dc.company} size={48} /><div className="grow"><h2>{dc.company}</h2><p className="muted">{dc.name}</p></div><button className="icon-btn" onClick={() => setDetail(null)} aria-label="Close"><X size={18} /></button></header>
            <ul className="contact">
              <li><Mail size={15} /><a href={'mailto:' + dc.email}>{dc.email}</a></li>
              <li><Phone size={15} />{dc.phone}</li>
              <li><MapPin size={15} />{dc.state}{dc.gstin && ' · GSTIN ' + dc.gstin}</li>
            </ul>
            <div className="client-stats big">
              <div><small>Lifetime billed</small><b>{money(stats.get(dc.id)!.billed)}</b></div>
              <div><small>Outstanding</small><b>{money(stats.get(dc.id)!.due)}</b></div>
            </div>
            {dc.notes && <p className="note">{dc.notes}</p>}
            <h4 className="sec">Invoices</h4>
            <ul className="mini-list">
              {state.invoices.filter(i => i.clientId === dc.id).map(i => (
                <li key={i.id} onClick={() => go('/invoices/' + i.id)}><b>{i.number}</b><span className="muted sm">{fmtDate(i.issueDate)}</span><StatusBadge s={effectiveStatus(i)} /><span className="num">{money(totals(i, state.business, dc).total)}</span></li>
              ))}
            </ul>
            <h4 className="sec">Deals</h4>
            <ul className="mini-list">
              {state.deals.filter(d => d.clientId === dc.id).map(d => <li key={d.id} onClick={() => go('/pipeline')}><b>{d.title}</b><span className="tag">{d.stage}</span><span className="num">{money(d.value)}</span></li>)}
              {!state.deals.some(d => d.clientId === dc.id) && <li className="muted">No deals yet</li>}
            </ul>
            <div className="row end drawer-actions">
              <button className="btn danger" onClick={() => { if (confirm(`Remove ${dc.company} and all their invoices?`)) { dispatch({ type: 'deleteClient', id: dc.id }); setDetail(null); toast('Client removed') } }}>Remove</button>
              <button className="btn" onClick={() => { setForm(dc); setDetail(null) }}>Edit</button>
              <button className="btn primary" onClick={() => go('/invoices/new')}>New invoice</button>
            </div>
          </aside>
        </div>
      )}
    </>
  )
}
