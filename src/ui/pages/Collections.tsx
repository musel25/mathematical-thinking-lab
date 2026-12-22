import { useState } from 'react'
import { SKILLS } from '../../content/curriculum'
import { exercise, followUp, fresh, hasTemplate } from '../../content/registry'
import { ERRORS, type ErrorKind } from '../../content/types'
import { challengeFamilies, taken, underway } from '../../engine/plan'
import { unaided } from '../../engine/state'
import { Inline, Rich } from '../Rich'
import { getState, go, useStore } from '../store'
import { Visual } from '../Visual'
import { Work } from '../Work'

export const ChallengesPage = ({ id }: { id: string }) => {
  const s = useStore()
  if (id && hasTemplate(id)) return <Challenge key={id} family={id} />
  return (
    <div className="page">
      <h1>Challenges</h1>
      <p className="lead">These problems do not tell you which method to use. Expect to be stuck for a while. That is the exercise.</p>
      <ul className="list">
        {challengeFamilies().map((t) => {
          const tries = s.attempts.filter((a) => a.exercise.startsWith(`${t.id}#`))
          return <li key={t.id}><a href={`#/challenges/${t.id}`}>{t.id === 'rel.project' ? 'Open modeling project' : exercise(`${t.id}#1`).context}</a><span className="meta">{tries.some(unaided) ? 'Solved without help' : tries.length ? 'Tried' : 'New'}</span></li>
        })}
      </ul>
      <h2>When you are stuck</h2>
      <p>Change the problem before you change the method. Use smaller numbers. Draw it. Suppose that you know the answer, and go backward. Ask what does not change.</p>
    </div>
  )
}
const Challenge = ({ family }: { family: string }) => {
  const pick = () => fresh(family, taken(getState()))
  const [id, setId] = useState(pick)
  return <div className="page"><h1>Challenge</h1><p><a href="#/challenges">All challenges</a></p><Work key={id} id={id} mode="challenge" onDone={() => { setId(pick()); go('challenges') }} doneLabel="Back to the challenges" /></div>
}

export const ErrorsPage = () => {
  const s = useStore()
  const [kind, setKind] = useState<ErrorKind | 'all'>('all')
  const [redo, setRedo] = useState<string | null>(null)
  // One entry for each problem. Several errors in one problem belong together.
  // An assessment gives its corrections at the end, so its errors arrive here after the last answer.
  const wait = underway(s)
  const entries = s.attempts.filter((a) => !wait.has(a.exercise) && a.parts.some((p) => p.errors.length)).reverse()
  const has = (a: (typeof entries)[number], k: ErrorKind) => a.parts.some((p) => p.errors.some((e) => e.error === k))
  const kinds = (Object.keys(ERRORS) as ErrorKind[]).filter((k) => entries.some((a) => has(a, k)))
  const [limit, setLimit] = useState(8)
  const found = entries.filter((a) => kind === 'all' || has(a, kind))
  const list = found.slice(0, limit)
  if (redo) return <div className="page"><h1>The same structure, a new problem</h1><p><button className="quiet" onClick={() => setRedo(null)}>Back to the notebook</button></p><Work key={redo} id={redo} mode="practice" onDone={() => setRedo(null)} doneLabel="Back to the notebook" /></div>
  if (!entries.length) return <div className="page"><h1>Error notebook</h1><p className="lead">The notebook is empty. When an answer is not right, you will find here the problem, your answer, the reason and what happened later.</p><p>An error with a reason is one of the most useful things that you can collect.</p><div className="actions"><a className="button primary" href="#/">Go to today</a></div></div>
  return (
    <div className="page">
      <h1>Error notebook</h1>
      <p className="lead">Read an old error and explain it to yourself before you open the reasoning.</p>
      <div className="filter"><label htmlFor="kind">Type of error</label><select id="kind" value={kind} onChange={(e) => setKind(e.target.value as ErrorKind | 'all')}><option value="all">All types ({entries.length})</option>{kinds.map((k) => <option key={k} value={k}>{ERRORS[k]} ({entries.filter((a) => has(a, k)).length})</option>)}</select></div>
      {list.map((a) => {
        const ex = exercise(a.exercise)
        const later = s.attempts.filter((b) => b.skill === a.skill && b.at > a.at)
        return (
          <article className="entry" key={`${a.exercise}-${a.at}`}>
            <h2>{ex.context}</h2>
            <p className="meta">{SKILLS[a.skill]!.name} · {new Date(a.at).toLocaleDateString(undefined, { day: 'numeric', month: 'long' })}</p>
            <Rich>{ex.prompt}</Rich>
            {ex.visual && <Visual v={ex.visual} />}
            {a.parts.map((p, i) => p.errors.length > 0 && (
              <div className="wrote" key={i}>
                {ex.parts[i] && <p className="meta"><Inline>{ex.parts[i].label}</Inline></p>}
                <p>You wrote {p.errors.map((e, j) => <span key={j}>{j > 0 && ', then '}<b>{e.given || 'nothing'}</b></span>)}. What went wrong?</p>
                <details><summary>Compare with the comment</summary>{p.errors.map((e, j) => <p key={j}><b>{ERRORS[e.error]}.</b> <Inline>{e.say}</Inline></p>)}</details>
              </div>
            ))}
            <details><summary>The full reasoning</summary><ol className="solution">{ex.solution.map((x, i) => <li key={i}><Inline>{x}</Inline></li>)}</ol></details>
            <div className="actions"><button onClick={() => { setRedo(followUp(ex, taken(getState()))); window.scrollTo(0, 0) }}>Solve a similar problem</button><span className="meta">{later.length ? `Since then: ${later.filter(unaided).length} of ${later.length} solved without help` : 'No later problem of this micro-skill yet'}</span></div>
          </article>
        )
      })}
      {found.length > limit && <div className="actions"><button onClick={() => setLimit(limit + 8)}>Show older errors ({found.length - limit})</button></div>}
    </div>
  )
}
