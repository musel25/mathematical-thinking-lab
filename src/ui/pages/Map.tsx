import { useState } from 'react'
import { BOOKS, describeRef } from '../../content/books'
import { MODULES, type Module, PILOT, SKILLS, STAGES } from '../../content/curriculum'
import { LESSONS } from '../../content/lessons'
import { demonstrated, moduleCriteria, skillReport } from '../../engine/mastery'
import { useStore } from '../store'

type Status = 'planned' | 'new' | 'learning' | 'shown' | 'secure' | 'due'
const LABEL: Record<Status, string> = { new: 'Not started', learning: 'In progress', shown: 'Shown in the diagnostic', secure: 'Secure', due: 'Ready for review', planned: 'Designed, not built yet' }

const useStatus = () => {
  const s = useStore()
  const [now] = useState(Date.now)
  const known = demonstrated(s)
  return (id: string): Status => {
    if (!PILOT.includes(SKILLS[id]!.module)) return 'planned'
    const r = skillReport(s, id, now).status
    return known.has(id) && r !== 'secure' && r !== 'due' ? 'shown' : r
  }
}

export const MapPage = ({ view }: { view: string }) => (
  <div className="page wide">
    <h1>Curriculum</h1>
    <div className="tabs"><a href="#/map" aria-current={view !== 'books' ? 'page' : undefined}>By module</a><a href="#/map/books" aria-current={view === 'books' ? 'page' : undefined}>By book</a></div>
    {view === 'books' ? <Books /> : <Modules />}
  </div>
)

const Modules = () => {
  const status = useStatus()
  const s = useStore()
  return (
    <>
      <p className="lead">Each rod is a module. Each segment is one micro-skill. Select a module to see its skills, what they need and where they come from.</p>
      <ul className="legend">{(['new', 'learning', 'shown', 'secure', 'due', 'planned'] as Status[]).map((k) => <li key={k}><i className={`seg ${k}`} />{LABEL[k]}</li>)}</ul>
      {STAGES.map((name, i) => (
        <section key={name} className="stage">
          <h2>Stage {['I', 'II', 'III', 'IV', 'V'][i]}. {name}</h2>
          {MODULES.filter((m) => m.stage === i + 1).map((m) => (
            <details key={m.n} className="module">
              <summary>
                <span className="module-n">{m.n}</span>
                <span className="module-title">{m.title}</span>
                <span className="module-rod" aria-hidden="true">{m.skills.map((k) => <i key={k.id} className={`seg ${status(k.id)}`} />)}</span>
                <span className="sr">{m.skills.filter((k) => ['secure', 'due'].includes(status(k.id))).length} of {m.skills.length} secure</span>
              </summary>
              <ModuleBody m={m} status={status} mastered={PILOT.includes(m.n) && moduleCriteria(s, m.n, Date.now()).every((c) => c.met)} />
            </details>
          ))}
        </section>
      ))}
    </>
  )
}

const ModuleBody = ({ m, status, mastered }: { m: Module; status: (id: string) => Status; mastered: boolean }) => {
  const s = useStore()
  const built = PILOT.includes(m.n)
  return (
    <div className="module-body">
      <p>{m.aim} {mastered && <b>You have mastered this module.</b>}</p>
      <ul className="skills">
        {m.skills.map((k) => (
          <li key={k.id}>
            <i className={`seg ${status(k.id)}`} aria-hidden="true" />
            <div>
              {built ? <a href={`#/practice/${k.id}`}>{k.name}</a> : <span>{k.name}</span>} <span className="meta">{LABEL[status(k.id)]}</span>
              <p className="meta">{k.needs.length > 0 && <>Needs: {k.needs.map((n) => SKILLS[n]!.name.toLowerCase()).join('; ')}. </>}Sources: {k.refs.map((r) => { const d = describeRef(r); return `${{ F: 'FAN-Math', A: 'AoPS', G: 'Gelfand', O: 'OpenStax' }[r[0] as 'F']} ${d.section}` }).join(', ')}.</p>
            </div>
          </li>
        ))}
      </ul>
      <p><b>Modeling theme:</b> {m.modelling}.{!built && ' This module opens after the pilot is evaluated.'}</p>
      {built && <div className="actions">{LESSONS.filter((l) => l.module === m.n).map((l) => <a key={l.id} className="button" href={`#/lesson/${l.id}`}>Lesson: {l.title}{s.lessons[l.id]?.done ? ' (done)' : s.lessons[l.id]?.block ? ` (part ${s.lessons[l.id]!.block + 1} of ${l.blocks.length})` : ''}</a>)}<a className="button" href={`#/assessment/${m.n}`}>Module assessment</a></div>}
    </div>
  )
}

const Books = () => {
  const status = useStatus()
  return (
    <>
      <p className="lead">The books are not separate courses. This view shows which micro-skills use each section, and what you have covered.</p>
      {(Object.entries(BOOKS) as [keyof typeof BOOKS, (typeof BOOKS)['F']][]).map(([key, b]) => {
        const rows = Object.entries(b.sections).map(([n, title]) => ({ n, title, skills: MODULES.flatMap((m) => m.skills).filter((k) => k.refs.includes(key + n)) }))
        const covered = rows.filter((r) => r.skills.length && r.skills.every((k) => ['secure', 'due'].includes(status(k.id)))).length
        return (
          <details key={key} className="module book">
            <summary><span className="module-title">{b.title}</span><span className="meta">{b.authors}. {covered} of {rows.length} sections covered</span></summary>
            <div className="module-body">
              <p className="meta">{b.edition}. <a href={b.source} target="_blank" rel="noreferrer">Source of this list</a>. {b.note}</p>
              <div className="scroll" tabIndex={0} role="group" aria-label={`Sections of ${b.title}`}><table className="grid wide"><thead><tr><th scope="col">Section</th><th scope="col">Micro-skills</th></tr></thead>
                <tbody>{rows.map((r) => <tr key={r.n}><th scope="row">{r.n} {r.title}</th><td>{r.skills.length ? r.skills.map((k) => <span key={k.id} className="tag"><i className={`seg ${status(k.id)}`} aria-hidden="true" />{k.module}. {k.name}</span>) : <span className="meta">Not used directly</span>}</td></tr>)}</tbody></table></div>
            </div>
          </details>
        )
      })}
    </>
  )
}
