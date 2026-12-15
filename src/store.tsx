import { createContext, useContext, useEffect, useReducer, type ReactNode } from 'react'

export type Status = 'draft' | 'sent' | 'paid' | 'overdue'
export type Stage = 'lead' | 'proposal' | 'negotiation' | 'won' | 'lost'

export interface Client {
  id: string; name: string; company: string; email: string; phone: string
  state: string; gstin: string; tags: string[]; notes: string; createdAt: string
}
export interface LineItem { id: string; description: string; qty: number; rate: number }
export interface Invoice {
  id: string; number: string; clientId: string; issueDate: string; dueDate: string
  items: LineItem[]; gstRate: number; discount: number; notes: string
  status: Status; paidAt?: string
}
export interface Deal { id: string; title: string; clientId: string; value: number; stage: Stage; updatedAt: string }
export interface Activity { id: string; at: string; text: string }
export interface Business {
  name: string; email: string; address: string; state: string; gstin: string
  prefix: string; currency: string; upi: string
}
export interface State { business: Business; clients: Client[]; invoices: Invoice[]; deals: Deal[]; activity: Activity[] }

export const uid = () => Math.random().toString(36).slice(2, 10)
const iso = (d: Date) => d.toISOString().slice(0, 10)
const daysAgo = (n: number) => { const d = new Date(); d.setDate(d.getDate() - n); return iso(d) }

export const STATES = ['Delhi', 'Maharashtra', 'Karnataka', 'Haryana', 'Uttar Pradesh', 'Tamil Nadu', 'Telangana', 'Gujarat', 'West Bengal', 'Rajasthan']

/* ---------------- demo seed (clearly labelled as demo data in the UI) ---------------- */
function seed(): State {
  const clients: Client[] = [
    ['Aarav Mehta', 'Northwind Retail', 'Delhi', ['retail', 'retainer']],
    ['Priya Nair', 'Bluepeak Labs', 'Karnataka', ['saas']],
    ['Rohan Gupta', 'Saffron Foods', 'Haryana', ['f&b']],
    ['Ishita Rao', 'Orbit Learning', 'Maharashtra', ['edtech', 'retainer']],
    ['Kabir Shah', 'Trellis Studio', 'Gujarat', ['agency']],
    ['Meera Iyer', 'Lumen Health', 'Tamil Nadu', ['health']],
    ['Dev Malhotra', 'Crestline Realty', 'Delhi', ['real estate']],
  ].map(([name, company, state, tags], i) => ({
    id: 'c' + i, name: name as string, company: company as string,
    email: (name as string).split(' ')[0].toLowerCase() + '@' + (company as string).split(' ')[0].toLowerCase() + '.example',
    phone: '+91 98' + String(10000000 + i * 7919123).slice(0, 8), state: state as string,
    gstin: i % 3 === 2 ? '' : `0${(i % 9) + 1}ABCDE${1000 + i}F1Z${i}`, tags: tags as string[],
    notes: '', createdAt: daysAgo(330 - i * 30),
  }))
  const services = [
    ['Website design & development', 85000], ['Landing page', 24000], ['Monthly maintenance retainer', 18000],
    ['SEO audit & fixes', 32000], ['Mobile app MVP – milestone', 120000], ['API integration', 40000],
    ['Analytics dashboard', 56000], ['Hosting & domain (annual)', 9000],
  ] as const
  const invoices: Invoice[] = []
  let n = 1
  for (let m = 11; m >= 0; m--) {
    const count = 2 + ((m * 7) % 3)
    for (let k = 0; k < count; k++) {
      const c = clients[(m * 3 + k) % clients.length]
      const issue = daysAgo(m * 30 + k * 6 + 2)
      const due = new Date(issue); due.setDate(due.getDate() + 15)
      const s1 = services[(m + k) % services.length], s2 = services[(m * 2 + k + 3) % services.length]
      const items: LineItem[] = [{ id: uid(), description: s1[0], qty: 1, rate: s1[1] }]
      if ((m + k) % 2) items.push({ id: uid(), description: s2[0], qty: 1 + (k % 2), rate: s2[1] })
      let status: Status = 'paid'
      const dueIso = iso(due)
      if (m === 0) status = k === 0 ? 'draft' : 'sent'
      if (m === 1 && k === 1) status = 'overdue'
      if (m === 2 && k === 0) status = 'overdue'
      const paidAt = status === 'paid' ? (() => { const p = new Date(issue); p.setDate(p.getDate() + 4 + ((m + k) % 14)); return iso(p) })() : undefined
      invoices.push({
        id: uid(), number: 'LG-' + String(n++).padStart(4, '0'), clientId: c.id, issueDate: issue, dueDate: dueIso,
        items, gstRate: 18, discount: (m + k) % 5 === 0 ? 5 : 0, notes: 'Thank you for your business.', status, paidAt,
      })
    }
  }
  const deals: Deal[] = [
    ['E-commerce rebuild', 1, 240000, 'lead'], ['Clinic booking portal', 5, 150000, 'proposal'],
    ['Inventory dashboard', 2, 95000, 'proposal'], ['LMS mobile app', 3, 310000, 'negotiation'],
    ['Brand site refresh', 4, 60000, 'lead'], ['Property listings site', 6, 180000, 'won'],
    ['Loyalty programme', 0, 75000, 'negotiation'], ['Menu QR ordering', 2, 45000, 'lost'],
  ].map(([title, ci, value, stage], i) => ({ id: 'd' + i, title: title as string, clientId: 'c' + ci, value: value as number, stage: stage as Stage, updatedAt: daysAgo(i * 3) }))
  return {
    business: { name: 'Your Studio', email: 'billing@yourstudio.example', address: 'New Delhi, India', state: 'Delhi', gstin: '07ABCDE1234F1Z5', prefix: 'LG-', currency: 'INR', upi: 'yourstudio@upi' },
    clients, invoices: invoices.reverse(), deals,
    activity: [
      { id: uid(), at: new Date().toISOString(), text: 'Demo workspace loaded' },
    ],
  }
}

/* ---------------- math ---------------- */
export function totals(inv: Invoice, business: Business, client?: Client) {
  const subtotal = inv.items.reduce((s, i) => s + i.qty * i.rate, 0)
  const discount = subtotal * (inv.discount / 100)
  const taxable = subtotal - discount
  const tax = taxable * (inv.gstRate / 100)
  const intra = !client || client.state === business.state
  return { subtotal, discount, taxable, tax, cgst: intra ? tax / 2 : 0, sgst: intra ? tax / 2 : 0, igst: intra ? 0 : tax, total: taxable + tax, intra }
}
export function effectiveStatus(inv: Invoice): Status {
  if (inv.status === 'sent' && inv.dueDate < iso(new Date())) return 'overdue'
  return inv.status
}
export const money = (n: number, cur = 'INR') =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: cur, maximumFractionDigits: 0 }).format(n)
export const fmtDate = (d: string) => new Date(d + (d.length === 10 ? 'T00:00:00' : '')).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
export const today = () => iso(new Date())
export const addDays = (d: string, n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); return iso(x) }

/* ---------------- reducer ---------------- */
type Action =
  | { type: 'upsertInvoice'; invoice: Invoice }
  | { type: 'deleteInvoice'; id: string }
  | { type: 'setStatus'; id: string; status: Status }
  | { type: 'upsertClient'; client: Client }
  | { type: 'deleteClient'; id: string }
  | { type: 'upsertDeal'; deal: Deal }
  | { type: 'deleteDeal'; id: string }
  | { type: 'business'; business: Business }
  | { type: 'replace'; state: State }

const log = (s: State, text: string): Activity[] => [{ id: uid(), at: new Date().toISOString(), text }, ...s.activity].slice(0, 40)

function reducer(s: State, a: Action): State {
  switch (a.type) {
    case 'upsertInvoice': {
      const exists = s.invoices.some(i => i.id === a.invoice.id)
      return { ...s, invoices: exists ? s.invoices.map(i => i.id === a.invoice.id ? a.invoice : i) : [a.invoice, ...s.invoices], activity: log(s, `${exists ? 'Updated' : 'Created'} invoice ${a.invoice.number}`) }
    }
    case 'deleteInvoice': {
      const inv = s.invoices.find(i => i.id === a.id)
      return { ...s, invoices: s.invoices.filter(i => i.id !== a.id), activity: log(s, `Deleted invoice ${inv?.number}`) }
    }
    case 'setStatus': {
      const inv = s.invoices.find(i => i.id === a.id)
      return { ...s, invoices: s.invoices.map(i => i.id === a.id ? { ...i, status: a.status, paidAt: a.status === 'paid' ? today() : undefined } : i), activity: log(s, `Marked ${inv?.number} as ${a.status}`) }
    }
    case 'upsertClient': {
      const exists = s.clients.some(c => c.id === a.client.id)
      return { ...s, clients: exists ? s.clients.map(c => c.id === a.client.id ? a.client : c) : [a.client, ...s.clients], activity: log(s, `${exists ? 'Updated' : 'Added'} client ${a.client.company || a.client.name}`) }
    }
    case 'deleteClient':
      return { ...s, clients: s.clients.filter(c => c.id !== a.id), invoices: s.invoices.filter(i => i.clientId !== a.id), deals: s.deals.filter(d => d.clientId !== a.id), activity: log(s, 'Removed a client') }
    case 'upsertDeal': {
      const prev = s.deals.find(d => d.id === a.deal.id)
      const text = !prev ? `New deal: ${a.deal.title}` : prev.stage !== a.deal.stage ? `${a.deal.title} → ${a.deal.stage}` : `Updated deal ${a.deal.title}`
      return { ...s, deals: prev ? s.deals.map(d => d.id === a.deal.id ? a.deal : d) : [a.deal, ...s.deals], activity: log(s, text) }
    }
    case 'deleteDeal': return { ...s, deals: s.deals.filter(d => d.id !== a.id) }
    case 'business': return { ...s, business: a.business, activity: log(s, 'Updated business settings') }
    case 'replace': return a.state
  }
}

const KEY = 'ledgerly:v1'
function load(): State {
  try { const raw = localStorage.getItem(KEY); if (raw) return JSON.parse(raw) } catch { /* ignore */ }
  return seed()
}

const Ctx = createContext<{ state: State; dispatch: (a: Action) => void; reset: () => void } | null>(null)
export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, load)
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* ignore */ } }, [state])
  const reset = () => dispatch({ type: 'replace', state: seed() })
  return <Ctx.Provider value={{ state, dispatch, reset }}>{children}</Ctx.Provider>
}
export function useStore() {
  const c = useContext(Ctx); if (!c) throw new Error('no store'); return c
}
export function nextNumber(s: State) {
  const nums = s.invoices.map(i => parseInt(i.number.replace(/\D/g, ''), 10)).filter(n => !isNaN(n))
  return s.business.prefix + String((nums.length ? Math.max(...nums) : 0) + 1).padStart(4, '0')
}
