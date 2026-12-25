import { useId, useMemo, useState } from 'react'
import { fillCurve } from '../content/exercises/intuition'
import type { Visual as V } from '../content/types'

type Of<K extends V['kind']> = Extract<V, { kind: K }>
const path = (points: readonly (readonly [number, number])[]) => points.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ')

/* ---------- A cloud of points ---------- */

const W = 420, H = 260
/** The same seed always gives the same cloud. Points keep a distance, so that nobody has to guess what is under another point. */
const cloud = (n: number, seed: number): [number, number][] => {
  let t = seed * 7919 + n
  const next = () => {
    t = (t + 0x6d2b79f5) | 0
    let x = Math.imul(t ^ (t >>> 15), 1 | t)
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x
    return ((x ^ (x >>> 14)) >>> 0) / 2 ** 32
  }
  const out: [number, number][] = []
  let gap = 24
  for (let tries = 0; out.length < n; tries++) {
    if (tries && tries % 400 === 0) gap = Math.max(11, gap - 1)
    const p: [number, number] = [12 + next() * (W - 24), 12 + next() * (H - 24)]
    if (out.every((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) > gap)) out.push(p)
  }
  const at = [W * 0.3, H * 0.5] as const
  return out.sort((a, b) => Math.hypot(a[0] - at[0], a[1] - at[1]) - Math.hypot(b[0] - at[0], b[1] - at[1]))
}
export const Dots = ({ v }: { v: Of<'dots'> }) => {
  const points = useMemo(() => cloud(v.n, v.seed), [v.n, v.seed])
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="cloud" role="img" aria-label={v.marked ? `The same cloud. ${v.marked} neighboring points are marked.` : `A cloud of points. One tenth of the picture has about ${Math.round(v.n / 10)} points.`}>
      {points.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="4.5" className={i < (v.marked ?? 0) ? 'marked' : ''} />)}
    </svg>
  )
}

/* ---------- Figures on squared paper ---------- */

export const Shapes = ({ v }: { v: Of<'shapes'> }) => {
  const widest = Math.max(...v.panels.map((p) => p.w)), sum = v.panels.reduce((s, p) => s + p.w, 0)
  const cell = Math.min(34, 270 / widest, 560 / sum)
  return (
    <div className="shapes" role="img" aria-label={v.about}>
      {v.panels.map((p, i) => (
        <div key={i}>
          <svg width={p.w * cell + 4} height={p.h * cell + 4} viewBox={`-2 -2 ${p.w * cell + 4} ${p.h * cell + 4}`}>
            {p.polys.map((q, j) => <path key={j} d={`${path(q.points.map(([x, y]) => [x * cell, y * cell]))} Z`} className={`tone ${q.tone}`} />)}
            {cell > 10 && p.polys.length < 4 && <g className="paper">{Array.from({ length: p.w - 1 }, (_, k) => <line key={`v${k}`} x1={(k + 1) * cell} x2={(k + 1) * cell} y1="0" y2={p.h * cell} />)}{Array.from({ length: p.h - 1 }, (_, k) => <line key={`h${k}`} y1={(k + 1) * cell} y2={(k + 1) * cell} x1="0" x2={p.w * cell} />)}</g>}
          </svg>
          {p.label && <span>{p.label}</span>}
        </div>
      ))}
    </div>
  )
}

/* ---------- Graphs without a formula ---------- */

export const Curve = ({ v, at }: { v: Of<'curve'>; at?: readonly [number, number] }) => {
  const maxX = Math.max(...v.points.map((p) => p[0])), maxY = Math.max(...v.points.map((p) => p[1]))
  const x = (n: number) => 40 + (240 * n) / maxX, y = (n: number) => 160 - (130 * n) / maxY
  return (
    <svg viewBox="0 0 300 200" className="curve" role="img" aria-label={v.about}>
      {v.xs?.map((n) => <line key={n} x1={x(n)} x2={x(n)} y1="22" y2="160" className="gridline" />)}
      {v.ys?.map((n) => <line key={n} y1={y(n)} y2={y(n)} x1="40" x2="290" className="gridline" />)}
      <path d="M40 18 V160 H292" className="axis open" />
      <path d={path(v.points.map(([a, b]) => [x(a), y(b)]))} className="series a" />
      {v.xs?.map((n) => <text key={n} x={x(n)} y="176" textAnchor="middle">{n}</text>)}
      {v.ys?.map((n) => <text key={n} x="34" y={y(n) + 4} textAnchor="end">{n}</text>)}
      <text x="292" y="194" textAnchor="end">{v.x}</text>
      <text x="6" y="12">{v.y}</text>
      {at && <circle cx={x(at[0])} cy={y(at[1])} r="6" className="meet" />}
    </svg>
  )
}

const between = (points: [number, number][], t: number) => {
  const i = Math.max(1, points.findIndex((p) => p[0] >= t - 1e-9))
  const [a, b] = [points[i - 1]!, points[i]!]
  return a[1] + ((b[1] - a[1]) * (t - a[0])) / (b[0] - a[0])
}
const Glass = ({ widths, level = 0 }: { widths: number[]; level?: number }) => {
  const id = useId()
  const step = 170 / widths.length, max = 9
  const half = (w: number) => (w / max) * 78
  const y = (i: number) => 182 - i * step
  const side = widths.map((w, i) => [half(w), y(i + 0.5)] as const)
  const right = [[side[0]![0], y(0)], ...side, [side.at(-1)![0], y(widths.length)]] as [number, number][]
  const outline = [...right.map(([w, h]) => [90 - w, h] as const).reverse(), ...right.map(([w, h]) => [90 + w, h] as const)]
  return (
    <svg viewBox="0 0 180 190" className="glass" role="img" aria-label={`A glass from the side. Its width from the bottom to the top: ${widths.map((w) => Number(w.toFixed(1))).join(', ')}.${level ? ` The water is at ${Math.round(level * 100)}% of the height.` : ''}`}>
      <clipPath id={id}><path d={`${path(outline)} Z`} /></clipPath>
      <rect x="0" y={182 - 170 * level} width="180" height={170 * level} clipPath={`url(#${id})`} className="water" />
      <path d={path(outline)} className="wall" />
    </svg>
  )
}
export const Vessel = ({ v }: { v: Of<'vessel'> }) => {
  const [poured, setPoured] = useState(0)
  const id = useId()
  if (!v.live) return <Glass widths={v.widths} />
  const points = fillCurve(v.widths) as [number, number][]
  const level = between(points, poured / 100)
  return (
    <div className="filling">
      <div><Glass widths={v.widths} level={level} /><Curve v={{ kind: 'curve', points, x: 'time', y: 'water level', about: `The water level over time. After ${poured}% of the time, the water is at ${Math.round(level * 100)}% of the height.` }} at={[poured / 100, level]} /></div>
      <label htmlFor={id}>Pour the water</label>
      <input id={id} type="range" min="0" max="100" value={poured} aria-valuetext={`${poured}% of the water, ${Math.round(level * 100)}% of the height`} onChange={(e) => setPoured(Number(e.target.value))} />
    </div>
  )
}

/* ---------- Chance ---------- */

export const Spinners = ({ v }: { v: Of<'spinners'> }) => (
  <div className="shapes" role="img" aria-label={v.panels.map((p) => `${p.label}: ${p.parts.length} equal fields, ${p.parts.filter((t) => t === 'unit').length} yellow.`).join(' ')}>
    {v.panels.map((p) => {
      const at = (i: number) => { const a = (2 * Math.PI * i) / p.parts.length - Math.PI / 2; return `${(80 + 66 * Math.cos(a)).toFixed(2)} ${(88 + 66 * Math.sin(a)).toFixed(2)}` }
      return (
        <div key={p.label}>
          <svg viewBox="0 0 160 160" width="170" height="170">
            {p.parts.map((t, i) => <path key={i} d={`M80 88 L${at(i)} A66 66 0 0 1 ${at(i + 1)} Z`} className={`tone ${t}`} />)}
            <path d="M70 6 H90 L80 26 Z" className="needle" />
          </svg>
          <span>{p.label}</span>
        </div>
      )
    })}
  </div>
)

const series = (p: number, size: number) => {
  let n = 0
  for (let i = 0; i < size; i++) if (Math.random() < p) n++
  return n / size
}
export const Trials = ({ v }: { v: Of<'trials'> }) => {
  const [results, setResults] = useState<number[][]>(() => v.runs.map(() => []))
  const total = results[0]!.length
  const more = () => setResults(results.map((r, i) => [...r, ...Array.from({ length: 50 }, () => series(v.runs[i]!.p, v.runs[i]!.size))]))
  const pct = (x: number) => `${Math.round(100 * x)}%`
  return (
    <div className="trials">
      {v.runs.map((run, i) => {
        const stacks = new Map<number, number>()
        const marks = results[i]!.map((x) => { const c = Math.round(x * 50), n = stacks.get(c) ?? 0; stacks.set(c, n + 1); return [c, n] as const })
        const step = Math.min(7, 78 / Math.max(1, ...stacks.values()))
        const low = pct(Math.min(...results[i]!)), high = pct(Math.max(...results[i]!))
        return (
          <div key={run.name}>
            <p><b>{run.name}</b> {total > 0 && <span className="meta">share of “{v.event}” from {low} to {high}</span>}</p>
            <svg viewBox="0 0 420 112" role="img" aria-label={total ? `${run.name}: ${total} series. The share of ${v.event} goes from ${low} to ${high}.` : `${run.name}: an empty line from 0% to 100%.`}>
              <line x1="10" x2="410" y1="90" y2="90" className="axis" />
              {[0, 25, 50, 75, 100].map((n) => <g key={n}><line x1={10 + 4 * n} x2={10 + 4 * n} y1="86" y2="94" className="axis" /><text x={10 + 4 * n} y="109" textAnchor={n === 0 ? 'start' : n === 100 ? 'end' : 'middle'}>{n}%</text></g>)}
              {marks.map(([c, n], k) => <circle key={k} cx={10 + 8 * c} cy={84 - n * step} r="3.2" />)}
            </svg>
          </div>
        )
      })}
      <div className="actions"><button type="button" onClick={more} disabled={total >= 500}>{total ? '50 more series' : 'Run 50 series'}</button>{total > 0 && <button type="button" className="quiet" onClick={() => setResults(v.runs.map(() => []))}>Start again</button>}<span className="meta" role="status">{total > 0 && `${total} series`}</span></div>
    </div>
  )
}
