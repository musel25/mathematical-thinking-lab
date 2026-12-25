import { MODULES, SKILLS } from '../content/curriculum'
import { isFixed, template } from '../content/registry'
import { COMPETENCIES, type Competency, type ErrorKind } from '../content/types'
import { type Attempt, type State, unaided } from './state'

export const DAY = 86_400_000
const familyOf = (a: Attempt) => a.exercise.split('#')[0]!

/** A family with one instance can return after this delay. Otherwise one bad day would block a criterion forever. */
export const RETRY = 3 * DAY
/** Previously unseen exercises only: a repeated exercise is practice, not evidence. */
const firstSights = (attempts: Attempt[]) => {
  const last = new Map<string, number>()
  return attempts.filter((a) => {
    const before = last.get(a.exercise)
    last.set(a.exercise, a.at)
    return before === undefined || (isFixed(template(familyOf(a))) && a.at - before >= RETRY)
  })
}
const cache = new WeakMap<Attempt[], Map<string, Attempt[]>>()
const bySkill = (attempts: Attempt[]) => {
  let map = cache.get(attempts)
  if (!map) {
    map = new Map()
    for (const a of firstSights(attempts)) map.set(a.skill, [...(map.get(a.skill) ?? []), a])
    cache.set(attempts, map)
  }
  return map
}
export const evidence = (s: State, skill: string) => bySkill(s.attempts).get(skill) ?? []

export interface Review {
  stage: number
  due: number
  /** Successful reviews after a delay of at least `retentionDays`. */
  retained: boolean
}
export const review = (s: State, skill: string): Review | null => {
  const { intervals, retentionDays } = s.settings
  let r: Review | null = null
  let last = 0
  for (const a of evidence(s, skill)) {
    const good = unaided(a)
    const prev = r as Review | null
    if (!prev) {
      if (good) r = { stage: 0, due: a.at + intervals[0]! * DAY, retained: false }
    } else if (!good) {
      r = { stage: Math.max(0, prev.stage - 1), due: a.at + intervals[0]! * DAY, retained: false }
    } else {
      const retained = prev.retained || a.at - last >= retentionDays * DAY
      if (a.at >= prev.due) {
        const stage = Math.min(prev.stage + 1, intervals.length - 1)
        r = { stage, due: a.at + intervals[stage]! * DAY, retained }
      } else r = { ...prev, retained }
    }
    last = a.at
  }
  return r
}

export type SkillStatus = 'new' | 'learning' | 'secure' | 'due'
export interface SkillReport {
  status: SkillStatus
  accuracy: number | null
  items: number
  families: number
  accurate: boolean
  review: Review | null
}
export const skillReport = (s: State, skill: string, now: number): SkillReport => {
  const window = evidence(s, skill).slice(-8)
  const accuracy = window.length ? window.filter(unaided).length / window.length : null
  const families = new Set(window.map(familyOf)).size
  const accurate = window.length >= s.settings.minItems && families >= 2 && accuracy! >= s.settings.accuracy
  const r = review(s, skill)
  return { accuracy, items: window.length, families, accurate, review: r, status: !window.length ? 'new' : !accurate ? 'learning' : r && r.due <= now ? 'due' : 'secure' }
}

/** Skills that the diagnostic showed, directly or because every question of the module was right. */
export const demonstrated = (s: State): Set<string> => {
  const out = new Set<string>()
  const d = s.attempts.filter((a) => a.mode === 'diagnostic')
  for (const m of MODULES) {
    const own = d.filter((a) => SKILLS[a.skill]?.module === m.n)
    own.filter(unaided).forEach((a) => out.add(a.skill))
    if (own.length >= 4 && own.every(unaided)) m.skills.forEach((k) => out.add(k.id))
  }
  // Later evidence is stronger than the diagnostic.
  for (const k of out) {
    const recent = evidence(s, k).slice(-2)
    if (recent.length === 2 && !recent.some(unaided)) out.delete(k)
  }
  return out
}

export interface Criterion {
  label: string
  met: boolean
  detail: string
}
export const moduleCriteria = (s: State, n: number, now: number): Criterion[] => {
  const skills = MODULES[n - 1]!.skills.map((k) => k.id)
  const own = firstSights(s.attempts).filter((a) => skills.includes(a.skill))
  const good = own.filter(unaided)
  const reports = skills.map((k) => skillReport(s, k, now))
  const accurate = reports.filter((r) => r.accurate).length
  const retained = reports.filter((r) => r.review?.retained).length
  const pct = Math.round(s.settings.accuracy * 100)
  const hasPart = (a: Attempt, kind: string) => a.parts.some((p) => p.kind === kind && p.solved)
  const count = (xs: unknown[]) => (xs.length ? `${xs.length} so far` : 'None yet')
  const explained = own.filter((a) => hasPart(a, 'explain') && !a.solutionShown)
  const open = good.filter((a) => (a.level >= 6 && ['mixed', 'assessment', 'challenge', 'review'].includes(a.mode)) || template(familyOf(a)).challenge)
  const flaws = good.filter((a) => hasPart(a, 'find-error') || hasPart(a, 'counterexample'))
  const transfer = good.filter((a) => a.competencies.includes('transfer'))
  return [
    { label: `At least ${pct}% on new exercises without hints, in every micro-skill`, met: accurate === skills.length, detail: `${accurate} of ${skills.length} micro-skills` },
    { label: 'You explain why a procedure works', met: explained.length > 0, detail: `${count(explained)} (you assess this yourself)` },
    { label: 'You solve problems when no strategy is suggested', met: open.length > 0, detail: count(open) },
    { label: 'You find errors in reasoning', met: flaws.length > 0, detail: count(flaws) },
    { label: `You still succeed after ${s.settings.retentionDays} days or more`, met: retained === skills.length, detail: `${retained} of ${skills.length} micro-skills` },
    { label: 'You transfer a structure to a different context', met: transfer.length > 0, detail: count(transfer) },
  ]
}

const PART_FOR: Partial<Record<Competency, string[]>> = {
  formulation: ['model', 'system'], visual: ['bars'], translation: ['expression', 'choice', 'model'], generalisation: ['explain', 'counterexample', 'expression'], symbolic: ['expression', 'number'],
}
/** Judges only the parts that show this competency. A good equation with a wrong calculation is good formulation. */
const shows = (a: Attempt, c: Competency): boolean => {
  if (a.hints || a.solutionShown) return false
  const own = a.parts.filter((p) => PART_FOR[c]?.includes(p.kind))
  return (own.length ? own : a.parts).every((p) => p.first)
}
export interface CompetencyReport {
  id: Competency
  rate: number | null
  items: number
  good: number
}
export const MIN_EVIDENCE = 4
export const competencyReport = (s: State): CompetencyReport[] => {
  const all = firstSights(s.attempts)
  return (Object.keys(COMPETENCIES) as Competency[]).map((id) => {
    const own = (id === 'retention' ? all.filter((a) => a.mode === 'review') : id === 'independent' ? all.filter((a) => a.mode !== 'lesson' && a.competencies.includes(id)) : all.filter((a) => a.competencies.includes(id))).slice(-12)
    const good = own.filter((a) => shows(a, id)).length
    return { id, items: own.length, good, rate: own.length >= MIN_EVIDENCE ? good / own.length : null }
  })
}
export const weakest = (s: State): Competency | null => {
  const weak = competencyReport(s).filter((c) => c.id !== 'retention' && c.rate !== null && c.rate < 0.7).sort((a, b) => a.rate! - b.rate!)
  return weak[0]?.id ?? null
}

export const errorPatterns = (s: State, now: number): { error: ErrorKind; count: number; skills: string[] }[] => {
  const map = new Map<ErrorKind, string[]>()
  for (const a of s.attempts) if (now - a.at < 30 * DAY) for (const p of a.parts) for (const e of p.errors) map.set(e.error, [...(map.get(e.error) ?? []), a.skill])
  return [...map].map(([error, xs]) => ({ error, count: xs.length, skills: [...new Set(xs)] })).sort((a, b) => b.count - a.count)
}
