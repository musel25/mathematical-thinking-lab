import { Component, type ReactNode, useEffect, useRef, useState } from 'react'
import { SKILLS } from '../content/curriculum'
import { lesson } from '../content/lessons'
import { AccountPage, WelcomePage } from './pages/Account'
import { AssessmentPage, DiagnosticPage, PracticePage } from './pages/Exams'
import { ChallengesPage, ErrorsPage } from './pages/Collections'
import { IntuitionPage } from './pages/Intuition'
import { LabPage } from './pages/Lab'
import { LessonPage } from './pages/Lesson'
import { MapPage } from './pages/Map'
import { ProgressPage, SettingsPage } from './pages/Progress'
import { TodayPage } from './pages/Today'
import { useAccount, useProblem, useRoute } from './store'

const NAV = [['', 'Today'], ['intuition', 'Intuition'], ['map', 'Curriculum'], ['lab', 'Laboratory'], ['challenges', 'Challenges'], ['errors', 'Error notebook'], ['progress', 'Progress'], ['settings', 'Settings']] as const

const SYNC = { saved: 'Progress saved', saving: 'Saving…', offline: 'No connection', 'signed-out': 'Sign in again' } as const

export const App = () => {
  const [page = '', arg = ''] = useRoute()
  const problem = useProblem()
  const account = useAccount()
  const [open, setOpen] = useState(false)
  const main = useRef<HTMLElement>(null)
  const key = `${page}/${arg}`
  const first = useRef(true)
  useEffect(() => {
    setOpen(false)
    if (first.current) { first.current = false; return }
    window.scrollTo(0, 0)
    main.current?.focus({ preventScroll: true })
  }, [key])
  useEffect(() => {
    const h = main.current?.querySelector('h1')?.textContent
    document.title = h ? `${h} · Mathematical Thinking Lab` : 'Mathematical Thinking Lab'
  }, [key])

  const known: Record<string, () => ReactNode> = {
    '': () => <TodayPage />, intuition: () => <IntuitionPage view={arg} />, map: () => <MapPage view={arg} />, lab: () => <LabPage tool={arg} />, challenges: () => <ChallengesPage id={arg} />, errors: () => <ErrorsPage />,
    progress: () => <ProgressPage />, settings: () => <SettingsPage />, account: () => <AccountPage key={account?.username} />, welcome: () => <WelcomePage key={arg} token={arg} />, diagnostic: () => <DiagnosticPage />,
    lesson: () => (lesson(arg) ? <LessonPage key={arg} id={arg} /> : <Missing />),
    practice: () => (SKILLS[arg] && SKILLS[arg].module <= 4 ? <PracticePage key={arg} skill={arg} /> : <Missing />),
    assessment: () => (/^[1-4]$/.test(arg) ? <AssessmentPage key={arg} module={Number(arg)} /> : <Missing />),
  }
  return (
    <div className="shell">
      <a className="skip" href="#main" onClick={(e) => { e.preventDefault(); main.current?.focus() }}>Go to the content</a>
      <nav aria-label="Main" className={open ? 'open' : ''}>
        <a href="#/" className="brand"><img src="/icon.svg" alt="" width="32" height="32" /><span>Mathematical Thinking Lab</span></a>
        <button className="menu" aria-expanded={open} aria-controls="nav-list" onClick={() => setOpen(!open)}>{open ? 'Close' : 'Menu'}</button>
        <ul id="nav-list">{NAV.map(([p, label]) => <li key={p}><a href={`#/${p}`} aria-current={page === p ? 'page' : undefined}>{label}</a></li>)}
          <li className="nav-account"><a href="#/account" aria-current={page === 'account' ? 'page' : undefined}>{account ? <><span>{account.username}</span><small>{SYNC[account.sync]}</small></> : 'Sign in'}</a></li>
        </ul>
      </nav>
      <main id="main" ref={main} tabIndex={-1}>
        {problem && <p className="banner" role="alert">{problem}</p>}
        <Guard key={key}>{(known[page] ?? (() => <Missing />))()}</Guard>
      </main>
    </div>
  )
}

/** A defect in one page must not hide the navigation or the export of progress. */
class Guard extends Component<{ children: ReactNode }> {
  override state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  override render() {
    return this.state.failed
      ? <><h1>This page has a problem</h1><p>Your progress is still in this browser. Save a progress file, then open another page.</p><p><a className="button primary" href="#/settings">Open Settings</a></p></>
      : this.props.children
  }
}

const Missing = () => <><h1>This page does not exist</h1><p>The address is incomplete, or this content is not built yet.</p><p><a className="button primary" href="#/map">Open the curriculum</a></p></>
