import { useState } from 'react'
import { INTUITION_SKILLS, INTUITION_TEXT } from '../../content/curriculum'
import { fresh } from '../../content/registry'
import { evidence } from '../../engine/mastery'
import { looks, pickFamily, taken } from '../../engine/plan'
import { unaided } from '../../engine/state'
import { getState, useStore } from '../store'
import { Work } from '../Work'

export const IntuitionPage = ({ view }: { view: string }) => {
  const s = useStore()
  if (view === 'mix') return <Mix />
  return (
    <div className="page">
      <h1>Mathematical intuition</h1>
      <p className="lead">Equations are one language of mathematics. Before the language, there is something to see: a size, a shape, a pattern, a chance, a thing that does not change.</p>
      <p>For each problem, decide with your eyes or with your feeling first. Then look for a reason. At the end, many problems have an experiment that you can run.</p>
      <div className="actions"><a className="button primary" href="#/intuition/mix">Start a mixed round</a></div>
      <ul className="looks">
        {INTUITION_SKILLS.map((k) => {
          const recent = evidence(s, k.id).slice(-8)
          return <li key={k.id}><div><a href={`#/practice/${k.id}`}>{k.name}</a><p>{INTUITION_TEXT[k.id]}</p></div><span className="meta">{recent.length ? `${recent.filter(unaided).length} of ${recent.length} recent ${recent.length === 1 ? 'problem' : 'problems'} solved` : 'New'}</span></li>
        })}
      </ul>
      <p>Two tools in the laboratory belong here: <a href="#/lab/filling">fill a glass</a> and <a href="#/lab/chance">repeat a chance experiment</a>.</p>
    </div>
  )
}

/** One problem from the topic that the learner used least. The name of the topic does not appear before the answer. */
const Mix = () => {
  const pick = () => { const st = getState(); return fresh(pickFamily(st, looks(st)[0]!).id, taken(st)) }
  const [id, setId] = useState(pick)
  return (
    <div className="page">
      <h1>Look, then decide</h1>
      <p><a href="#/intuition">All kinds of intuition</a></p>
      <Work key={id} id={id} mode="mixed" onDone={() => setId(pick())} doneLabel="Next problem" />
    </div>
  )
}
