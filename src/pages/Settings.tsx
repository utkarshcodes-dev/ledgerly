import { useRef, useState } from 'react'
import { Download, Upload, RotateCcw } from 'lucide-react'
import { useStore, STATES, type State } from '../store'
import { useToast } from '../ui'

export default function Settings() {
  const { state, dispatch, reset } = useStore()
  const toast = useToast()
  const [b, setB] = useState(state.business)
  const file = useRef<HTMLInputElement>(null)
  const f = (k: keyof typeof b, label: string, hint?: string) => (
    <label>{label}<input value={b[k]} onChange={e => setB({ ...b, [k]: e.target.value })} />{hint && <span className="hint">{hint}</span>}</label>
  )
  const backup = () => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' }))
    a.download = 'ledgerly-backup.json'; a.click(); toast('Backup downloaded')
  }
  const restore = async (fl: File) => {
    try {
      const s = JSON.parse(await fl.text()) as State
      if (!Array.isArray(s.invoices) || !Array.isArray(s.clients) || !s.business) throw new Error()
      dispatch({ type: 'replace', state: { deals: [], activity: [], ...s } }); setB(s.business); toast('Backup restored')
    } catch { toast('That file isn’t a Ledgerly backup') }
  }
  return (
    <>
      <div className="page-head"><div><h1>Settings</h1><p className="muted">Your business details appear on every invoice.</p></div></div>
      <div className="grid-2 top">
        <form className="card form" onSubmit={e => { e.preventDefault(); dispatch({ type: 'business', business: b }); toast('Settings saved') }}>
          <h3>Business profile</h3>
          <div className="fgrid">
            {f('name', 'Business name')}{f('email', 'Billing email')}{f('address', 'Address')}
            <label>State<select value={b.state} onChange={e => setB({ ...b, state: e.target.value })}>{STATES.map(s => <option key={s}>{s}</option>)}</select><span className="hint">Decides CGST+SGST vs IGST</span></label>
            {f('gstin', 'GSTIN')}{f('prefix', 'Invoice prefix', 'e.g. INV- or LG-')}
            {f('upi', 'UPI ID', 'Adds a scan-to-pay QR to invoices')}
          </div>
          <div className="row end"><button className="btn primary">Save changes</button></div>
        </form>
        <div className="card form">
          <h3>Your data</h3>
          <p className="muted">Everything is stored locally in this browser — nothing is sent to a server.</p>
          <div className="stack">
            <button className="btn" onClick={backup}><Download size={16} />Download backup (.json)</button>
            <button className="btn" onClick={() => file.current?.click()}><Upload size={16} />Restore from backup</button>
            <input ref={file} type="file" accept="application/json" hidden onChange={e => e.target.files?.[0] && restore(e.target.files[0])} />
            <button className="btn danger" onClick={() => { if (confirm('Replace everything with fresh demo data?')) { reset(); toast('Demo data restored') } }}><RotateCcw size={16} />Reset demo data</button>
          </div>
          <p className="muted sm">Shortcuts: <kbd>Ctrl</kbd>+<kbd>K</kbd> opens search from anywhere.</p>
        </div>
      </div>
    </>
  )
}
