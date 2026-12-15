import { useMemo } from 'react'
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, PieChart, Pie, Cell } from 'recharts'
import { ArrowUpRight, ArrowDownRight, Wallet, Clock, AlertTriangle, Timer } from 'lucide-react'
import { useStore, totals, effectiveStatus, money, fmtDate } from '../store'
import { useCountUp, StatusBadge, Avatar, go } from '../ui'

function Kpi({ label, value, icon: Icon, delta, fmt = money, tone }: { label: string; value: number; icon: typeof Wallet; delta?: number; fmt?: (n: number) => string; tone?: string }) {
  const v = useCountUp(value)
  return (
    <div className={'card kpi ' + (tone ?? '')}>
      <div className="kpi-top"><span>{label}</span><i><Icon size={16} /></i></div>
      <strong>{fmt(v)}</strong>
      {delta !== undefined && (
        <small className={delta >= 0 ? 'up' : 'down'}>
          {delta >= 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}{Math.abs(delta).toFixed(1)}% vs last month
        </small>
      )}
    </div>
  )
}

const PIE = { paid: '#16a34a', sent: '#4f46e5', overdue: '#e11d48', draft: '#94a3b8' }

export default function Dashboard() {
  const { state } = useStore()
  const d = useMemo(() => {
    const byClient = new Map(state.clients.map(c => [c.id, c]))
    const rows = state.invoices.map(inv => ({ inv, st: effectiveStatus(inv), t: totals(inv, state.business, byClient.get(inv.clientId)) }))
    const months: { key: string; label: string; collected: number; invoiced: number }[] = []
    const now = new Date()
    for (let i = 11; i >= 0; i--) {
      const dt = new Date(now.getFullYear(), now.getMonth() - i, 1)
      months.push({ key: dt.toISOString().slice(0, 7), label: dt.toLocaleString('en-IN', { month: 'short' }), collected: 0, invoiced: 0 })
    }
    const mIdx = new Map(months.map((m, i) => [m.key, i]))
    for (const r of rows) {
      const ii = mIdx.get(r.inv.issueDate.slice(0, 7)); if (ii !== undefined && r.st !== 'draft') months[ii].invoiced += r.t.total
      if (r.inv.paidAt) { const pi = mIdx.get(r.inv.paidAt.slice(0, 7)); if (pi !== undefined) months[pi].collected += r.t.total }
    }
    const thisM = months[11].collected, lastM = months[10].collected
    const outstanding = rows.filter(r => r.st === 'sent' || r.st === 'overdue').reduce((s, r) => s + r.t.total, 0)
    const overdue = rows.filter(r => r.st === 'overdue').reduce((s, r) => s + r.t.total, 0)
    const paid = rows.filter(r => r.inv.paidAt)
    const avgDays = paid.length ? paid.reduce((s, r) => s + (new Date(r.inv.paidAt!).getTime() - new Date(r.inv.issueDate).getTime()) / 864e5, 0) / paid.length : 0
    const counts = (['paid', 'sent', 'overdue', 'draft'] as const).map(k => ({ name: k, value: rows.filter(r => r.st === k).length }))
    const top = state.clients.map(c => ({ c, total: rows.filter(r => r.inv.clientId === c.id && r.inv.paidAt).reduce((s, r) => s + r.t.total, 0) }))
      .sort((a, b) => b.total - a.total).slice(0, 5)
    const ytd = months.reduce((s, m) => s + m.collected, 0)
    const attention = rows.filter(r => r.st === 'overdue' || r.st === 'sent').sort((a, b) => a.inv.dueDate.localeCompare(b.inv.dueDate)).slice(0, 5)
    const pipeline = state.deals.filter(x => x.stage !== 'won' && x.stage !== 'lost').reduce((s, x) => s + x.value, 0)
    return { months, thisM, delta: lastM ? ((thisM - lastM) / lastM) * 100 : 0, outstanding, overdue, avgDays, counts, top, ytd, attention, byClient, pipeline }
  }, [state])

  const hour = new Date().getHours()
  return (
    <>
      <div className="page-head">
        <div>
          <p className="eyebrow">{new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          <h1>Good {hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening'} 👋</h1>
          <p className="muted">You've collected <b>{money(d.ytd)}</b> in the last 12 months. {money(d.pipeline)} is open in your pipeline.</p>
        </div>
        <button className="btn primary" onClick={() => go('/invoices/new')}>Create invoice</button>
      </div>

      <section className="kpis stagger">
        <Kpi label="Collected this month" value={d.thisM} icon={Wallet} delta={d.delta} />
        <Kpi label="Outstanding" value={d.outstanding} icon={Clock} />
        <Kpi label="Overdue" value={d.overdue} icon={AlertTriangle} tone="warn" />
        <Kpi label="Avg. days to get paid" value={d.avgDays} icon={Timer} fmt={n => n.toFixed(1) + ' days'} />
      </section>

      <section className="grid-2">
        <div className="card chart-card">
          <div className="card-head"><h3>Cash flow</h3><div className="legend"><span className="l1" />Collected<span className="l2" />Invoiced</div></div>
          <div style={{ height: 280 }}>
            <ResponsiveContainer>
              <AreaChart data={d.months} margin={{ left: 0, right: 8, top: 10 }}>
                <defs>
                  <linearGradient id="g1" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="var(--accent)" stopOpacity={0.35} /><stop offset="1" stopColor="var(--accent)" stopOpacity={0} /></linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="var(--line)" />
                <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: 'var(--muted)', fontSize: 12 }} />
                <YAxis tickLine={false} axisLine={false} width={56} tick={{ fill: 'var(--muted)', fontSize: 12 }} tickFormatter={v => '₹' + (v >= 100000 ? (v / 100000).toFixed(1) + 'L' : Math.round(v / 1000) + 'k')} />
                <Tooltip contentStyle={{ background: 'var(--card)', border: '1px solid var(--line)', borderRadius: 12 }} formatter={(v: number) => money(v)} />
                <Area type="monotone" dataKey="invoiced" stroke="var(--muted)" strokeDasharray="4 4" fill="none" strokeWidth={1.5} />
                <Area type="monotone" dataKey="collected" stroke="var(--accent)" fill="url(#g1)" strokeWidth={2.5} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="card">
          <div className="card-head"><h3>Invoice status</h3></div>
          <div className="donut">
            <div style={{ height: 180 }}>
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={d.counts} dataKey="value" innerRadius={58} outerRadius={82} paddingAngle={3} stroke="none">
                    {d.counts.map(c => <Cell key={c.name} fill={PIE[c.name]} />)}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
            </div>
            <ul>{d.counts.map(c => <li key={c.name}><i style={{ background: PIE[c.name] }} />{c.name}<b>{c.value}</b></li>)}</ul>
          </div>
        </div>
      </section>

      <section className="grid-2">
        <div className="card">
          <div className="card-head"><h3>Needs attention</h3><a href="#/invoices" className="link">All invoices</a></div>
          <table className="table compact">
            <tbody>
              {d.attention.map(r => (
                <tr key={r.inv.id} onClick={() => go('/invoices/' + r.inv.id)} className="click">
                  <td><b>{r.inv.number}</b><div className="muted sm">{d.byClient.get(r.inv.clientId)?.company}</div></td>
                  <td className="muted sm">Due {fmtDate(r.inv.dueDate)}</td>
                  <td><StatusBadge s={r.st} /></td>
                  <td className="num">{money(r.t.total)}</td>
                </tr>
              ))}
              {!d.attention.length && <tr><td className="muted">All caught up 🎉</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="card">
          <div className="card-head"><h3>Top clients</h3><a href="#/clients" className="link">CRM</a></div>
          <ul className="toplist">
            {d.top.map((x, i) => (
              <li key={x.c.id}>
                <Avatar name={x.c.company} />
                <div><b>{x.c.company}</b><div className="bar"><span style={{ width: (x.total / (d.top[0].total || 1)) * 100 + '%', animationDelay: i * 80 + 'ms' }} /></div></div>
                <span className="num">{money(x.total)}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="card">
        <div className="card-head"><h3>Activity</h3></div>
        <ul className="activity">
          {state.activity.slice(0, 6).map(a => <li key={a.id}><i />{a.text}<time>{new Date(a.at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</time></li>)}
        </ul>
      </section>
    </>
  )
}
