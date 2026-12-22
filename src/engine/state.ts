import { LESSONS } from '../content/lessons'
import { exercise } from '../content/registry'
import { type Competency, ERRORS, type ErrorKind, type Level, type Part } from '../content/types'
import type { Answer } from './grade'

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

/** An exercise that the learner started and did not finish. Its errors and hints still count. */
export interface OpenWork {
  answers: Answer[]
  closed: boolean[]
  hints: number
  /** Number of checks with at least one error. */
  misses: number
  parts: PartResult[]
  ms: number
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
  warmup: SessionItem[]
  retrieval: SessionItem[]
  lesson: string | null
  practice: SessionItem[]
  mixed: SessionItem[]
  done: string[]
  reflected: boolean
}
export interface State {
  version: 1
  /** Grows when the learner deletes or restores progress, so that another device does not bring the old work back. */
  epoch: number
  attempts: Attempt[]
  lessons: Record<string, { block: number; done: boolean; notes: Record<string, string> }>
  reflections: { at: number; text: string }[]
  diagnostic: 'none' | 'open' | 'done'
  assessments: Record<number, string[]>
  session: Session | null
  open: Record<string, OpenWork>
  settings: Settings
}

export const DEFAULT_SETTINGS: Settings = { accuracy: 0.85, minItems: 4, retentionDays: 3, intervals: [1, 3, 7, 14, 30], minutes: 60 }
export const initialState = (): State => ({
  version: 1, epoch: 0, attempts: [], lessons: {}, reflections: [], diagnostic: 'none', assessments: {}, session: null, open: {}, settings: { ...DEFAULT_SETTINGS },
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
  const known = (id: unknown): id is string => typeof id === 'string' && knows(id)
  const goodParts = (parts: unknown): parts is PartResult[] =>
    Array.isArray(parts) && parts.every((p) => isObject(p) && Array.isArray(p.errors) && p.errors.every((e) => isObject(e) && String(e.error) in ERRORS && typeof e.given === 'string' && typeof e.say === 'string'))
  const attempts = raw.attempts
    .filter((a): a is Attempt => isObject(a) && known(a.exercise) && Number.isFinite(a.at) && goodParts(a.parts))
    .map((a): Attempt => {
      // The exercise family is the reliable source for these fields.
      const { skill, level, competencies } = exercise(a.exercise)
      return { ...a, skill, level, competencies, ms: Number.isFinite(a.ms) ? a.ms : 0, hints: Number.isFinite(a.hints) ? a.hints : 0 }
    })
  const lessons = Object.fromEntries(Object.entries(raw.lessons).flatMap(([id, p]) => {
    const l = LESSONS.find((x) => x.id === id)
    if (!l || !isObject(p) || !Number.isInteger(p.block)) return []
    const notes = isObject(p.notes) ? Object.entries(p.notes).filter(([k, v]) => typeof v === 'string' && (!k.endsWith(':exercises') || v.split(' ').every(known))) : []
    return [[id, { block: Math.min(Math.max(p.block as number, 0), l.blocks.length - 1), done: p.done === true, notes: Object.fromEntries(notes) }]]
  })) as State['lessons']
  const open = Object.fromEntries(Object.entries(isObject(raw.open) ? raw.open : {}).filter(([id, w]) => {
    if (!known(id) || !isObject(w) || !goodParts(w.parts)) return false
    const n = exercise(id).parts.length
    return w.parts.length === n && [w.answers, w.closed].every((x) => Array.isArray(x) && x.length === n) && (w.answers as unknown[]).every((x) => isObject(x) && typeof x.text === 'string') && [w.hints, w.misses, w.ms].every(Number.isFinite)
  })) as State['open']
  // Sessions from before the warm-up do not have this list.
  const session = isObject(raw.session) ? ({ warmup: [], ...raw.session } as unknown as Session) : null
  const goodSession = !!session && Number.isFinite(session.startedAt) && Array.isArray(session.done) && (session.lesson === null || LESSONS.some((l) => l.id === session.lesson)) &&
    [session.warmup, session.retrieval, session.practice, session.mixed].every((x) => Array.isArray(x) && x.every((i: unknown) => isObject(i) && known(i.exercise)))
  return {
    version: 1,
    epoch: Number.isInteger(raw.epoch) ? raw.epoch as number : 0,
    attempts: attempts.sort((a, b) => a.at - b.at),
    lessons,
    reflections: Array.isArray(raw.reflections) ? raw.reflections.filter((r) => isObject(r) && typeof r.text === 'string' && typeof r.at === 'number') as State['reflections'] : [],
    diagnostic: raw.diagnostic === 'open' || raw.diagnostic === 'done' ? raw.diagnostic : 'none',
    assessments: isObject(raw.assessments) ? Object.fromEntries(Object.entries(raw.assessments).filter(([, v]) => Array.isArray(v) && v.every((id) => typeof id === 'string' && knows(id)))) as State['assessments'] : {},
    session: goodSession ? session : null,
    open,
    settings: {
      accuracy: within(st.accuracy, 0.5, 1, base.settings.accuracy),
      minItems: within(st.minItems, 3, 12, base.settings.minItems),
      retentionDays: within(st.retentionDays, 1, 30, base.settings.retentionDays),
      minutes: within(st.minutes, 15, 120, base.settings.minutes),
      intervals,
    },
  }
}
