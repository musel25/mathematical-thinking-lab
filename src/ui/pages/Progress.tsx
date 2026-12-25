import { type ReactNode, useRef, useState } from 'react'
import { MODULES, PILOT, PILOT_SKILLS, SKILLS } from '../../content/curriculum'
import { COMPETENCIES, ERRORS } from '../../content/types'
import { competencyReport, errorPatterns, MIN_EVIDENCE, moduleCriteria, skillReport, weakest } from '../../engine/mastery'
import { DEFAULT_SETTINGS, type Settings, unaided } from '../../engine/state'
import { getState, importState, resetState, update, useAccount, useStore } from '../store'
import { Criteria } from './Exams'

/** A percentage needs evidence. Before that, the page shows the count. */
const pct = (n: number, d: number) => (d >= MIN_EVIDENCE ? `${Math.round((100 * n) / d)}%` : d ? `${n} of ${d} so far` : 'No data yet')

export const ProgressPage = () => {
  const s = useStore()
  const [now] = useState(Date.now)
  const report = competencyReport(s)
  const weak = weakest(s)
  const open = s.attempts.filter((a) => ['mixed', 'challenge', 'assessment', 'review'].includes(a.mode))
  const early = open.slice(0, -20), late = open.slice(-20)
  const recent = s.attempts.filter((a) => a.mode !== 'diagnostic').slice(-30)
  const reviews = s.attempts.filter((a) => a.mode === 'review')
  const transfer = s.attempts.filter((a) => a.competencies.includes('transfer'))
  const patterns = errorPatterns(s, now)
  const structures = PILOT_SKILLS.filter((k) => skillReport(s, k.id, now).accurate)
  const row = (label: string, value: string, detail: ReactNode) => <tr key={label}><th scope="row">{label}</th><td>{value}</td><td className="meta">{detail}</td></tr>
  return (
    <div className="page">
      <h1>Progress</h1>
      <p className="lead">{weak ? <>Your sessions now give more weight to <b>{COMPETENCIES[weak].toLowerCase()}</b>.</> : 'The question behind this page is: can you solve new problems on your own?'}</p>
      <h2>Eleven competencies</h2>
      <p>Share of new problems that you solved at the first attempt and without hints. The last 12 problems of each competency count. An empty bar means that there is not enough evidence yet.</p>
      <ul className="meters">
        {report.map((c) => <li key={c.id}><span>{COMPETENCIES[c.id]}</span><span className="meter" aria-hidden="true">{c.rate !== null && <i style={{ width: `${100 * c.rate}%` }} />}</span><span className="value">{c.rate === null ? `Too early: ${c.items} of ${MIN_EVIDENCE} problems` : `${c.good} of ${c.items}`}</span></li>)}
      </ul>
      <h2>Over time</h2>
      <div className="scroll" tabIndex={0} role="group" aria-label="Long-term measures"><table className="grid wide"><tbody>
        {row('Independent success', pct(late.filter(unaided).length, late.length), early.length >= 10 ? `${late.filter(unaided).length} of the last ${late.length} problems in reviews, mixed practice, challenges and assessments. Before that: ${pct(early.filter(unaided).length, early.length)}.` : `${late.filter(unaided).length} of ${late.length} problems in reviews, mixed practice, challenges and assessments`)}
        {row('Use of hints', recent.length ? (recent.reduce((n, a) => n + a.hints, 0) / recent.length).toFixed(1) : 'No data yet', 'Hints for each problem, last 30 problems')}
        {row('Delayed retention', pct(reviews.filter(unaided).length, reviews.length), `${reviews.length} ${reviews.length === 1 ? 'review' : 'reviews'}`)}
        {row('Transfer', pct(transfer.filter(unaided).length, transfer.length), `${transfer.length} ${transfer.length === 1 ? 'problem' : 'problems'} in a new context`)}
        {row('Accurate micro-skills', `${structures.length} of ${PILOT_SKILLS.length}`, structures.map((k) => k.name).join('; ') || 'Varied, new problems without hints')}
      </tbody></table></div>
      <h2>Recurring errors in the last 30 days</h2>
      {patterns.length ? <ul className="patterns">{patterns.slice(0, 5).map((p) => <li key={p.error}><b>{ERRORS[p.error]}</b>, {p.count} {p.count === 1 ? 'time' : 'times'} <span className="meta">{p.skills.map((k) => SKILLS[k]!.name.toLowerCase()).join('; ')}</span></li>)}</ul> : <p>No errors are recorded in this period.</p>}
      <h2>Mastery of each module</h2>
      <p>A module needs all six criteria.</p>
      {MODULES.filter((m) => PILOT.includes(m.n)).map((m) => <details key={m.n} className="module"><summary><span className="module-n">{m.n}</span><span className="module-title">{m.title}</span><span className="meta">{moduleCriteria(s, m.n, now).filter((c) => c.met).length} of 6 met</span></summary><div className="module-body"><Criteria module={m.n} /><div className="actions"><a className="button" href={`#/assessment/${m.n}`}>Module assessment</a></div></div></details>)}
      {s.reflections.length > 0 && <><h2>Your reflections</h2>{s.reflections.slice(-5).reverse().map((r) => <blockquote key={r.at}>{r.text}<footer className="meta">{new Date(r.at).toLocaleDateString()}</footer></blockquote>)}</>}
    </div>
  )
}

export const SettingsPage = () => {
  const s = useStore()
  const account = useAccount()
  const file = useRef<HTMLInputElement>(null)
  const [message, setMessage] = useState('')
  const [erase, setErase] = useState(false)
  const set = (x: Partial<Settings>) => update((st) => ({ settings: { ...st.settings, ...x } }))
  const save = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(getState(), null, 1)], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `thinking-lab-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    setMessage('Your progress file is saved in your downloads.')
  }
  const load = async (f?: File) => {
    if (!f) return
    try {
      importState(await f.text())
      setMessage('Your progress is restored from the file.')
    } catch {
      setMessage('This file could not be read. Choose a progress file that you saved from this page. Your current progress did not change.')
    }
    if (file.current) file.current.value = ''
  }
  const slider = (id: string, label: string, value: number, min: number, max: number, step: number, show: string, on: (n: number) => void) => <div className="setting"><label htmlFor={id}>{label}</label><input id={id} type="range" min={min} max={max} step={step} value={value} aria-valuetext={show} onChange={(e) => on(Number(e.target.value))} /><output htmlFor={id}>{show}</output></div>
  return (
    <div className="page">
      <h1>Settings</h1>
      <h2>Your progress file</h2>
      <p>{account ? <>Your progress is stored in the account <b>{account.username}</b>. A file is an extra copy for you.</> : <>Your progress is stored only in this browser. If you clear the browser data, it is lost. Save a file regularly, and use it to move to another device. With an account, this happens automatically. <a href="#/account">Sign in</a></>}</p>
      <div className="actions"><button className="primary" onClick={save}>Save a progress file</button><button onClick={() => file.current?.click()}>Restore from a file</button><input ref={file} type="file" accept="application/json,.json" className="sr" tabIndex={-1} aria-label="Progress file" onChange={(e) => load(e.target.files?.[0])} /></div>
      <p role="status">{message}</p>
      <h2>Daily session</h2>
      {slider('minutes', 'Length', s.settings.minutes, 15, 120, 5, `${s.settings.minutes} minutes`, (n) => set({ minutes: n }))}
      <h2>Mastery criteria</h2>
      <p>Change these values only when your real performance gives a reason.</p>
      {slider('accuracy', 'Accuracy without hints', Math.round(s.settings.accuracy * 100), 50, 100, 5, `${Math.round(s.settings.accuracy * 100)}%`, (n) => set({ accuracy: n / 100 }))}
      {slider('items', 'New problems for each micro-skill', s.settings.minItems, 3, 8, 1, `at least ${s.settings.minItems}`, (n) => set({ minItems: n }))}
      {slider('retention', 'Delay that shows retention', s.settings.retentionDays, 1, 30, 1, `${s.settings.retentionDays} ${s.settings.retentionDays === 1 ? 'day' : 'days'}`, (n) => set({ retentionDays: n }))}
      <h2>Review intervals</h2>
      <Intervals />
      <div className="actions"><button className="quiet" onClick={() => set(DEFAULT_SETTINGS)}>Return to the standard values</button></div>
      <h2>Start again</h2>
      {erase ? <div className="confirm" role="alert"><p>This deletes all your progress{account ? ' in your account, on every device' : ' in this browser'}. You cannot undo it. Save a progress file first if you are not sure.</p><div className="actions"><button className="danger" onClick={() => { resetState(); setErase(false); setMessage(''); window.location.hash = '/' }}>Delete my progress</button><button onClick={() => setErase(false)}>Keep my progress</button></div></div>
        : <div className="actions"><button onClick={() => setErase(true)}>Delete my progress…</button></div>}
    </div>
  )
}

const Intervals = () => {
  const s = useStore()
  const [text, setText] = useState(s.settings.intervals.join(', '))
  const [error, setError] = useState('')
  const shown = s.settings.intervals.join(', ')
  const [last, setLast] = useState(shown)
  if (last !== shown) { setLast(shown); setText(shown) }
  const save = () => {
    const xs = text.split(/[,\s]+/).filter(Boolean).map(Number)
    if (xs.length !== 5 || xs.some((n, i) => !Number.isInteger(n) || n <= (xs[i - 1] ?? 0))) return setError('Write five whole numbers of days, from the smallest to the largest.')
    setError('')
    update((x) => ({ settings: { ...x.settings, intervals: xs } }))
  }
  return <form className="setting" onSubmit={(e) => { e.preventDefault(); save() }}><label htmlFor="intervals">Days until each review</label><input id="intervals" type="text" inputMode="numeric" value={text} aria-describedby="intervals-error" onChange={(e) => setText(e.target.value)} /><button>Save intervals</button><p id="intervals-error" role="alert" className="notice">{error}</p></form>
}
