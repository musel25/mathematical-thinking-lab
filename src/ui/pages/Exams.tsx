import { useEffect, useState } from 'react'
import { MODULES, moduleOf, SKILLS } from '../../content/curriculum'
import { exercise, fresh } from '../../content/registry'
import { demonstrated, moduleCriteria, skillReport } from '../../engine/mastery'
import { answered, buildAssessment, nextDiagnostic, nextLesson, pickFamily, taken } from '../../engine/plan'
import { type Attempt, unaided } from '../../engine/state'
import { Inline, Rich } from '../Rich'
import { getState, update, useStore } from '../store'
import { Work } from '../Work'

const STATUS = { new: 'Not started', learning: 'In progress', secure: 'Secure', due: 'Ready for review' } as const

export const DiagnosticPage = () => {
  const s = useStore()
  const asked = s.attempts.filter((a) => a.mode === 'diagnostic')
  const [id, setId] = useState(() => (s.diagnostic === 'done' ? null : nextDiagnostic(s)))
  const [started, setStarted] = useState(asked.length > 0)
  // The learner can close the page between the last answer and the result.
  useEffect(() => { if (!id && s.diagnostic !== 'done') update(() => ({ diagnostic: 'done' })) }, [id, s.diagnostic])
  if (s.diagnostic === 'done' || !id) return <DiagnosticResult attempts={asked} />
  if (!started)
    return (
      <div className="page">
        <h1>Find your starting point</h1>
        <p className="lead">You will see 16 problems or fewer. They measure different abilities separately: to read a situation, to write an equation, to work with symbols, and to find a strategy.</p>
        <ul>
          <li>Use paper. You do not need a calculator.</li>
          <li>You have one answer for each question, and you receive no correction until the end.</li>
          <li>Do not guess. “I do not know this yet” gives a better plan.</li>
          <li>Your progress is saved. You can stop and continue later.</li>
        </ul>
        <div className="actions"><button className="primary" onClick={() => { setStarted(true); update(() => ({ diagnostic: 'open' })) }}>Begin</button></div>
      </div>
    )
  const advance = () => {
    const next = nextDiagnostic(getState())
    if (!next) update(() => ({ diagnostic: 'done' }))
    setId(next)
  }
  return (
    <div className="page">
      <h1>Your starting point</h1>
      <p className="meta">Problem {asked.length + (asked.some((a) => a.exercise === id) ? 0 : 1)} of 16 at most</p>
      <Work key={id} id={id} mode="diagnostic" exam onDone={advance} doneLabel="Next problem" />
    </div>
  )
}

export const Corrections = ({ attempts }: { attempts: Attempt[] }) => (
  <div className="results">
    {attempts.map((a) => {
      const e = exercise(a.exercise)
      const good = unaided(a)
      return (
        <details key={a.exercise}>
          <summary><span className={`mark ${good ? 'yes' : 'no'}`}>{good ? 'Solved' : 'Not solved'}</span> {e.context} <span className="meta">{SKILLS[e.skill]!.name}</span></summary>
          <Rich>{e.prompt}</Rich>
          {a.parts.flatMap((p) => p.errors).map((x, i) => <p key={i} className="correction"><b>You wrote: {x.given || 'nothing'}</b><br /><Inline>{x.say}</Inline></p>)}
          <ol className="solution">{e.solution.map((x, i) => <li key={i}><Inline>{x}</Inline></li>)}</ol>
        </details>
      )
    })}
  </div>
)

const DiagnosticResult = ({ attempts }: { attempts: Attempt[] }) => {
  const s = useStore()
  const next = nextLesson(s)
  const known = demonstrated(s)
  return (
    <div className="page">
      <h1>Where you start</h1>
      <p className="lead">{next ? <>Begin with <b>{next.title}</b>. The lessons before it, if there are any, cover skills that you already showed.</> : 'You already show the skills of the first four modules. Use the challenges, and take each module assessment to confirm it.'}</p>
      <p>This result describes your training so far. It does not describe your ability. Skills that you showed will return once in a review, to confirm them.</p>
      <table className="grid wide"><thead><tr><th scope="col">Module</th><th scope="col">Solved</th><th scope="col">Skills shown</th></tr></thead>
        <tbody>{MODULES.slice(0, 4).map((m) => { const own = attempts.filter((a) => SKILLS[a.skill]!.module === m.n); return <tr key={m.n}><th scope="row">{m.n}. {m.title}</th><td>{own.filter(unaided).length} of {own.length}</td><td>{m.skills.filter((k) => known.has(k.id)).length} of {m.skills.length}</td></tr> })}</tbody></table>
      <div className="actions">{next ? <a className="button primary" href={`#/lesson/${next.id}`}>Open “{next.title}”</a> : <a className="button primary" href="#/challenges">Open the challenges</a>}<a className="button" href="#/">Plan a daily session</a></div>
      <h2>The problems, with their reasoning</h2>
      <Corrections attempts={attempts} />
    </div>
  )
}

export const PracticePage = ({ skill }: { skill: string }) => {
  const s = useStore()
  const pick = () => { const st = getState(); return fresh(pickFamily(st, skill).id, taken(st)) }
  const [id, setId] = useState(pick)
  const r = skillReport(s, skill, Date.now())
  return (
    <div className="page">
      <h1>{SKILLS[skill]!.name}</h1>
      <p className="lead">{moduleOf(skill).title}. {STATUS[r.status]}{r.accuracy !== null && `: ${Math.round(r.accuracy * r.items)} of your last ${r.items} new ${r.items === 1 ? 'problem' : 'problems'} solved without help`}.</p>
      <Work key={id} id={id} mode="practice" onDone={() => setId(pick())} doneLabel="Next problem" />
    </div>
  )
}

export const AssessmentPage = ({ module }: { module: number }) => {
  const s = useStore()
  const m = MODULES[module - 1]!
  const ids = s.assessments[module]
  const [current, setCurrent] = useState<string | null>(() => { const done = answered(getState()); return ids?.find((i) => !done.has(i)) ?? null })
  const start = () => {
    const next = buildAssessment(getState(), module)
    update((x) => ({ assessments: { ...x.assessments, [module]: next } }))
    setCurrent(next[0]!)
  }
  const advance = () => { const done = answered(getState()); setCurrent(getState().assessments[module]!.find((i) => !done.has(i)) ?? null) }
  if (ids && current)
    return <div className="page"><h1>Assessment: {m.title}</h1><p className="meta">Problem {ids.indexOf(current) + 1} of {ids.length}</p><Work key={current} id={current} mode="assessment" exam onDone={advance} doneLabel={ids.at(-1) === current ? 'See the result' : 'Next problem'} /></div>
  const attempts = ids?.map((i) => s.attempts.find((a) => a.mode === 'assessment' && a.exercise === i)).filter((a) => !!a) ?? []
  const good = attempts.filter(unaided).length
  return (
    <div className="page">
      <h1>Assessment: {m.title}</h1>
      {ids ? <p className="lead">You solved {good} of {ids.length} problems without help.</p> : <p className="lead">New problems from every micro-skill of this module, in mixed order. You have one answer for each part. There are no hints.</p>}
      <p>An assessment is one part of the evidence. The module is mastered when you meet all six criteria.</p>
      <Criteria module={module} />
      <div className="actions"><button className={ids ? '' : 'primary'} onClick={start}>{ids ? 'Take a new assessment' : 'Start the assessment'}</button></div>
      {ids && <><h2>The problems, with their reasoning</h2><Corrections attempts={attempts} /></>}
    </div>
  )
}

export const Criteria = ({ module }: { module: number }) => {
  const s = useStore()
  return <ul className="criteria">{moduleCriteria(s, module, Date.now()).map((c) => <li key={c.label}><span className={`mark ${c.met ? 'yes' : 'no'}`}>{c.met ? 'Met' : 'Not met'}</span><span>{c.label}</span><span className="meta">{c.detail}</span></li>)}</ul>
}
