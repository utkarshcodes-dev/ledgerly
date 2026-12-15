import { useState } from 'react'
import { Plus } from 'lucide-react'
import { useStore, money, uid, type Deal, type Stage } from '../store'
import { STAGES, Modal, Avatar, useToast } from '../ui'

export default function Pipeline() {
  const { state, dispatch } = useStore()
  const toast = useToast()
  const [drag, setDrag] = useState<string | null>(null)
  const [over, setOver] = useState<Stage | null>(null)
  const [edit, setEdit] = useState<Deal | null>(null)
  const open = state.deals.filter(d => d.stage !== 'won' && d.stage !== 'lost')
  const won = state.deals.filter(d => d.stage === 'won')
  const closed = won.length + state.deals.filter(d => d.stage === 'lost').length
  const weights: Record<Stage, number> = { lead: 0.1, proposal: 0.35, negotiation: 0.65, won: 1, lost: 0 }
  const forecast = open.reduce((s, d) => s + d.value * weights[d.stage], 0)

  const drop = (stage: Stage) => {
    const d = state.deals.find(x => x.id === drag)
    if (d && d.stage !== stage) {
      dispatch({ type: 'upsertDeal', deal: { ...d, stage, updatedAt: new Date().toISOString().slice(0, 10) } })
      if (stage === 'won') toast(`🎉 Won ${d.title}`)
    }
    setDrag(null); setOver(null)
  }
  const save = (e: React.FormEvent) => {
    e.preventDefault(); if (!edit || !edit.title.trim() || !edit.clientId) return
    dispatch({ type: 'upsertDeal', deal: edit }); setEdit(null); toast('Deal saved')
  }

  return (
    <>
      <div className="page-head">
        <div><h1>Pipeline</h1><p className="muted">Drag deals between stages. Forecast weights each stage by its odds of closing.</p></div>
        <button className="btn primary" onClick={() => setEdit({ id: uid(), title: '', clientId: state.clients[0]?.id ?? '', value: 50000, stage: 'lead', updatedAt: new Date().toISOString().slice(0, 10) })}><Plus size={16} />New deal</button>
      </div>
      <section className="kpis three">
        <div className="card kpi"><div className="kpi-top"><span>Open pipeline</span></div><strong>{money(open.reduce((s, d) => s + d.value, 0))}</strong><small className="muted">{open.length} deals</small></div>
        <div className="card kpi"><div className="kpi-top"><span>Weighted forecast</span></div><strong>{money(forecast)}</strong><small className="muted">Lead 10% · Proposal 35% · Negotiation 65%</small></div>
        <div className="card kpi"><div className="kpi-top"><span>Win rate</span></div><strong>{closed ? Math.round((won.length / closed) * 100) : 0}%</strong><small className="muted">{won.length} won of {closed} closed</small></div>
      </section>
      <div className="board">
        {STAGES.map(s => {
          const deals = state.deals.filter(d => d.stage === s.key)
          return (
            <div key={s.key} className={'col ' + s.key + (over === s.key ? ' over' : '')}
              onDragOver={e => { e.preventDefault(); setOver(s.key) }} onDragLeave={() => setOver(null)} onDrop={() => drop(s.key)}>
              <header><span className="dot" />{s.label}<em>{deals.length}</em><b>{money(deals.reduce((x, d) => x + d.value, 0))}</b></header>
              {deals.map(d => {
                const c = state.clients.find(x => x.id === d.clientId)
                return (
                  <div key={d.id} className={'deal' + (drag === d.id ? ' dragging' : '')} draggable onDragStart={() => setDrag(d.id)} onDragEnd={() => { setDrag(null); setOver(null) }} onClick={() => setEdit(d)} tabIndex={0}
                    onKeyDown={e => { if (e.key === 'Enter') setEdit(d) }}>
                    <b>{d.title}</b>
                    <div className="row"><Avatar name={c?.company ?? '?'} size={22} /><span className="muted sm grow">{c?.company}</span><span className="num">{money(d.value)}</span></div>
                  </div>
                )
              })}
              {!deals.length && <div className="col-empty">Drop here</div>}
            </div>
          )
        })}
      </div>
      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit && state.deals.some(d => d.id === edit.id) ? 'Edit deal' : 'New deal'}>
        {edit && (
          <form className="form" onSubmit={save}>
            <label>Title<input required value={edit.title} onChange={e => setEdit({ ...edit, title: e.target.value })} /></label>
            <div className="fgrid">
              <label>Client<select value={edit.clientId} onChange={e => setEdit({ ...edit, clientId: e.target.value })}>{state.clients.map(c => <option key={c.id} value={c.id}>{c.company}</option>)}</select></label>
              <label>Value (₹)<input type="number" min={0} value={edit.value} onChange={e => setEdit({ ...edit, value: +e.target.value })} /></label>
              <label>Stage<select value={edit.stage} onChange={e => setEdit({ ...edit, stage: e.target.value as Stage })}>{STAGES.map(s => <option key={s.key} value={s.key}>{s.label}</option>)}</select></label>
            </div>
            <div className="row end">
              {state.deals.some(d => d.id === edit.id) && <button type="button" className="btn danger" onClick={() => { dispatch({ type: 'deleteDeal', id: edit.id }); setEdit(null) }}>Delete</button>}
              <button type="button" className="btn" onClick={() => setEdit(null)}>Cancel</button><button className="btn primary">Save</button>
            </div>
          </form>
        )}
      </Modal>
    </>
  )
}
