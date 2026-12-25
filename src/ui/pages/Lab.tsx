import { type ReactNode, useId, useState } from 'react'
import { vessels } from '../../content/exercises/intuition'
import { bars, extra, unit, units } from '../../content/exercises/kit'
import { Rich, Tex } from '../Rich'
import { Balance, Visual } from '../Visual'

const TOOLS = [['bars', 'Bar model', BarLab], ['balance', 'Balance', BalanceLab], ['line', 'Number line', LineLab], ['area', 'Area', AreaLab], ['graph', 'Table and graph', GraphLab], ['filling', 'Filling', FillingLab], ['chance', 'Chance', ChanceLab]] as const

export const LabPage = ({ tool }: { tool: string }) => {
  const [id, , Tool] = TOOLS.find(([t]) => t === tool) ?? TOOLS[0]
  return (
    <div className="page wide">
      <h1>Laboratory</h1>
      <p className="lead">Change one thing. Predict what happens. Then look.</p>
      <nav className="tabs" aria-label="Tools">{TOOLS.map(([t, label]) => <a key={t} href={`#/lab/${t}`} aria-current={t === id ? 'page' : undefined} ref={(a) => { if (t === id && a?.parentElement) a.parentElement.scrollLeft = a.offsetLeft - 24 }}>{label}</a>)}</nav>
      <Tool />
    </div>
  )
}

const Slider = ({ label, value, min, max, on }: { label: string; value: number; min: number; max: number; on: (n: number) => void }) => {
  const id = useId()
  return <div className="setting"><label htmlFor={id}>{label}</label><input id={id} type="range" min={min} max={max} value={value} onChange={(e) => on(Number(e.target.value))} /><output htmlFor={id}>{value}</output></div>
}
const Tool = ({ controls, children, question }: { controls: ReactNode; children: ReactNode; question: string }) => <div className="tool"><div className="controls">{controls}</div><div className="stage-area">{children}</div><p className="try"><b>Investigate:</b> {question}</p></div>
const exact = (n: number) => Math.abs(n * 100 - Math.round(n * 100)) < 1e-9
const fmt = (n: number) => (exact(n) ? String(Math.round(n * 100) / 100) : n.toFixed(2))
const signed = (n: number) => (n < 0 ? `- ${-n}` : `+ ${n}`)

const GLASS = { straight: 'Straight', opening: 'Wide at the top', closing: 'Wide at the bottom', waist: 'Narrow in the middle', belly: 'Wide in the middle' } as const
function FillingLab() {
  const [form, setForm] = useState<keyof typeof GLASS>('waist'), [narrow, setNarrow] = useState(2), [wide, setWide] = useState(8)
  return (
    <Tool question="Draw your prediction of the graph on paper before you move the water. Then find a glass whose graph begins flat and ends steep."
      controls={<><fieldset><legend>Glass</legend><div className="options">{(Object.keys(GLASS) as (keyof typeof GLASS)[]).map((k) => <label key={k} className="option"><input type="radio" name="glass" checked={form === k} onChange={() => setForm(k)} /><span>{GLASS[k]}</span></label>)}</div></fieldset><Slider label="Narrow width" value={narrow} min={1} max={5} on={setNarrow} /><Slider label="Wide width" value={wide} min={6} max={9} on={setWide} /></>}>
      <Visual v={{ kind: 'vessel', widths: vessels(narrow, wide, wide)[form].widths, live: true }} />
    </Tool>
  )
}

function ChanceLab() {
  const [p, setP] = useState(50), [a, setA] = useState(10), [b, setB] = useState(200)
  return (
    <Tool question="Predict which row is wider, then run the series. How many tries does one series need, so that its result is almost never more than 5% away?"
      controls={<><Slider label="Chance of a success, in %" value={p} min={5} max={95} on={setP} /><Slider label="Row A: tries in one series" value={a} min={1} max={50} on={setA} /><Slider label="Row B: tries in one series" value={b} min={50} max={1000} on={setB} /></>}>
      <Visual key={`${p}/${a}/${b}`} v={{ kind: 'trials', event: 'success', runs: [{ name: `Row A: ${a} ${a === 1 ? 'try' : 'tries'}`, p: p / 100, size: a }, { name: `Row B: ${b} tries`, p: p / 100, size: b }], caption: 'Each point is one complete series.' }} />
    </Tool>
  )
}

function BarLab() {
  const [k, setK] = useState(3), [d, setD] = useState(0), [T, setT] = useState(80)
  const x = (T - d) / (k + 1)
  const w = d / x
  // Labels go to the row names when the units are too thin for text.
  const thin = 1 / (k + w) < 0.05
  const larger = `${k === 1 ? '' : k}x${d ? ` + ${d}` : ''}`
  return (
    <Tool question="Set the total to 110. Compare “1 times, plus 9” with “9 times, plus 0”. Which change has the larger effect on x, and why?"
      controls={<><Slider label="Times as much" value={k} min={1} max={9} on={setK} /><Slider label="Extra" value={d} min={0} max={40} on={setD} /><Slider label="Total" value={T} min={50} max={200} on={setT} /></>}>
      <Visual v={bars([[thin ? 'x' : 'smaller', unit(thin ? '' : 'x')], [thin ? larger : 'larger', ...units(k, thin ? '' : 'x'), ...(d ? [extra(w, w / (k + w) < 0.06 ? '' : String(d))] : [])]], String(T))} />
      <div className="formula"><Tex>{`x + ${k === 1 ? '' : k}x${d ? ` + ${d}` : ''} = ${T}`}</Tex></div>
      <div className="formula"><Tex>{`x = \\frac{${T}${d ? ` - ${d}` : ''}}{${k + 1}} ${exact(x) ? '=' : '\\approx'} ${fmt(x)}`}</Tex></div>
    </Tool>
  )
}

function BalanceLab() {
  const start = { a: 3, b: 5, c: 1, d: 13 }
  const [s, setS] = useState(start)
  const [log, setLog] = useState<string[]>([])
  const X = 4
  const side = (n: number, m: number) => (n || m ? `${n ? `${n === 1 ? '' : n}x` : ''}${n && m ? ' + ' : ''}${m || ''}` : '0')
  const items = (n: number, m: number) => [...Array<string>(n).fill('x'), ...(m ? [String(m)] : [])]
  const diff = s.a * X + s.b - (s.c * X + s.d)
  const eq = `${side(s.a, s.b)} ${diff ? '\\neq' : '='} ${side(s.c, s.d)}`
  const act = (next: typeof s, text: string) => { setLog([...log, `${text}: \`${side(next.a, next.b)} ${next.a * X + next.b === next.c * X + next.d ? '=' : '\\neq'} ${side(next.c, next.d)}\``]); setS(next) }
  const shared = [2, 3, 4].find((n) => [s.a, s.b, s.c, s.d].every((v) => v % n === 0) && s.a + s.c > 1)
  return (
    <Tool question="Remove a mass from one side only. How do you repair the equality without going back?"
      controls={<div className="stack">
        <button disabled={!s.b || !s.d} onClick={() => act({ ...s, b: s.b - 1, d: s.d - 1 }, 'Remove 1 on both sides')}>Remove 1 on both sides</button>
        <button disabled={!s.a || !s.c} onClick={() => act({ ...s, a: s.a - 1, c: s.c - 1 }, 'Remove x on both sides')}>Remove x on both sides</button>
        <button disabled={!shared} onClick={() => shared && act({ a: s.a / shared, b: s.b / shared, c: s.c / shared, d: s.d / shared }, `Keep one of ${shared} equal parts on both sides`)}>{shared ? `Divide both sides by ${shared}` : 'Divide both sides'}</button>
        <button disabled={!s.b} onClick={() => act({ ...s, b: s.b - 1 }, 'Remove 1 on the left only')}>Remove 1 on the left only</button>
        <button disabled={!s.d} onClick={() => act({ ...s, d: s.d - 1 }, 'Remove 1 on the right only')}>Remove 1 on the right only</button>
        {!shared && <small>You can divide when every amount on both sides has a common factor.</small>}
        <button className="quiet" onClick={() => { setS(start); setLog([]) }}>Start again</button>
      </div>}>
      <Balance left={items(s.a, s.b)} right={items(s.c, s.d)} tilt={Math.sign(diff)} />
      <div className="formula" aria-live="polite"><Tex>{eq}</Tex></div>
      {log.length > 0 && <ol className="log">{log.slice(-6).map((l, i) => <li key={i}><Rich>{l}</Rich></li>)}</ol>}
    </Tool>
  )
}

function LineLab() {
  const [a, setA] = useState(4), [p, setP] = useState(9), [q, setQ] = useState(-5)
  const e = a + p + q
  const lo = Math.min(0, a, a + p, e) - 1, hi = Math.max(0, a, a + p, e) + 1
  const marks = [...new Set([0, a, a + p, e])].map((n) => ({ at: n, label: String(n) }))
  return (
    <Tool question="Exchange the two jumps. Which points change, and which one does not? Find two jumps that bring you back to the start."
      controls={<><Slider label="Start" value={a} min={-10} max={20} on={setA} /><Slider label="First jump" value={p} min={-15} max={15} on={setP} /><Slider label="Second jump" value={q} min={-15} max={15} on={setQ} /><div className="actions"><button onClick={() => { setP(q); setQ(p) }}>Exchange the jumps</button></div></>}>
      <Visual v={{ kind: 'line', min: lo, max: hi, marks, jumps: [{ from: a, to: a + p, label: p >= 0 ? `+${p}` : String(p) }, { from: a + p, to: e, label: q >= 0 ? `+${q}` : String(q) }].filter((j) => j.from !== j.to) }} />
      <div className="formula"><Tex>{`${a} ${signed(p)} ${signed(q)} = ${e}`}</Tex></div>
      <p>Go back: undo the second jump first, and then the first jump.</p>
    </Tool>
  )
}

function AreaLab() {
  const [a, setA] = useState(3), [b, setB] = useState(7), [c, setC] = useState(4)
  return (
    <Tool question="Can you change b and c, so that the total area stays the same? What must be true about b + c?"
      controls={<><Slider label="Height a" value={a} min={1} max={10} on={setA} /><Slider label="Length b" value={b} min={1} max={10} on={setB} /><Slider label="Length c" value={c} min={1} max={10} on={setC} /></>}>
      <div style={{ width: `calc(2rem + (100% - 2rem) * ${(b + c) / 20})` }}><Visual v={{ kind: 'area', ratio: (b + c) / a, side: String(a), widths: [{ label: String(b), w: b, product: String(a * b) }, { label: String(c), w: c, product: String(a * c) }] }} /></div>
      <div className="formula"><Tex>{`${a}(${b} + ${c}) = ${a} \\cdot ${b} + ${a} \\cdot ${c}`}</Tex></div>
      <div className="formula"><Tex>{`${a} \\cdot ${b + c} = ${a * b} + ${a * c} = ${a * (b + c)}`}</Tex></div>
    </Tool>
  )
}

const STEPS = Array.from({ length: 11 }, (_, i) => i)
function GraphLab() {
  const [m, setM] = useState(6), [b, setB] = useState(4), [n, setN] = useState(3), [c, setC] = useState(22)
  const X = 10, Y = 80
  const px = (x: number) => 44 + (x / X) * 440, py = (y: number) => 250 - (y / Y) * 230
  const meet = m === n ? null : (c - b) / (m - n)
  const same = m === n && b === c
  const visible = meet !== null && meet >= 0 && meet <= X && m * meet + b <= Y
  const path = (k: number, s: number) => { const x = k > 0 ? Math.min(X, (Y - s) / k) : X; return `M${px(0)} ${py(s)} L${px(x)} ${py(k * x + s)}` }
  return (
    <Tool question="Make the two lines never meet. What must be equal? Then let them meet exactly at x = 5."
      controls={<><Slider label="A: start" value={b} min={0} max={40} on={setB} /><Slider label="A: change per step" value={m} min={0} max={12} on={setM} /><Slider label="B: start" value={c} min={0} max={40} on={setC} /><Slider label="B: change per step" value={n} min={0} max={12} on={setN} /></>}>
      <svg viewBox="0 -18 500 326" className="graph" role="img" aria-label={`Graph of A = ${m}x + ${b} and B = ${n}x + ${c}. ${visible ? `They meet at x = ${fmt(meet)}.` : same ? 'The lines coincide. They have the same value at every x.' : 'They do not meet in this window.'}`}>
        {[0, 20, 40, 60, 80].map((y) => <g key={y}><line x1={px(0)} x2={px(X)} y1={py(y)} y2={py(y)} className="gridline" /><text x="36" y={py(y) + 5} textAnchor="end">{y}</text></g>)}
        {[0, 2, 4, 6, 8, 10].map((x) => <text key={x} x={px(x)} y="274" textAnchor="middle">{x}</text>)}
        <text x={px(X / 2)} y="300" textAnchor="middle">x (number of steps)</text><text x="8" y="-2">value</text>
        <path d={path(m, b)} className="series a" /><path d={path(n, c)} className="series b" />
        {visible && <circle cx={px(meet)} cy={py(m * meet + b)} r="6" className="meet" />}
      </svg>
      <ul className="legend"><li><i className="swatch a" />A <Tex>{`= ${m}x + ${b}`}</Tex></li><li><i className="swatch b" />B <Tex>{`= ${n}x + ${c}`}</Tex></li></ul>
      <Visual v={{ kind: 'table', head: ['x', ...STEPS.map(String)], rows: [['A', ...STEPS.map((x) => String(m * x + b))], ['B', ...STEPS.map((x) => String(n * x + c))]] }} />
      <p>{meet === null ? (same ? 'The lines coincide. They have the same value at every x.' : 'The gap never changes, so A and B are never equal.') : meet < 0 ? 'A and B were equal only before the start.' : `A and B are equal at x ${exact(meet) ? '=' : '≈'} ${fmt(meet)}.`}</p>
    </Tool>
  )
}
