import { useEffect, useRef, useState } from 'react'
import { SKILLS } from '../../content/curriculum'
import { lesson, LESSONS } from '../../content/lessons'
import { fresh } from '../../content/registry'
import { LESSON_PARTS, type LessonBlock } from '../../content/types'
import { type State, seen } from '../../engine/state'
import { Inline, Rich } from '../Rich'
import { update, useStore } from '../store'
import { Visual } from '../Visual'
import { Work } from '../Work'

const change = (id: string, f: (p: State['lessons'][string]) => Partial<State['lessons'][string]>) =>
  update((s) => { const p = s.lessons[id] ?? { block: 0, done: false, notes: {} }; return { lessons: { ...s.lessons, [id]: { ...p, ...f(p) } } } })
const note = (id: string, key: string, text: string) => change(id, (p) => ({ notes: { ...p.notes, [key]: text } }))

export const LessonPage = ({ id }: { id: string }) => {
  const s = useStore()
  const l = lesson(id)!
  const p = s.lessons[id] ?? { block: 0, done: false, notes: {} }
  const end = useRef<HTMLDivElement>(null)
  const moved = useRef(false)
  useEffect(() => { if (moved.current) { end.current?.focus({ preventScroll: true }); end.current?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }) } }, [p.block])
  const finish = () => {
    moved.current = true
    if (p.block < l.blocks.length - 1) change(id, (x) => ({ block: x.block + 1 }))
    else change(id, () => ({ done: true }))
  }
  const inSession = s.session && s.session.lesson === id && !s.session.done.includes('lesson')
  const following = LESSONS[LESSONS.indexOf(l) + 1]
  return (
    <div className="page lesson">
      <h1>{l.title}</h1>
      <p className="lead">{l.question}</p>
      <ol className="parts" aria-label="Parts of this lesson">{l.blocks.map((b, i) => <li key={b.part} className={i < p.block || p.done ? 'done' : i === p.block ? 'now' : ''} title={LESSON_PARTS[b.part]}><span className="sr">{LESSON_PARTS[b.part]}{i < p.block || p.done ? ', done' : i === p.block ? ', current' : ''}</span></li>)}</ol>
      {l.blocks.slice(0, p.block + 1).map((b, i) => (
        <section key={b.part} className="block" ref={i === p.block ? end : undefined} tabIndex={-1} aria-label={LESSON_PARTS[b.part]}>
          <h2>{LESSON_PARTS[b.part]}</h2>
          <Block b={b} lessonId={id} notes={p.notes} current={i === p.block && !p.done} onDone={finish} />
        </section>
      ))}
      {p.done && (
        <section className="block">
          <h2>What comes next</h2>
          <p>You have met {l.skills.map((k) => SKILLS[k]!.name.toLowerCase()).join(', ')}. Meeting an idea is not the same as mastering it. The daily sessions bring these ideas back, in other situations, after 1, 3, 7, 14 and 30 days.</p>
          <div className="actions">
            <a className="button primary" href="#/">{inSession ? 'Return to the session' : 'Go to today'}</a>
            {following && !inSession && <a className="button" href={`#/lesson/${following.id}`}>Next lesson: {following.title}</a>}
          </div>
        </section>
      )}
      {inSession && !p.done && <p className="meta"><a href="#/">Pause the lesson and return to the session</a></p>}
    </div>
  )
}

const Block = ({ b, lessonId, notes, current, onDone }: { b: LessonBlock; lessonId: string; notes: Record<string, string>; current: boolean; onDone: () => void }) => {
  const [compared, setCompared] = useState(!!notes[`${b.part}:seen`])
  const [step, setStep] = useState(current ? 1 : b.steps?.length ?? 0)
  const asked = !b.ask || compared
  const stepped = !b.steps || step >= b.steps.length
  const ready = asked && stepped
  return (
    <>
      {b.body && <Rich>{b.body}</Rich>}
      {b.visual && <Visual v={b.visual} />}
      {b.ask && <Ask ask={b.ask} value={notes[b.part] ?? ''} compared={compared} onChange={(t) => note(lessonId, b.part, t)} onCompare={() => { setCompared(true); note(lessonId, `${b.part}:seen`, '1') }} />}
      {b.steps && (
        <ol className="worked">
          {b.steps.slice(0, step).map((s, i) => <li key={i}><div><Inline>{s.do}</Inline></div><p><Inline>{s.why}</Inline></p></li>)}
        </ol>
      )}
      {b.steps && !stepped && <div className="actions"><button className="primary" onClick={() => setStep(step + 1)}>Show the next step</button><span className="meta">First predict it on paper.</span></div>}
      {b.exercises && ready && <Series ids={b.exercises} part={b.part} lessonId={lessonId} notes={notes} current={current} onDone={onDone} />}
      {!b.exercises && ready && current && <div className="actions"><button className="primary" onClick={onDone}>Continue</button></div>}
    </>
  )
}

const Ask = ({ ask, value, compared, onChange, onCompare }: { ask: NonNullable<LessonBlock['ask']>; value: string; compared: boolean; onChange: (t: string) => void; onCompare: () => void }) => {
  const id = `ask-${ask.question.length}-${ask.compare.length}`
  return (
    <div className="ask">
      <label htmlFor={id}><Inline>{ask.question}</Inline></label>
      <textarea id={id} rows={3} value={value} onChange={(e) => onChange(e.target.value)} />
      {!compared && <div className="actions"><button className="primary" disabled={value.trim().length < 10} onClick={onCompare}>Compare my idea</button><button className="quiet" onClick={onCompare}>I have no idea yet</button></div>}
      {compared && <div className="compare"><strong>One way to see it</strong><Rich>{ask.compare}</Rich></div>}
    </div>
  )
}

/** The chosen exercises are stored with the lesson, so a reload shows the same problems. */
const Series = ({ ids, part, lessonId, notes, current, onDone }: { ids: string[]; part: string; lessonId: string; notes: Record<string, string>; current: boolean; onDone: () => void }) => {
  const s = useStore()
  const key = `${part}:exercises`
  const stored = notes[key]?.split(' ')
  useEffect(() => {
    if (stored || !current) return
    const used = new Set(seen(s))
    note(lessonId, key, ids.map((t) => { const e = fresh(t, used); used.add(e); return e }).join(' '))
  }, [stored, current])
  const [at, setAt] = useState(() => {
    const done = seen(s)
    const open = stored?.findIndex((e) => !done.has(e)) ?? 0
    return open < 0 ? ids.length : open
  })
  if (!stored) return null
  if (!current) return <p className="meta">{stored.length === 1 ? 'You worked on one problem here.' : `You worked on ${stored.length} problems here.`} <a href="#/errors">Your corrections are in the error notebook.</a></p>
  if (at >= stored.length) return <div className="actions"><button className="primary" onClick={onDone}>Continue</button></div>
  const last = at === stored.length - 1
  return (
    <>
      {stored.length > 1 && <p className="meta">Problem {at + 1} of {stored.length}</p>}
      <Work heading="h3" key={stored[at]} id={stored[at]!} mode={part === 'assess' ? 'mixed' : part === 'challenge' ? 'challenge' : 'lesson'} onDone={() => (last ? onDone() : setAt(at + 1))} />
    </>
  )
}
