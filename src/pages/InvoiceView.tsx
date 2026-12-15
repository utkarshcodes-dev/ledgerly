import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { Printer, Pencil, Copy, Trash2, CheckCircle2, Send, Link2 } from 'lucide-react'
import { useStore, totals, effectiveStatus, money, fmtDate, uid, nextNumber, today, addDays, type Invoice } from '../store'
import { StatusBadge, go, useToast, Modal } from '../ui'

const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen']
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety']
function two(n: number) { return n < 20 ? ONES[n] : TENS[Math.floor(n / 10)] + (n % 10 ? ' ' + ONES[n % 10] : '') }
function three(n: number) { return (n >= 100 ? ONES[Math.floor(n / 100)] + ' Hundred' + (n % 100 ? ' ' : '') : '') + (n % 100 ? two(n % 100) : '') }
/** Indian numbering: crore, lakh, thousand */
export function inWords(num: number) {
  let n = Math.round(num); if (!n) return 'Zero Rupees'
  const parts: string[] = []
  const cr = Math.floor(n / 1e7); n %= 1e7
  const lk = Math.floor(n / 1e5); n %= 1e5
  const th = Math.floor(n / 1e3); n %= 1e3
  if (cr) parts.push(three(cr) + ' Crore')
  if (lk) parts.push(two(lk) + ' Lakh')
  if (th) parts.push(two(th) + ' Thousand')
  if (n) parts.push(three(n))
  return 'Rupees ' + parts.join(' ') + ' Only'
}

export function InvoiceDoc({ inv }: { inv: Invoice }) {
  const { state } = useStore()
  const b = state.business
  const c = state.clients.find(x => x.id === inv.clientId)
  const t = totals(inv, b, c)
  const [qr, setQr] = useState('')
  useEffect(() => {
    if (!b.upi || t.total <= 0) { setQr(''); return }
    const uri = `upi://pay?pa=${encodeURIComponent(b.upi)}&pn=${encodeURIComponent(b.name)}&am=${t.total.toFixed(2)}&cu=INR&tn=${encodeURIComponent(inv.number)}`
    QRCode.toDataURL(uri, { margin: 0, width: 160, color: { dark: '#0f172a', light: '#ffffff' } }).then(setQr).catch(() => setQr(''))
  }, [b.upi, b.name, t.total, inv.number])
  return (
    <article className="paper">
      <header>
        <div><div className="p-logo">{b.name.slice(0, 1)}</div><h2>{b.name}</h2><p>{b.address}<br />{b.email}{b.gstin && <><br />GSTIN {b.gstin}</>}</p></div>
        <div className="p-meta"><h1>Tax Invoice</h1><p><b>{inv.number}</b></p><p>Issued {fmtDate(inv.issueDate)}<br />Due {fmtDate(inv.dueDate)}</p></div>
      </header>
      <section className="p-bill">
        <div><small>Bill to</small><b>{c?.company ?? '—'}</b><p>{c?.name}<br />{c?.email}<br />{c?.state}{c?.gstin && <><br />GSTIN {c.gstin}</>}</p></div>
        <div className="p-due"><small>Amount due</small><b>{money(t.total)}</b></div>
      </section>
      <table>
        <thead><tr><th>#</th><th>Description</th><th>Qty</th><th>Rate</th><th>Amount</th></tr></thead>
        <tbody>
          {inv.items.filter(i => i.description || i.rate).map((i, k) => (
            <tr key={i.id}><td>{k + 1}</td><td>{i.description || <em>Untitled item</em>}</td><td>{i.qty}</td><td>{money(i.rate)}</td><td>{money(i.qty * i.rate)}</td></tr>
          ))}
        </tbody>
      </table>
      <section className="p-foot">
        <div className="p-left">
          <p className="words">{inWords(t.total)}</p>
          {inv.notes && <p className="notes">{inv.notes}</p>}
          {qr && <div className="p-qr"><img src={qr} alt="UPI payment QR code" /><span>Scan to pay via UPI<br /><b>{b.upi}</b></span></div>}
        </div>
        <div className="p-totals">
          <div><span>Subtotal</span><span>{money(t.subtotal)}</span></div>
          {t.discount > 0 && <div><span>Discount ({inv.discount}%)</span><span>−{money(t.discount)}</span></div>}
          {t.intra ? <><div><span>CGST ({inv.gstRate / 2}%)</span><span>{money(t.cgst)}</span></div><div><span>SGST ({inv.gstRate / 2}%)</span><span>{money(t.sgst)}</span></div></>
            : <div><span>IGST ({inv.gstRate}%)</span><span>{money(t.igst)}</span></div>}
          <div className="p-grand"><span>Total</span><span>{money(t.total)}</span></div>
        </div>
      </section>
    </article>
  )
}

export default function InvoiceView({ id }: { id: string }) {
  const { state, dispatch } = useStore()
  const toast = useToast()
  const [confirm, setConfirm] = useState(false)
  const inv = state.invoices.find(i => i.id === id)
  if (!inv) return <div className="card"><h3>Invoice not found</h3><a className="link" href="#/invoices">Back to invoices</a></div>
  const st = effectiveStatus(inv)
  const duplicate = () => {
    const copy: Invoice = { ...inv, id: uid(), number: nextNumber(state), status: 'draft', paidAt: undefined, issueDate: today(), dueDate: addDays(today(), 15), items: inv.items.map(i => ({ ...i, id: uid() })) }
    dispatch({ type: 'upsertInvoice', invoice: copy }); toast('Duplicated as ' + copy.number); go('/invoices/' + copy.id + '/edit')
  }
  const copyLink = async () => {
    try { await navigator.clipboard.writeText(window.location.href); toast('Link copied') } catch { toast('Copy failed — select the address bar instead') }
  }
  return (
    <>
      <div className="page-head no-print">
        <div><p className="eyebrow"><a href="#/invoices">Invoices</a> /</p><h1>{inv.number} <StatusBadge s={st} /></h1></div>
        <div className="row wrap">
          {st !== 'paid' && <button className="btn success" onClick={() => { dispatch({ type: 'setStatus', id: inv.id, status: 'paid' }); toast('Payment recorded 🎉') }}><CheckCircle2 size={16} />Mark paid</button>}
          {st === 'draft' && <button className="btn" onClick={() => { dispatch({ type: 'setStatus', id: inv.id, status: 'sent' }); toast('Marked as sent') }}><Send size={16} />Mark sent</button>}
          <button className="btn" onClick={() => window.print()}><Printer size={16} />Print / PDF</button>
          <button className="btn" onClick={() => go('/invoices/' + inv.id + '/edit')}><Pencil size={16} />Edit</button>
          <button className="btn" onClick={duplicate}><Copy size={16} />Duplicate</button>
          <button className="btn" onClick={copyLink} aria-label="Copy link"><Link2 size={16} /></button>
          <button className="btn danger" onClick={() => setConfirm(true)} aria-label="Delete"><Trash2 size={16} /></button>
        </div>
      </div>
      <div className="paper-wrap"><InvoiceDoc inv={inv} /></div>
      <Modal open={confirm} onClose={() => setConfirm(false)} title="Delete invoice?">
        <p className="muted">{inv.number} will be removed from this browser. This can’t be undone.</p>
        <div className="row end"><button className="btn" onClick={() => setConfirm(false)}>Cancel</button>
          <button className="btn danger solid" onClick={() => { dispatch({ type: 'deleteInvoice', id: inv.id }); toast('Invoice deleted'); go('/invoices') }}>Delete</button></div>
      </Modal>
    </>
  )
}
