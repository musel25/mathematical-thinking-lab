import type { Visual as V } from '../content/types'
import { Curve, Dots as Cloud, Shapes, Spinners, Trials, Vessel } from './Pictures'
import { Inline } from './Rich'

const Bars = ({ v }: { v: Extract<V, { kind: 'bars' }> }) => {
  const max = Math.max(...v.rows.map((r) => r.parts.reduce((s, p) => s + p.w, 0)))
  return (
    <div className="bars" role="img" aria-label={describe(v)}>
      <div className="bars-rows">
        {v.rows.map((r, i) => (
          <div className="bars-row" key={i}>
            <span className="bars-label">{r.label}</span>
            <span className="bars-track">
              {r.parts.map((p, j) => (
                <span key={j} className={`rod ${p.tone}`} style={{ width: `${(100 * p.w) / max}%` }}><span>{p.label}</span></span>
              ))}
            </span>
          </div>
        ))}
      </div>
      {v.total && <div className="bars-total"><span>{v.total}</span></div>}
    </div>
  )
}

const Line = ({ v }: { v: Extract<V, { kind: 'line' }> }) => {
  const x = (n: number) => 30 + (540 * (n - v.min)) / (v.max - v.min || 1)
  // The first arc goes higher only when the next jump comes back under it.
  const high = (i: number) => !i && !!v.jumps?.some((j) => j.to < j.from)
  return (
    <svg viewBox={v.jumps?.length ? (high(0) ? '0 -46 600 156' : '0 6 600 104') : '0 46 600 64'} className="line" role="img" aria-label={describe(v)}>
      <line x1="10" x2="590" y1="72" y2="72" className="axis" />
      {v.jumps?.map((j, i) => {
        const [a, b] = [x(j.from), x(j.to)]
        const mid = (a + b) / 2
        return (
          <g key={i}>
            <path d={`M${a} 66 Q${mid} ${high(i) ? -62 : -2} ${b} 66`} className={j.to >= j.from ? 'jump' : 'jump back'} />
            <path d={`M${b - 5} 56 L${b} 67 L${b + 5} 56`} className={j.to >= j.from ? 'jump' : 'jump back'} />
            <text x={mid} y={high(i) ? -6 : 26} textAnchor="middle" className="jump-label">{j.label}</text>
          </g>
        )
      })}
      {v.marks.map((m, i) => <g key={i}><line x1={x(m.at)} x2={x(m.at)} y1="65" y2="79" className="axis" /><text x={x(m.at)} y="99" textAnchor="middle">{m.label}</text></g>)}
    </svg>
  )
}

export const Balance = ({ left, right, tilt = 0 }: { left: string[]; right: string[]; tilt?: number }) => {
  const pan = (items: string[], cx: number, dy: number) => {
    const cols = Math.min(4, Math.max(1, items.length))
    return (
      <g className="pan" style={{ transform: `translateY(${dy}px)` }}>
        <path d={`M${cx - 88} 120 H${cx + 88}`} className="beam" />
        {items.map((s, i) => {
          const row = Math.floor(i / cols), inRow = Math.min(cols, items.length - row * cols)
          const w = s === 'x' ? 36 : 40
          const px = cx + ((i % cols) - (inRow - 1) / 2) * 42 - w / 2
          return <g key={i}><rect x={px} y={82 - row * 38} width={w} height={34} rx={3} className={s === 'x' ? 'box unit' : 'box known'} /><text x={px + w / 2} y={104 - row * 38} textAnchor="middle" className={s === 'x' ? 'var' : ''}>{s}</text></g>
        })}
      </g>
    )
  }
  const d = tilt * 14
  return (
    <svg viewBox="0 0 520 190" className="balance" role="img" aria-label={`Balance. Left: ${left.join(', ') || 'empty'}. Right: ${right.join(', ') || 'empty'}. ${tilt ? 'It tips.' : 'It is level.'}`}>
      <path d="M260 126 L236 182 H284 Z" className="stand" />
      <line x1="130" y1={126 + d} x2="390" y2={126 - d} className="beam arm" />
      {pan(left, 130, d)}
      {pan(right, 390, -d)}
    </svg>
  )
}

const Table = ({ v }: { v: Extract<V, { kind: 'table' }> }) => (
  <div className="scroll" tabIndex={0} role="group" aria-label="Table"><table className="grid"><thead><tr>{v.head.map((h, i) => <th key={i} scope="col">{h}</th>)}</tr></thead>
    <tbody>{v.rows.map((r, i) => <tr key={i}>{r.map((c, j) => (j === 0 ? <th key={j} scope="row">{c}</th> : <td key={j}>{c}</td>))}</tr>)}</tbody></table></div>
)

const Dots = ({ rows, cols }: { rows: number; cols: number }) => (
  <svg viewBox={`0 0 ${cols * 28} ${rows * 28}`} style={{ width: `${cols * 1.75}rem` }}>
    {Array.from({ length: rows * cols }, (_, i) => <circle key={i} cx={14 + 28 * (i % cols)} cy={14 + 28 * Math.floor(i / cols)} r="9" />)}
  </svg>
)
const Turned = ({ v }: { v: Extract<V, { kind: 'array' }> }) => (
  <div className="array" role="img" aria-label={describe(v)}>
    <div><Dots rows={v.rows} cols={v.cols} /><span>{v.rows} rows of {v.cols}</span></div>
    <span className="array-turn">seen from the side</span>
    <div><Dots rows={v.cols} cols={v.rows} /><span>{v.cols} rows of {v.rows}</span></div>
  </div>
)

/** Widths are percentages of the same $110. */
export const BatBall = ({ mode }: { mode: 'more' | 'times' }) => (
  <div className="opening-bars" role="img" aria-label={mode === 'more' ? 'Ball: one unit. Bat: one equal unit and an extra piece of 100 dollars. Together 110 dollars.' : 'Ball: one very small unit. Bat: one hundred equal units, in ten groups of ten. Together 110 dollars.'}>
    <div className="opening-rows">
      <span>ball</span><div><i className="rod unit" style={{ width: mode === 'more' ? '4.55%' : '0.99%' }} /><small>{mode === 'more' ? 'one unit' : 'one unit, very thin'}</small></div>
      <span>bat</span><div>{mode === 'more' ? <><i className="rod unit" style={{ width: '4.55%' }} /><i className="rod extra" style={{ width: '90.9%' }}><span>$100 more</span></i></> : Array.from({ length: 10 }, (_, i) => <i key={i} className="rod unit ten" style={{ width: '9.9%' }}><span>10</span></i>)}</div>
    </div>
    <div className="bars-total"><span>$110</span></div>
  </div>
)
const Twins = () => (
  <div className="twins">
    <p><b>Problem 1: $100 more.</b> Together $110.</p><BatBall mode="more" />
    <p><b>Problem 2: 100 times as much.</b> Together $110.</p><BatBall mode="times" />
  </div>
)

const Area = ({ v }: { v: Extract<V, { kind: 'area' }> }) => (
  <div className={`area${v.ratio ? ' scaled' : ''}`} role="img" aria-label={describe(v)}>
    <span className="area-side">{v.side}</span>
    <div className="area-body">
      {v.widths.map((w, i) => <div key={i} style={{ flexGrow: w.w, flexBasis: 0 }}><span className="area-top">{w.label}</span><div className={`area-cell ${w.tone ?? 'known'}`} style={v.ratio ? { height: 'auto', aspectRatio: String((v.ratio * w.w) / v.widths.reduce((s, x) => s + x.w, 0)) } : undefined}>{w.product}</div></div>)}
    </div>
  </div>
)

const describe = (v: V): string => {
  if (v.kind === 'bars') return `Bar model. ${v.rows.map((r) => `${r.label || 'next bar'}: ${r.parts.map((p) => p.label || (p.tone === 'unit' ? 'one unit' : 'a piece')).join(', ')}`).join('. ')}.${v.total ? ` Total: ${v.total}.` : ''}`
  if (v.kind === 'line') return `Number line with marks ${v.marks.map((m) => m.label).join(', ')}.${v.jumps ? ` Jumps: ${v.jumps.map((j) => j.label).join(', ')}.` : ''}`
  if (v.kind === 'area' && v.widths.some((w) => w.tone === 'ghost')) return `Rectangle with height ${v.side}. A strip of length ${v.widths.at(-1)!.label} is cut off.`
  if (v.kind === 'area') return `Rectangle with height ${v.side}, cut into parts of length ${v.widths.map((w) => w.label).join(' and ')}.`
  if (v.kind === 'array') return `${v.rows} rows of ${v.cols} dots. The same dots seen from the side: ${v.cols} rows of ${v.rows}.`
  return ''
}

export const Picture = ({ v }: { v: V }) => {
  switch (v.kind) {
    case 'bars': return <Bars v={v} />
    case 'line': return <Line v={v} />
    case 'balance': return <Balance left={v.left} right={v.right} />
    case 'table': return <Table v={v} />
    case 'array': return <Turned v={v} />
    case 'twins': return <Twins />
    case 'area': return <Area v={v} />
    case 'dots': return <Cloud v={v} />
    case 'shapes': return <Shapes v={v} />
    case 'curve': return <Curve v={v} />
    case 'vessel': return <Vessel v={v} />
    case 'spinners': return <Spinners v={v} />
    case 'trials': return <Trials v={v} />
  }
}

export const Visual = ({ v }: { v: V }) => (
  <figure className="visual">
    <Picture v={v} />
    {v.caption && <figcaption><Inline>{v.caption}</Inline></figcaption>}
  </figure>
)
