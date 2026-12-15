import { useMemo, useState } from 'react'
import { Download, Search } from 'lucide-react'
import { useStore, totals, effectiveStatus, money, fmtDate, type Status } from '../store'
import { StatusBadge, Empty, go, useToast } from '../ui'

const TABS: (Status | 'all')[] = ['all', 'draft', 'sent', 'overdue', 'paid']

export default function Invoices() {
  const { state, dispatch } = useStore()
  const toast = useToast()
  const [tab, setTab] = useState<Status | 'all'>('all')
  const [q, setQ] = useState('')
  const [sort, setSort] = useState<{ k: 'date' | 'amount' | 'due'; dir: 1 | -1 }>({ k: 'date', dir: -1 })
  const [sel, setSel] = useState<Set<string>>(new Set())

  const rows = useMemo(() => {
    const byClient = new Map(state.clients.map(c => [c.id, c]))
    return state.invoices.map(inv => {
      const c = byClient.get(inv.clientId)
      return { inv, c, st: effectiveStatus(inv), total: totals(inv, state.business, c).total }
    })
  }, [state])
  const counts = useMemo(() => Object.fromEntries(TABS.map(t => [t, t === 'all' ? rows.length : rows.filter(r => r.st === t).length])), [rows])
  const shown = useMemo(() => {
    const t = q.toLowerCase()
    return rows
      .filter(r => tab === 'all' || r.st === tab)
      .filter(r => !t || r.inv.number.toLowerCase().includes(t) || r.c?.company.toLowerCase().includes(t) || r.c?.name.toLowerCase().includes(t))
      .sort((a, b) => sort.dir * (sort.k === 'amount' ? a.total - b.total : sort.k === 'due' ? a.inv.dueDate.localeCompare(b.inv.dueDate) : a.inv.issueDate.localeCompare(b.inv.issueDate)))
  }, [rows, tab, q, sort])
  const sum = shown.reduce((s, r) => s + r.total, 0)

  const toggleSort = (k: typeof sort.k) => setSort(s => ({ k, dir: s.k === k ? (s.dir === 1 ? -1 : 1) : -1 }))
  const exportCsv = () => {
    const head = 'Number,Client,Issue date,Due date,Status,Total\n'
    const body = shown.map(r => [r.inv.number, `"${r.c?.company ?? ''}"`, r.inv.issueDate, r.inv.dueDate, r.st, r.total.toFixed(2)].join(',')).join('\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([head + body], { type: 'text/csv' })); a.download = 'invoices.csv'; a.click()
    toast(`Exported ${shown.length} invoices`)
  }
  const bulkPaid = () => { sel.forEach(id => dispatch({ type: 'setStatus', id, status: 'paid' })); toast(`${sel.size} marked as paid`); setSel(new Set()) }

  return (
    <>
      <div className="page-head">
        <div><h1>Invoices</h1><p className="muted">{shown.length} invoices · {money(sum)}</p></div>
        <div className="row">
          <button className="btn" onClick={exportCsv}><Download size={16} />Export CSV</button>
          <button className="btn primary" onClick={() => go('/invoices/new')}>New invoice</button>
        </div>
      </div>
      <div className="card">
        <div className="toolbar">
          <div className="tabs">
            {TABS.map(t => <button key={t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>{t[0].toUpperCase() + t.slice(1)}<span>{counts[t]}</span></button>)}
          </div>
          <label className="field-search"><Search size={15} /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Search number or client" /></label>
        </div>
        {sel.size > 0 && (
          <div className="bulk"><span>{sel.size} selected</span><button className="btn sm" onClick={bulkPaid}>Mark as paid</button><button className="btn sm ghost" onClick={() => setSel(new Set())}>Clear</button></div>
        )}
        {shown.length ? (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th style={{ width: 36 }}><input type="checkbox" aria-label="Select all" checked={sel.size === shown.length} onChange={e => setSel(e.target.checked ? new Set(shown.map(r => r.inv.id)) : new Set())} /></th>
                  <th>Invoice</th><th>Client</th>
                  <th className="sortable" onClick={() => toggleSort('date')}>Issued {sort.k === 'date' && (sort.dir < 0 ? '↓' : '↑')}</th>
                  <th className="sortable" onClick={() => toggleSort('due')}>Due {sort.k === 'due' && (sort.dir < 0 ? '↓' : '↑')}</th>
                  <th>Status</th>
                  <th className="num sortable" onClick={() => toggleSort('amount')}>Amount {sort.k === 'amount' && (sort.dir < 0 ? '↓' : '↑')}</th>
                </tr>
              </thead>
              <tbody>
                {shown.map(r => (
                  <tr key={r.inv.id} className="click" onClick={() => go('/invoices/' + r.inv.id)}>
                    <td onClick={e => e.stopPropagation()}><input type="checkbox" aria-label={'Select ' + r.inv.number} checked={sel.has(r.inv.id)} onChange={e => { const n = new Set(sel); if (e.target.checked) n.add(r.inv.id); else n.delete(r.inv.id); setSel(n) }} /></td>
                    <td><b>{r.inv.number}</b></td>
                    <td>{r.c?.company}<div className="muted sm">{r.c?.name}</div></td>
                    <td className="muted">{fmtDate(r.inv.issueDate)}</td>
                    <td className="muted">{fmtDate(r.inv.dueDate)}</td>
                    <td><StatusBadge s={r.st} /></td>
                    <td className="num"><b>{money(r.total)}</b></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <Empty title="No invoices here" sub="Try another filter or create a new invoice." action={<button className="btn primary" onClick={() => go('/invoices/new')}>New invoice</button>} />}
      </div>
    </>
  )
}
