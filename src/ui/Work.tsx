import { type ReactNode, useId, useRef, useState } from 'react'
import { SKILLS } from '../content/curriculum'
import { exercise, followUp, provenance } from '../content/registry'
import { ERRORS, type Exercise, LEVELS, type Part } from '../content/types'
import { describeRef } from '../content/books'
import { type Answer, emptyAnswer, grade, gradeExam, type Verdict } from '../engine/grade'
import { evidence } from '../engine/mastery'
import { taken } from '../engine/plan'
import { type Mode, type PartResult, unaided } from '../engine/state'
import { parse, previewLatex, variables } from '../math/parser'
import { Inline, Rich, Tex } from './Rich'
import { getState, keep, record } from './store'
import { Picture, Visual } from './Visual'

/* ---------- Inputs ---------- */

type InputProps = { part: Part; value: Answer; onChange: (a: Answer) => void; disabled: boolean; describedBy: string }

const Preview = ({ text }: { text: string }) => {
  const tex = text.trim() ? previewLatex(text) : null
  return <div className="preview" aria-hidden="true">{tex ? <Tex>{tex}</Tex> : <span>{text.trim() ? '…' : ' '}</span>}</div>
}

const Stepper = ({ label, value, onChange, disabled }: { label: string; value: number; onChange: (n: number) => void; disabled: boolean }) => (
  <span className="stepper" role="group" aria-label={label}>
    <button type="button" disabled={disabled || value <= 0} onClick={() => onChange(value - 1)} aria-label={`${label}: one less`}>−</button>
    <output>{value}</output>
    <button type="button" disabled={disabled || value >= 30} onClick={() => onChange(value + 1)} aria-label={`${label}: one more`}>+</button>
  </span>
)

const PartInput = ({ part, value, onChange, disabled, describedBy }: InputProps) => {
  const id = useId()
  const text = (extra: { hint?: string; multiline?: boolean; rows?: number; plain?: boolean } = {}) => (
    <>
      <label htmlFor={id}><Inline>{part.label}</Inline></label>
      {extra.multiline
        ? <textarea id={id} rows={extra.rows ?? 4} value={value.text} disabled={disabled} aria-describedby={describedBy} onChange={(e) => onChange({ ...value, text: e.target.value })} spellCheck={extra.plain} />
        : <div className="field"><input id={id} type="text" autoComplete="off" autoCapitalize="off" spellCheck={false} value={value.text} disabled={disabled} aria-describedby={describedBy} onChange={(e) => onChange({ ...value, text: e.target.value })} />
            {part.kind !== 'set' && <Preview text={value.text} />}</div>}
      {extra.hint && <small>{extra.hint}</small>}
    </>
  )
  switch (part.kind) {
    case 'number': return text()
    case 'expression': return text()
    case 'set': return text()
    case 'system': return text({ multiline: true, hint: Object.entries(part.unknowns).map(([k, v]) => `${k}: ${v}`).join(' · ') })
    case 'explain': return text({ multiline: true, rows: 5, plain: true })
    case 'estimate': return text({ hint: 'A number or a product, for example 60 * 24. There is a range of good answers.' })
    case 'place': {
      const at = (100 * (Number(value.text) - part.min)) / (part.max - part.min)
      return (
        <>
          <label htmlFor={id}><Inline>{part.label}</Inline></label>
          <div className={`placing${value.text ? '' : ' untouched'}`}>
            <input id={id} type="range" min={part.min} max={part.max} step="any" value={value.text || (part.min + part.max) / 2} disabled={disabled} aria-describedby={describedBy} aria-valuetext={value.text ? `${Math.round(at)}% of the line` : 'not placed yet'} onChange={(e) => onChange({ ...value, text: e.target.value })} />
            <span>{part.ends[0]}</span><span>{part.ends[1]}</span>
          </div>
        </>
      )
    }
    case 'model':
      return (
        <fieldset>
          <legend>{part.label}</legend>
          <div className="options compact">
            {part.options.map((o, i) => <label key={i} className="option"><input type="radio" name={id} checked={value.choice === i} disabled={disabled} onChange={() => onChange({ ...value, choice: i })} /><span><Tex>x</Tex> is {o.define}</span></label>)}
          </div>
          <label htmlFor={id}>Equation</label>
          <div className="field"><input id={id} type="text" autoComplete="off" autoCapitalize="off" spellCheck={false} value={value.text} disabled={disabled} aria-describedby={describedBy} onChange={(e) => onChange({ ...value, text: e.target.value })} /><Preview text={value.text} /></div>
        </fieldset>
      )
    case 'choice':
      return (
        <fieldset aria-describedby={describedBy}>
          <legend><Inline>{part.label}</Inline></legend>
          <div className={part.options.some((o) => o.visual) ? 'options pictures' : 'options'}>{part.options.map((o, i) => <label key={i} className="option"><input type="radio" name={id} checked={value.choice === i} disabled={disabled} onChange={() => onChange({ ...value, choice: i })} /><span><Inline>{o.text}</Inline>{o.visual && <Picture v={o.visual} />}</span></label>)}</div>
        </fieldset>
      )
    case 'find-error':
      return (
        <fieldset aria-describedby={describedBy}>
          <legend>{part.label}</legend>
          <div className="options steps">{part.steps.map((s, i) => <label key={i} className="option"><input type="radio" name={id} checked={value.choice === i} disabled={disabled} onChange={() => onChange({ ...value, choice: i })} /><b>{i + 1}</b><span><Inline>{s}</Inline></span></label>)}</div>
        </fieldset>
      )
    case 'bars': {
      const rows = value.bars ?? part.rows.map(() => [0, 0] as [number, number])
      const set = (i: number, j: 0 | 1, n: number) => onChange({ ...value, bars: rows.map((r, k) => (k === i ? (j ? [r[0], n] : [n, r[1]]) : r)) as [number, number][] })
      const width = Math.max(4, ...rows.map(([u, e]) => u + (e ? 0.8 : 0)))
      return (
        <fieldset aria-describedby={describedBy}>
          <legend>{part.label}</legend>
          {part.rows.map((r, i) => (
            <div className="builder" key={r.label}>
              <strong>{r.label}</strong>
              <span className="bars-track">{Array.from({ length: rows[i]![0] }, (_, k) => <span key={k} className="rod unit" style={{ width: `${100 / width}%` }}><span>unit</span></span>)}{rows[i]![1] > 0 && <span className="rod extra" style={{ width: `${80 / width}%` }}><span>{rows[i]![1]}</span></span>}</span>
              <span className="builder-controls"><span>Units <Stepper label={`${r.label}, units`} value={rows[i]![0]} disabled={disabled} onChange={(n) => set(i, 0, n)} /></span><span>Extra <Stepper label={`${r.label}, extra`} value={rows[i]![1]} disabled={disabled} onChange={(n) => set(i, 1, n)} /></span></span>
            </div>
          ))}
        </fieldset>
      )
    }
    case 'counterexample': {
      const names = [...variables(parse(part.right), variables(parse(part.left)))].sort()
      return (
        <fieldset aria-describedby={describedBy}>
          <legend>{part.label}</legend>
          <div className="values">{names.map((n) => <label key={n}><Tex>{`${n} =`}</Tex><input type="text" inputMode="decimal" autoComplete="off" aria-label={`Value of ${n}`} value={value.values?.[n] ?? ''} disabled={disabled} onChange={(e) => onChange({ ...value, values: { ...value.values, [n]: e.target.value } })} /></label>)}</div>
        </fieldset>
      )
    }
  }
}

const hasInput = (p: Part, a: Answer) =>
  p.kind === 'choice' || p.kind === 'find-error' ? a.choice !== undefined
  : p.kind === 'bars' ? !!a.bars?.some(([u, e]) => u || e)
  : p.kind === 'counterexample' ? Object.values(a.values ?? {}).some((v) => v.trim())
  : p.kind === 'model' ? !!a.text.trim() || a.choice !== undefined
  : !!a.text.trim()

export const givenText = (p: Part, a: Answer): string => {
  if (p.kind === 'choice') return a.choice === undefined ? '' : p.options[a.choice]!.text
  if (p.kind === 'find-error') return a.choice === undefined ? '' : `Step ${a.choice + 1}`
  if (p.kind === 'bars') return (a.bars ?? []).map(([u, e], i) => `${p.rows[i]!.label}: ${u} units${e ? ` and ${e} extra` : ''}`).join('; ')
  if (p.kind === 'counterexample') return Object.entries(a.values ?? {}).map(([k, v]) => `${k} = ${v}`).join(', ')
  if (p.kind === 'model') return `${a.text}${a.choice === undefined ? '' : `  (x is ${p.options[a.choice]!.define})`}`
  if (p.kind === 'place') return a.text && `a point near ${Number(Number(a.text).toPrecision(2)).toLocaleString('en-US')}`
  return a.text
}

/* ---------- Feedback ---------- */

const TITLE = { correct: 'Correct', almost: 'Almost there', unreadable: 'Not checked yet', review: 'Now assess your own text' } as const
const Feedback = ({ v, id }: { v: Verdict | null; id: string }) => (
  <div id={id} role="status" className={v ? `feedback ${v.status}` : 'feedback-empty'}>
    {v && <><strong>{v.status === 'wrong' ? ERRORS[v.error] : TITLE[v.status]}</strong><Rich>{v.status === 'correct' ? v.say.replace(/^Correct\.\s*/, '') : v.say}</Rich></>}
  </div>
)

const SelfReview = ({ part, missing, showExample, onDone }: { part: Extract<Part, { kind: 'explain' }>; missing: string[]; showExample: boolean; onDone: (met: number[]) => void }) => {
  const [met, setMet] = useState<number[]>([])
  return (
    <div className="self-review">
      {missing.length > 0 && <p>I did not find {missing.map((m) => `“${m}”`).join(' or ')} in your text. This is only a search for words, so decide for yourself.</p>}
      {part.criteria.map((c, i) => <label key={i} className="option"><input type="checkbox" checked={met.includes(i)} onChange={() => setMet(met.includes(i) ? met.filter((x) => x !== i) : [...met, i])} /><span><Inline>{c}</Inline></span></label>)}
      {showExample ? <details><summary>Compare with an example</summary><Rich>{part.exemplar}</Rich></details> : <p className="meta">An example becomes available when the other parts are complete.</p>}
      <button type="button" className="primary" onClick={() => onDone(met)}>Save my assessment</button>
    </div>
  )
}

const POLYA = [
  ['Understand', 'What is unknown? What is given? Can you say the problem in your own words?'],
  ['Plan', 'Can you draw it? Which quantities are connected? Do you know a similar problem?'],
  ['Carry out', 'Can you give a reason for each step?'],
  ['Look back', 'Does the result fit every statement in the text? Is there a second way?'],
] as const

/* ---------- One exercise ---------- */

interface Props {
  id: string
  mode: Mode
  onDone: () => void
  doneLabel?: string
  /** One answer for each part, no hints, feedback at the end. */
  exam?: boolean
  /** The heading level that fits the page around the exercise. */
  heading?: 'h2' | 'h3'
}

const blank = (p: Part): PartResult => ({ kind: p.kind, first: false, solved: false, errors: [] })

const Problem = ({ e, mode, exam, heading: Heading, footer }: { e: Exercise; mode: Mode; exam: boolean; heading: 'h2' | 'h3'; footer: (solutionShown: boolean) => ReactNode }) => {
  const [saved] = useState(() => getState().open[e.id])
  const [answers, setAnswers] = useState<Answer[]>(() => saved?.answers ?? e.parts.map(emptyAnswer))
  const [verdicts, setVerdicts] = useState<(Verdict | null)[]>(() => e.parts.map(() => null))
  const [closed, setClosed] = useState<boolean[]>(() => saved?.closed ?? e.parts.map(() => false))
  const [hints, setHints] = useState(saved?.hints ?? 0)
  const [misses, setMisses] = useState(saved?.misses ?? 0)
  const [shown, setShown] = useState(false)
  const [finished, setFinished] = useState(false)
  const [notice, setNotice] = useState('')
  const results = useRef<PartResult[]>(saved?.parts ?? e.parts.map(blank))
  const started = useRef(Date.now() - (saved?.ms ?? 0))
  const uid = useId()

  const wins = evidence(getState(), e.skill).filter(unaided).length
  // A quick look needs no plan.
  const intuitive = SKILLS[e.skill]!.module === 0
  const guided = !intuitive && ['lesson', 'practice'].includes(mode) && wins < 4
  const hidden = ['mixed', 'assessment', 'challenge', 'diagnostic', 'review'].includes(mode) && !finished

  const save = (now: { closed?: boolean[]; hints?: number; misses?: number }) =>
    keep(e.id, { answers, closed, hints, misses, ...now, parts: results.current, ms: Date.now() - started.current })

  const finish = (solutionShown: boolean) => {
    setFinished(true)
    record({ exercise: e.id, skill: e.skill, level: e.level, competencies: e.competencies, mode, at: Date.now(), ms: Date.now() - started.current, hints, solutionShown, parts: results.current })
  }

  /** Stores the consequences of one verdict and returns true when the part is complete. */
  const settle = (i: number, v: Verdict, a: Answer): boolean => {
    const r = results.current[i]!
    const given = givenText(e.parts[i]!, a)
    if (v.status === 'correct') results.current[i] = { ...r, first: r.errors.length === 0, solved: true }
    if (v.status === 'wrong' && r.errors.at(-1)?.given !== given) results.current[i] = { ...r, errors: [...r.errors, { error: v.error, given, say: v.say }] }
    // A self-review ends the part also when the learner found a gap.
    return v.status === 'correct' || (v.status === 'wrong' && (exam || a.met !== undefined))
  }

  const check = () => {
    const open = e.parts.map((_, i) => i).filter((i) => !closed[i])
    const ready = open.filter((i) => hasInput(e.parts[i]!, answers[i]!))
    if (!ready.length) return setNotice('Write an answer first. An incomplete idea is a good start.')
    if (exam && ready.length < open.length) return setNotice('Answer every part, or choose “I do not know this yet”.')
    setNotice('')
    const next = [...verdicts], nextClosed = [...closed]
    const graded = ready.map((i) => [i, (exam ? gradeExam : grade)(e.parts[i]!, answers[i]!)] as const)
    const blocked = exam && graded.some(([, v]) => v.status !== 'correct' && v.status !== 'wrong')
    for (const [i, v] of graded) {
      if (blocked) next[i] = v.status === 'correct' || v.status === 'wrong' ? null : v
      else {
        nextClosed[i] = settle(i, v, answers[i]!)
        next[i] = exam ? null : v
      }
    }
    const nextMisses = misses + (!blocked && graded.some(([, v]) => v.status === 'wrong') ? 1 : 0)
    setVerdicts(next)
    setClosed(nextClosed)
    setMisses(nextMisses)
    if (nextClosed.every(Boolean)) finish(false)
    else save({ closed: nextClosed, misses: nextMisses })
  }

  const assess = (i: number, met: number[]) => {
    const a = { ...answers[i]!, met }
    const v = grade(e.parts[i]!, a)
    settle(i, v, a)
    const nextClosed = closed.map((c, k) => c || k === i)
    setAnswers(answers.map((x, k) => (k === i ? a : x)))
    setVerdicts(verdicts.map((x, k) => (k === i ? v : x)))
    setClosed(nextClosed)
    if (nextClosed.every(Boolean)) finish(false)
    else save({ closed: nextClosed })
  }

  const giveUp = () => {
    if (exam) results.current = results.current.map((r) => (r.solved ? r : { ...r, first: false }))
    else setShown(true)
    finish(!exam)
  }

  const from = provenance(e)
  /** An explanation often names the result of the earlier parts, so its question waits. */
  const waits = (i: number) => !exam && !finished && e.parts[i]!.kind === 'explain' && e.parts.some((q, k) => k < i && q.kind !== 'explain' && !closed[k])
  const reviewing = verdicts.some((v, i) => v?.status === 'review' && !closed[i])
  const toCheck = e.parts.some((_, i) => !closed[i] && verdicts[i]?.status !== 'review')

  return (
    <article className="exercise" data-exercise={e.id}>
      <header>
        <Heading className="context">{e.context}</Heading>
        {!hidden && <p className="meta">{SKILLS[e.skill]!.name}{!intuitive && ` · ${LEVELS[e.level - 1]}`}</p>}
      </header>
      <Rich>{e.prompt}</Rich>
      {e.visual && <Visual v={e.visual} />}
      {guided && !exam && (
        <details className="guide" open={wins < 2 && e.level >= 3}>
          <summary>Four questions for any problem</summary>
          <dl>{POLYA.map(([t, q]) => <div key={t}><dt>{t}</dt><dd>{q}</dd></div>)}</dl>
        </details>
      )}

      <form onSubmit={(ev) => { ev.preventDefault(); check() }}>
        {e.parts.map((p, i) => waits(i) ? <p key={i} className="meta part">One more question appears when you complete the {i === 1 ? 'part' : 'parts'} above.</p> : (
          <div className={`part${closed[i] && !exam ? ' closed' : ''}`} key={i}>
            <PartInput part={p} value={answers[i]!} disabled={closed[i]! || finished || verdicts[i]?.status === 'review'} describedBy={`${uid}-${i}`}
              onChange={(a) => { setAnswers(answers.map((x, k) => (k === i ? a : x))); setNotice('') }} />
            <Feedback v={verdicts[i]!} id={`${uid}-${i}`} />
            {p.kind === 'explain' && verdicts[i]?.status === 'review' && !finished && <SelfReview part={p} missing={(verdicts[i] as Extract<Verdict, { status: 'review' }>).missing} showExample={e.parts.every((q, k) => q.kind === 'explain' || closed[k])} onDone={(met) => assess(i, met)} />}
          </div>
        ))}
        {hints > 0 && !finished && (
          <ol className="hints" aria-live="polite">
            {e.hints.slice(0, hints).map((h, i) => <li key={i}><Rich>{h}</Rich>{i === 2 && e.hintVisual && <Visual v={e.hintVisual} />}</li>)}
          </ol>
        )}
        <p role="alert" className="notice">{notice}</p>
        {!finished && (
          <div className="actions">
            {toCheck && <button className="primary">{exam ? 'Submit answer' : 'Check'}</button>}
            {!exam && !reviewing && hints < 5 && <button type="button" onClick={() => { setHints(hints + 1); save({ hints: hints + 1 }) }}>{hints ? `Next hint (${hints + 1} of 5)` : 'Give me a hint'}</button>}
            {!exam && !reviewing && (hints === 5 || misses >= 3) && <button type="button" className="quiet" onClick={giveUp}>Show the full reasoning</button>}
            {exam && <button type="button" className="quiet" onClick={giveUp}>I do not know this yet</button>}
          </div>
        )}
      </form>

      {finished && !exam && (
        <section className="after">
          {e.after && <><h3>{e.after.kind === 'trials' || e.after.kind === 'vessel' ? 'Try it' : 'Look again'}</h3><Visual v={e.after} /></>}
          {shown && <p>The complete reasoning follows. Read it slowly. After that, a new problem with the same structure shows you if it is clear.</p>}
          <details open={shown}>
            <summary>The full reasoning</summary>
            <ol className="solution">{e.solution.map((s, i) => <li key={i}><Inline>{s}</Inline></li>)}</ol>
            {e.parts.map((p, i) => p.kind === 'explain' && <div key={i} className="compare"><strong>An example of an explanation</strong><Rich>{p.exemplar}</Rich></div>)}
            <p className="meta">Valid for: <Inline>{e.domain}</Inline></p>
          </details>
          <details>
            <summary>Where this idea lives</summary>
            <p>Micro-skill: {SKILLS[e.skill]!.name}. {e.heuristics && `Strategies: ${e.heuristics.join(', ').toLowerCase()}.`}</p>
            <ul>{from.references.map((r) => { const d = describeRef(r); return <li key={r}>{d.book.title}, {d.section}: {d.title}</li> })}</ul>
          </details>
          <div className="actions">{footer(shown)}</div>
        </section>
      )}
      {finished && exam && <div className="actions">{footer(false)}</div>}
    </article>
  )
}

/** An exercise with its obligation: after a complete solution, the learner solves an equivalent problem. */
export const Work = ({ id, mode, onDone, doneLabel = 'Continue', exam = false, heading = 'h2' }: Props) => {
  const [current, setCurrent] = useState(id)
  return (
    <Problem key={current} e={exercise(current)} mode={mode} exam={exam} heading={heading}
      footer={(solutionShown) => solutionShown
        ? <><button className="primary" autoFocus onClick={() => setCurrent(followUp(exercise(current), taken(getState())))}>Solve an equivalent problem</button><button className="quiet" onClick={onDone}>Not now</button></>
        : <button className="primary" autoFocus onClick={onDone}>{doneLabel}</button>} />
  )
}

