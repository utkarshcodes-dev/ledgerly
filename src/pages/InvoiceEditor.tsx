import { useState } from 'react'
import { Plus, Trash2, GripVertical } from 'lucide-react'
import { useStore, uid, totals, money, nextNumber, today, addDays, type Invoice, type LineItem } from '../store'
import { go, useToast } from '../ui'
import { InvoiceDoc } from './InvoiceView'

const PRESETS = ['Website design & development', 'Landing page', 'Monthly maintenance retainer', 'SEO audit & fixes', 'API integration', 'Hosting & domain (annual)']

export default function InvoiceEditor({ id }: { id?: string }) {
  const { state, dispatch } = useStore()
  const toast = useToast()
  const existing = id ? state.invoices.find(i => i.id === id) : undefined
  const [inv, setInv] = useState<Invoice>(() => existing ?? {
    id: uid(), number: nextNumber(state), clientId: state.clients[0]?.id ?? '', issueDate: today(), dueDate: addDays(today(), 15),
    items: [{ id: uid(), description: '', qty: 1, rate: 0 }], gstRate: 18, discount: 0, notes: 'Thank you for your business.', status: 'draft',
  })
  const [errors, setErrors] = useState<string[]>([])
  const [drag, setDrag] = useState<number | null>(null)
  const client = state.clients.find(c => c.id === inv.clientId)
  const t = totals(inv, state.business, client)

  const set = <K extends keyof Invoice>(k: K, v: Invoice[K]) => setInv(x => ({ ...x, [k]: v }))
  const setItem = (iid: string, patch: Partial<LineItem>) => set('items', inv.items.map(i => i.id === iid ? { ...i, ...patch } : i))
  const move = (from: number, to: number) => {
    if (from === to) return
    const items = [...inv.items]; const [x] = items.splice(from, 1); items.splice(to, 0, x); set('items', items)
  }

  const validate = () => {
    const e: string[] = []
    if (!inv.clientId) e.push('Choose a client.')
    if (!inv.items.some(i => i.description.trim() && i.qty > 0 && i.rate > 0)) e.push('Add at least one line item with a description, quantity and rate.')
    if (inv.dueDate < inv.issueDate) e.push('Due date can’t be before the issue date.')
    if (state.invoices.some(i => i.number === inv.number && i.id !== inv.id)) e.push(`Invoice number ${inv.number} is already used.`)
    setErrors(e); return !e.length
  }
  const save = (status?: Invoice['status']) => {
    if (!validate()) return
    const clean = { ...inv, items: inv.items.filter(i => i.description.trim()), status: status ?? inv.status }
    dispatch({ type: 'upsertInvoice', invoice: clean })
    toast(status === 'sent' ? `${inv.number} marked as sent` : `${inv.number} saved`)
    go('/invoices/' + inv.id)
  }

  return (
    <>
      <div className="page-head">
        <div><p className="eyebrow"><a href="#/invoices">Invoices</a> /</p><h1>{existing ? 'Edit ' + inv.number : 'New invoice'}</h1></div>
        <div className="row">
          <button className="btn" onClick={() => save()}>Save draft</button>
          <button className="btn primary" onClick={() => save('sent')}>Save & mark sent</button>
        </div>
      </div>
      {errors.length > 0 && <div className="alert" role="alert">{errors.map(e => <div key={e}>{e}</div>)}</div>}
      <div className="editor">
        <div className="card form">
          <div className="fgrid">
            <label>Client
              <select value={inv.clientId} onChange={e => set('clientId', e.target.value)}>
                <option value="">Select a client…</option>
                {state.clients.map(c => <option key={c.id} value={c.id}>{c.company} — {c.name}</option>)}
              </select>
            </label>
            <label>Invoice number<input value={inv.number} onChange={e => set('number', e.target.value)} /></label>
            <label>Issue date<input type="date" value={inv.issueDate} onChange={e => set('issueDate', e.target.value)} /></label>
            <label>Due date
              <div className="row tight">
                <input type="date" value={inv.dueDate} onChange={e => set('dueDate', e.target.value)} />
                {[7, 15, 30].map(n => <button key={n} type="button" className="chip" onClick={() => set('dueDate', addDays(inv.issueDate, n))}>Net {n}</button>)}
              </div>
            </label>
          </div>

          <h4 className="sec">Line items</h4>
          <div className="items">
            <div className="items-head"><span /><span>Description</span><span>Qty</span><span>Rate (₹)</span><span className="num">Amount</span><span /></div>
            {inv.items.map((it, i) => (
              <div key={it.id} className={'item' + (drag === i ? ' dragging' : '')} draggable onDragStart={() => setDrag(i)} onDragEnd={() => setDrag(null)}
                onDragOver={e => { e.preventDefault(); if (drag !== null && drag !== i) { move(drag, i); setDrag(i) } }}>
                <span className="grip" aria-hidden><GripVertical size={14} /></span>
                <input list="presets" placeholder="What did you do?" value={it.description} onChange={e => setItem(it.id, { description: e.target.value })} aria-label="Description" />
                <input type="number" min={0} value={it.qty} onChange={e => setItem(it.id, { qty: +e.target.value })} aria-label="Quantity" />
                <input type="number" min={0} value={it.rate} onChange={e => setItem(it.id, { rate: +e.target.value })} aria-label="Rate" />
                <span className="num">{money(it.qty * it.rate)}</span>
                <button className="icon-btn" onClick={() => set('items', inv.items.filter(x => x.id !== it.id))} aria-label="Remove line" disabled={inv.items.length === 1}><Trash2 size={15} /></button>
              </div>
            ))}
            <datalist id="presets">{PRESETS.map(p => <option key={p} value={p} />)}</datalist>
            <button className="btn ghost add" onClick={() => set('items', [...inv.items, { id: uid(), description: '', qty: 1, rate: 0 }])}><Plus size={15} />Add line</button>
          </div>

          <div className="fgrid">
            <label>GST rate
              <select value={inv.gstRate} onChange={e => set('gstRate', +e.target.value)}>{[0, 5, 12, 18, 28].map(r => <option key={r} value={r}>{r}%</option>)}</select>
            </label>
            <label>Discount (%)<input type="number" min={0} max={100} value={inv.discount} onChange={e => set('discount', Math.min(100, Math.max(0, +e.target.value)))} /></label>
          </div>
          <label>Notes<textarea rows={3} value={inv.notes} onChange={e => set('notes', e.target.value)} /></label>

          <div className="sum">
            <div><span>Subtotal</span><b>{money(t.subtotal)}</b></div>
            {t.discount > 0 && <div><span>Discount</span><b>−{money(t.discount)}</b></div>}
            {t.intra ? <>
              <div><span>CGST {inv.gstRate / 2}%</span><b>{money(t.cgst)}</b></div>
              <div><span>SGST {inv.gstRate / 2}%</span><b>{money(t.sgst)}</b></div>
            </> : <div><span>IGST {inv.gstRate}%</span><b>{money(t.igst)}</b></div>}
            <div className="grand"><span>Total</span><b>{money(t.total)}</b></div>
            <p className="muted sm">{client ? (t.intra ? `Same state (${client.state}) → CGST + SGST` : `Inter-state (${client.state}) → IGST`) : 'Pick a client to work out tax'}</p>
          </div>
        </div>
        <div className="preview">
          <p className="eyebrow">Live preview</p>
          <div className="paper-scale"><InvoiceDoc inv={inv} /></div>
        </div>
      </div>
    </>
  )
}
