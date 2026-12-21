import { useState } from 'react'
import { lesson } from '../../content/lessons'
import { DAY } from '../../engine/mastery'
import { buildSession, dueSkills, nextLesson, openSkills } from '../../engine/plan'
import type { Session, SessionItem } from '../../engine/state'
import { go, update, useStore } from '../store'
import { Work } from '../Work'

const PHASES = [
  ['retrieval', 'Retrieve', 10, 'Older ideas, without looking back at your notes.'],
  ['lesson', 'Discover', 15, 'One new idea, from a situation to a rule.'],
  ['practice', 'Vary', 20, 'The structures that you are learning now.'],
  ['mixed', 'Choose', 10, 'Mixed problems. You decide the method.'],
  ['reflect', 'Reflect', 5, 'Say what you learned and what is still unclear.'],
] as const
type Phase = (typeof PHASES)[number][0]

const itemsOf = (s: Session, p: Phase): SessionItem[] => (p === 'retrieval' ? s.retrieval : p === 'practice' ? s.practice : p === 'mixed' ? s.mixed : [])
const phaseDone = (s: Session, p: Phase) => (p === 'lesson' ? !s.lesson || s.done.includes('lesson') : p === 'reflect' ? s.reflected : itemsOf(s, p).every((i) => s.done.includes(i.exercise)))
const sameDay = (a: number, b: number) => new Date(a).toDateString() === new Date(b).toDateString()

export const TodayPage = () => {
  const s = useStore()
  const [now] = useState(Date.now)
  const session = s.session && sameDay(s.session.startedAt, now) ? s.session : null
  if (s.diagnostic !== 'done' && !Object.keys(s.lessons).length && !s.attempts.some((a) => a.mode !== 'diagnostic')) return <Welcome open={s.diagnostic === 'open'} />
  if (!session) return <Plan />
  const phase = PHASES.find(([p]) => !phaseDone(session, p))
  return phase ? <Running session={session} phase={phase[0]} /> : <Finished />
}

const Welcome = ({ open }: { open: boolean }) => (
  <div className="page">
    <h1>Learn to see the mathematics in a situation</h1>
    <p className="lead">You will not start with formulas. You will start with situations, draw what you see, and then write it with symbols. Keep paper and a pencil next to you.</p>
    <Problem />
    <div className="actions">
      <a className="button primary" href="#/diagnostic">{open ? 'Continue to find your starting point' : 'Find your starting point'}</a>
      <a className="button" href="#/lesson/parts">Start with the first lesson</a>
    </div>
    <p className="meta">The starting point takes 16 questions or fewer. You can say “I do not know this yet” at any time. This is useful information, not a failure.</p>
  </div>
)

/** The brief's own problem, as the first thing the learner sees. */
const Problem = () => {
  const [mode, setMode] = useState<'more' | 'times'>('more')
  return (
    <section className="opening" aria-label="Two problems that look the same">
      <p className="opening-text">A bat costs{' '}
        <span className="switch" role="group" aria-label="Relationship">
          <button aria-pressed={mode === 'more'} onClick={() => setMode('more')}>$100 more than</button>
          <button aria-pressed={mode === 'times'} onClick={() => setMode('times')}>100 times as much as</button>
        </span>{' '}a ball. Together they cost $110.</p>
      <div className="opening-bars" role="img" aria-label={mode === 'more' ? 'Ball: one unit. Bat: one equal unit and an extra piece of 100.' : 'Ball: one very small unit. Bat: one hundred equal units.'}>
        <span>ball</span><div><i className="rod unit" style={{ width: mode === 'more' ? '4.55%' : '0.99%' }} /></div>
        <span>bat</span><div>{mode === 'more' ? <><i className="rod unit" style={{ width: '4.55%' }} /><i className="rod extra" style={{ width: '90.9%' }}><span>100</span></i></> : <i className="rod unit many" style={{ width: '99%' }} />}</div>
      </div>
      <p>{mode === 'more' ? 'Two equal units and an extra piece.' : 'One hundred and one equal units.'} One phrase changes the whole structure. How much does the ball cost in each case?</p>
    </section>
  )
}

const Track = ({ session, minutes }: { session: Session | null; minutes: number }) => {
  const current = session && PHASES.find(([p]) => !phaseDone(session, p))?.[0]
  return (
    <ol className="track">
      {PHASES.map(([p, name, m, text]) => {
        const state = !session ? 'todo' : phaseDone(session, p) ? 'done' : p === current ? 'now' : 'todo'
        return <li key={p} className={state} style={{ flexGrow: m }} aria-current={state === 'now' ? 'step' : undefined}><b>{name}</b><span>{state === 'done' ? 'done' : `${Math.round((m * minutes) / 60)} min`}</span>{!session && <small>{text}</small>}</li>
      })}
    </ol>
  )
}

const Plan = () => {
  const s = useStore()
  const [now] = useState(Date.now)
  const due = dueSkills(s, now).length
  const next = nextLesson(s)
  const last = s.attempts.at(-1)
  const away = last ? Math.floor((now - last.at) / DAY) : 0
  return (
    <div className="page">
      <h1>Today</h1>
      <p className="lead">{away > 7 ? `You were away for ${away} days. The session starts with ideas that you may have forgotten.` : next ? <>Your next lesson asks: <b>{next.question}</b></> : 'You have completed the lessons that exist now. The sessions keep your skills active.'}</p>
      <Track session={null} minutes={s.settings.minutes} />
      <p>{due ? `${due} ${due === 1 ? 'skill is' : 'skills are'} ready for review.` : 'No skill needs a review today.'}</p>
      <div className="actions">
        <button className="primary" onClick={() => update((x) => ({ session: buildSession(x, Date.now()) }))}>Start the session</button>
        {next && <a className="button" href={`#/lesson/${next.id}`}>Open the lesson only</a>}
      </div>
    </div>
  )
}

const markDone = (id: string) => update((s) => (s.session ? { session: { ...s.session, done: [...s.session.done, id] } } : {}))

const Running = ({ session, phase }: { session: Session; phase: Phase }) => {
  const s = useStore()
  const items = itemsOf(session, phase)
  const at = items.findIndex((i) => !session.done.includes(i.exercise))
  const item = items[at]
  const [, name, , text] = PHASES.find(([p]) => p === phase)!
  const next = session.lesson ? lesson(session.lesson) : null
  const learned = next && s.lessons[next.id]?.done
  /** A finished lesson opens new skills, so the rest of the session is planned again. */
  const afterLesson = () => update((x) => {
    const fresh = buildSession(x, Date.now())
    return { session: { ...session, practice: fresh.practice, mixed: fresh.mixed, done: [...session.done, 'lesson'] } }
  })
  return (
    <div className="page">
      <h1>{name}</h1>
      <Track session={session} minutes={s.settings.minutes} />
      <p className="lead">{text}{item && items.length > 1 ? ` Problem ${at + 1} of ${items.length}.` : ''}</p>
      {phase === 'lesson' && next && (
        <section className="lesson-card">
          <h2>{next.title}</h2>
          <p>{next.question}</p>
          <p className="meta">{learned ? 'You completed this lesson. Now use its ideas.' : `The complete lesson takes about ${next.minutes} minutes. Work for about ${Math.round((15 * s.settings.minutes) / 60)} minutes and continue tomorrow. Your place is saved.`}</p>
          <div className="actions">
            {!learned && <button className="primary" onClick={() => go(`lesson/${next.id}`)}>{s.lessons[next.id] ? 'Continue the lesson' : 'Open the lesson'}</button>}
            <button className={learned ? 'primary' : ''} onClick={afterLesson}>{openSkills(s).length ? 'Go to practice' : 'Stop here and reflect'}</button>
          </div>
        </section>
      )}
      {item && <Work key={item.exercise} id={item.exercise} mode={item.mode} onDone={() => markDone(item.exercise)} />}
      {phase === 'reflect' && <Reflect session={session} />}
    </div>
  )
}

const Reflect = ({ session }: { session: Session }) => {
  const s = useStore()
  const [text, setText] = useState('')
  const wrong = s.attempts.filter((a) => a.at >= session.startedAt).flatMap((a) => a.parts.flatMap((p) => p.errors))
  return (
    <form onSubmit={(e) => { e.preventDefault(); update((x) => ({ reflections: text.trim() ? [...x.reflections, { at: Date.now(), text: text.trim() }] : x.reflections, session: x.session && { ...x.session, reflected: true } })) }}>
      {wrong.length > 0 && <><p>These corrections came up today. Which one can you explain without help?</p><ul className="corrections">{wrong.slice(-3).map((w, i) => <li key={i}><b>{w.given || 'Your answer'}</b> {w.say.replace(/[`*]/g, '')}</li>)}</ul></>}
      <label htmlFor="reflection">Which relationship did you see today that you did not see before? What is still unclear?</label>
      <textarea id="reflection" rows={5} value={text} onChange={(e) => setText(e.target.value)} />
      <div className="actions"><button className="primary">{text.trim() ? 'Save and finish' : 'Finish without a note'}</button></div>
    </form>
  )
}

const Finished = () => {
  const s = useStore()
  const last = s.reflections.at(-1)
  return (
    <div className="page">
      <h1>The session is complete</h1>
      <p className="lead">Stop here for today. Forgetting a little before the next review makes the review stronger.</p>
      {last && last.at >= s.session!.startedAt && <blockquote>{last.text}</blockquote>}
      <div className="actions"><a className="button" href="#/errors">Look at your error notebook</a><button onClick={() => update((x) => ({ session: buildSession(x, Date.now()) }))}>Plan one more session</button></div>
    </div>
  )
}
