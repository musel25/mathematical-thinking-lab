import { useState } from 'react'
import { SKILLS } from '../../content/curriculum'
import { exercise, followUp, fresh, hasTemplate } from '../../content/registry'
import { ERRORS, type ErrorKind } from '../../content/types'
import { challengeFamilies } from '../../engine/plan'
import { seen, unaided } from '../../engine/state'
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
  const pick = () => fresh(family, seen(getState()))
  const [id, setId] = useState(pick)
  return <div className="page"><h1>Challenge</h1><p><a href="#/challenges">All challenges</a></p><Work key={id} id={id} mode="challenge" onDone={() => { setId(pick()); go('challenges') }} doneLabel="Back to the challenges" /></div>
}

export const ErrorsPage = () => {
  const s = useStore()
  const [kind, setKind] = useState<ErrorKind | 'all'>('all')
  const [redo, setRedo] = useState<string | null>(null)
  const entries = s.attempts.flatMap((a) => a.parts.flatMap((p, i) => p.errors.map((e, j) => ({ a, part: i, e, key: `${a.exercise}-${a.at}-${i}-${j}` })))).reverse()
  const kinds = [...new Set(entries.map((x) => x.e.error))]
  const list = entries.filter((x) => kind === 'all' || x.e.error === kind).slice(0, 60)
  if (redo) return <div className="page"><h1>The same structure, a new problem</h1><p><button className="quiet" onClick={() => setRedo(null)}>Back to the notebook</button></p><Work key={redo} id={redo} mode="practice" onDone={() => setRedo(null)} doneLabel="Back to the notebook" /></div>
  if (!entries.length) return <div className="page"><h1>Error notebook</h1><p className="lead">The notebook is empty. When an answer is not right, you will find here the problem, your answer, the reason and what happened later.</p><p>An error with a reason is one of the most useful things that you can collect.</p><div className="actions"><a className="button primary" href="#/">Go to today</a></div></div>
  return (
    <div className="page">
      <h1>Error notebook</h1>
      <p className="lead">Read an old error and explain it to yourself before you open the reasoning.</p>
      <div className="filter"><label htmlFor="kind">Type of error</label><select id="kind" value={kind} onChange={(e) => setKind(e.target.value as ErrorKind | 'all')}><option value="all">All types ({entries.length})</option>{kinds.map((k) => <option key={k} value={k}>{ERRORS[k]} ({entries.filter((x) => x.e.error === k).length})</option>)}</select></div>
      {list.map(({ a, part, e, key }) => {
        const ex = exercise(a.exercise)
        const later = s.attempts.filter((b) => b.skill === a.skill && b.at > a.at)
        return (
          <article className="entry" key={key}>
            <h2>{ERRORS[e.error]}</h2>
            <p className="meta">{SKILLS[a.skill]!.name} · {new Date(a.at).toLocaleDateString(undefined, { day: 'numeric', month: 'long' })}</p>
            <dl><div><dt>Your answer</dt><dd>{e.given || 'No answer'}</dd></div>{ex.parts[part] && <div><dt>To</dt><dd><Inline>{ex.parts[part].label}</Inline></dd></div>}<div><dt>Why</dt><dd><Inline>{e.say}</Inline></dd></div>
              <div><dt>Since then</dt><dd>{later.length ? `${later.filter(unaided).length} of ${later.length} later problems of this micro-skill solved without help` : 'No later problem of this micro-skill yet'}</dd></div></dl>
            <details><summary>The problem and its reasoning</summary><Rich>{ex.prompt}</Rich>{ex.visual && <Visual v={ex.visual} />}<ol className="solution">{ex.solution.map((x, i) => <li key={i}><Inline>{x}</Inline></li>)}</ol></details>
            <div className="actions"><button onClick={() => { setRedo(followUp(ex, seen(getState()))); window.scrollTo(0, 0) }}>Solve a similar problem</button></div>
          </article>
        )
      })}
    </div>
  )
}
