import type { Competency, ErrorKind, Level, Part } from '../content/types'

export type Mode = 'diagnostic' | 'lesson' | 'practice' | 'review' | 'mixed' | 'assessment' | 'challenge'

export interface PartResult {
  kind: Part['kind']
  /** Correct at the first readable answer. */
  first: boolean
  solved: boolean
  errors: { error: ErrorKind; given: string; say: string }[]
}
/** The attempt log is the only evidence. Mastery, reviews and statistics are all calculated from it. */
export interface Attempt {
  exercise: string
  skill: string
  level: Level
  competencies: Competency[]
  mode: Mode
  at: number
  ms: number
  hints: number
  solutionShown: boolean
  parts: PartResult[]
}

export interface Settings {
  accuracy: number
  minItems: number
  retentionDays: number
  intervals: number[]
  minutes: number
}
export interface SessionItem {
  exercise: string
  mode: Mode
}
export interface Session {
  startedAt: number
  retrieval: SessionItem[]
  lesson: string | null
  practice: SessionItem[]
  mixed: SessionItem[]
  done: string[]
  reflected: boolean
}
export interface State {
  version: 1
  attempts: Attempt[]
  lessons: Record<string, { block: number; done: boolean; notes: Record<string, string> }>
  reflections: { at: number; text: string }[]
  diagnostic: 'none' | 'open' | 'done'
  assessments: Record<number, string[]>
  session: Session | null
  settings: Settings
}

export const DEFAULT_SETTINGS: Settings = { accuracy: 0.85, minItems: 4, retentionDays: 3, intervals: [1, 3, 7, 14, 30], minutes: 60 }
export const initialState = (): State => ({
  version: 1, attempts: [], lessons: {}, reflections: [], diagnostic: 'none', assessments: {}, session: null, settings: { ...DEFAULT_SETTINGS },
})

export const unaided = (a: Attempt) => a.hints === 0 && !a.solutionShown && a.parts.length > 0 && a.parts.every((p) => p.first)
export const solved = (a: Attempt) => a.parts.length > 0 && a.parts.every((p) => p.solved)
export const seen = (s: State) => new Set(s.attempts.map((a) => a.exercise))

const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)

/** Checks stored or imported data. It throws when the data is not a progress file of this application. */
export const readState = (raw: unknown, knows: (exercise: string) => boolean): State => {
  if (!isObject(raw) || raw.version !== 1 || !Array.isArray(raw.attempts) || !isObject(raw.lessons) || !isObject(raw.settings))
    throw new Error('This file is not a progress file from the Mathematical Thinking Lab.')
  const base = initialState()
  const st = raw.settings as Partial<Settings>
  const within = (v: unknown, lo: number, hi: number, fallback: number) => (typeof v === 'number' && v >= lo && v <= hi ? v : fallback)
  const intervals = Array.isArray(st.intervals) && st.intervals.length === 5 && st.intervals.every((n, i, xs) => Number.isInteger(n) && n > (xs[i - 1] ?? 0)) ? st.intervals : base.settings.intervals
  const attempts = raw.attempts.filter((a): a is Attempt =>
    isObject(a) && typeof a.exercise === 'string' && typeof a.at === 'number' && typeof a.skill === 'string' && Array.isArray(a.competencies) &&
    Array.isArray(a.parts) && a.parts.every((p) => isObject(p) && Array.isArray(p.errors)) && knows(a.exercise))
  const session = isObject(raw.session) ? (raw.session as unknown as Session) : null
  const items = session && [session.retrieval, session.practice, session.mixed]
  return {
    version: 1,
    attempts: attempts.sort((a, b) => a.at - b.at),
    lessons: raw.lessons as State['lessons'],
    reflections: Array.isArray(raw.reflections) ? raw.reflections.filter((r) => isObject(r) && typeof r.text === 'string' && typeof r.at === 'number') as State['reflections'] : [],
    diagnostic: raw.diagnostic === 'open' || raw.diagnostic === 'done' ? raw.diagnostic : 'none',
    assessments: isObject(raw.assessments) ? Object.fromEntries(Object.entries(raw.assessments).filter(([, v]) => Array.isArray(v) && v.every((id) => typeof id === 'string' && knows(id)))) as State['assessments'] : {},
    session: session && Array.isArray(session.done) && items!.every((x) => Array.isArray(x) && x.every((i) => knows(i.exercise))) ? session : null,
    settings: {
      accuracy: within(st.accuracy, 0.5, 1, base.settings.accuracy),
      minItems: within(st.minItems, 3, 12, base.settings.minItems),
      retentionDays: within(st.retentionDays, 1, 30, base.settings.retentionDays),
      minutes: within(st.minutes, 15, 120, base.settings.minutes),
      intervals,
    },
  }
}
