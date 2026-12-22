import { INTUITION_SKILLS, PILOT_SKILLS, SKILLS } from '../content/curriculum'
import { LESSONS } from '../content/lessons'
import { exercise, fresh, isFixed, TEMPLATES } from '../content/registry'
import type { Competency, Lesson, Template } from '../content/types'
import { DAY, demonstrated, evidence, RETRY, review, skillReport, weakest } from './mastery'
import { type Attempt, seen, type Session, type SessionItem, type State, unaided } from './state'

/** Exercises that the learner finished, or that wait in an unfinished assessment. Started work is not here, because the learner continues it. */
export const taken = (s: State) => new Set([...seen(s), ...underway(s)])
/** An assessment must also not contain a problem that already has hints. */
export const touched = (s: State) => new Set([...taken(s), ...Object.keys(s.open)])

/** Exercises that the learner submitted in an assessment. Work on the same problem in another place does not count. */
export const answered = (s: State) => new Set(s.attempts.filter((a) => a.mode === 'assessment').map((a) => a.exercise))

/** Exercises of a diagnostic or an assessment that is not finished. */
export const underway = (s: State): Set<string> => {
  const done = answered(s)
  const tests = [...Object.values(s.assessments), ...Object.values(s.lessons).map((l) => l.notes['assess:exercises']?.split(' ') ?? [])]
  return new Set([...tests.filter((ids) => ids.some((id) => !done.has(id))).flat(), ...(s.diagnostic === 'open' ? s.attempts.filter((a) => a.mode === 'diagnostic').map((a) => a.exercise) : [])])
}

/* ---------- Diagnostic ---------- */

export const DIAGNOSTIC: string[][] = [
  ['cmp.language', 'chg.start', 'sd.solve', 'rel.noise'],
  ['tot.model', 'avm.pair', 'mix.plus', 'gap.posts'],
  ['dis.expand', 'bal.both', 'inv.number', 'ctr.claim'],
  ['trn.phrases', 'mod.linear', 'lik.minus', 'gen.share'],
]
/** One look at each intuition skill. They stand between the modules, so that the diagnostic does not feel like one long list of equations. */
export const LOOKS: string[][] = [['shp.cover', 'mag.double'], ['cha.fill', 'est.product'], ['pat.figures', 'luk.series'], ['sta.match']]

/** Questions that are still open, and the largest number of questions that can remain. */
const plannedDiagnostic = (s: State): { next: string | null; most: number } => {
  const done = s.attempts.filter((a) => a.mode === 'diagnostic')
  const find = (t: string) => done.find((a) => a.exercise.startsWith(`${t}#`))
  const open: string[] = []
  let possible = 0
  DIAGNOSTIC.forEach((group, i) => {
    const [first, second] = [group.slice(0, 2), group.slice(2)]
    // The second pair is only for a learner who solves the first pair.
    const failed = first.some((t) => find(t) && !unaided(find(t)!))
    const ready = first.every((t) => find(t)) && !failed
    open.push(...[...LOOKS[i]!, ...first, ...(ready ? second : [])].filter((t) => !find(t)))
    if (!ready && !failed) possible += second.length
  })
  return { next: open[0] ?? null, most: open.length + possible }
}
export const nextDiagnostic = (s: State): string | null => {
  const { next } = plannedDiagnostic(s)
  return next && fresh(next, touched(s))
}
export const diagnosticMost = (s: State): number => plannedDiagnostic(s).most
/** True for a result from before the intuition questions existed. */
export const missesLooks = (s: State): boolean =>
  s.diagnostic === 'done' && LOOKS.flat().some((t) => !s.attempts.some((a) => a.mode === 'diagnostic' && a.exercise.startsWith(`${t}#`)))

/* ---------- Choice of exercises ---------- */

const own = (skill: string) => TEMPLATES.filter((t) => t.skill === skill && !t.challenge).sort((a, b) => a.level - b.level)
const history = (s: State, id: string): Attempt[] => evidence(s, id.split('.')[0]!).filter((a) => a.exercise.startsWith(`${id}#`))

/**
 * Climbs the levels of a skill. It stays at a family until the learner succeeds without help.
 * After two failures it goes one family down. When all are passed, it rotates.
 */
export const pickFamily = (s: State, skill: string, target: Competency | null = null, avoid: ReadonlySet<string> = new Set(), now = Date.now()): Template => {
  const usable = own(skill).filter((t) => {
    const last = isFixed(t) && s.attempts.findLast((a) => a.exercise === `${t.id}#0`)
    return !last || (!unaided(last) && now - last.at >= RETRY)
  })
  const free = usable.filter((t) => !avoid.has(t.id))
  const pool = free.length ? free : usable
  const passed = (t: Template) => {
    const last = history(s, t.id).at(-1)
    return !!last && unaided(last)
  }
  const open = pool.findIndex((t) => !passed(t))
  if (open >= 0) {
    const targeted = target && pool.find((t) => !passed(t) && t.competencies.includes(target))
    if (targeted) return targeted
    const last = history(s, pool[open]!.id).slice(-2)
    const below = pool[open - 1]
    const stuck = last.length === 2 && !last.some(unaided) && below && (history(s, below.id).at(-1)?.at ?? 0) < last[1]!.at
    return stuck ? below : pool[open]!
  }
  const focus = target ? pool.filter((t) => t.competencies.includes(target)) : []
  return (focus.length ? focus : pool).toSorted((a, b) => (history(s, a.id).at(-1)?.at ?? 0) - (history(s, b.id).at(-1)?.at ?? 0))[0]!
}

/* ---------- Path ---------- */

export const nextLesson = (s: State): Lesson | null => {
  const known = demonstrated(s)
  return LESSONS.find((l) => !s.lessons[l.id]?.done && !l.skills.every((k) => known.has(k))) ?? null
}
/** Skills that the learner has met. The platform does not lock anything, but it practices only these. */
export const openSkills = (s: State): string[] => {
  const lessons = new Set(LESSONS.filter((l) => s.lessons[l.id]?.done).flatMap((l) => l.skills))
  const known = demonstrated(s)
  return PILOT_SKILLS.map((k) => k.id).filter((k) => lessons.has(k) || known.has(k))
}
export const dueSkills = (s: State, now: number): string[] =>
  openSkills(s).map((k) => ({ k, r: review(s, k) })).filter(({ r }) => r && r.due <= now).sort((a, b) => a.r!.due - b.r!.due).map(({ k }) => k)

/** Intuition skills, from the least used to the most used. They are always open. */
export const looks = (s: State): string[] => {
  const used = (k: string) => s.attempts.filter((a) => a.skill === k)
  return INTUITION_SKILLS.map((k) => k.id).sort((a, b) => used(a).length - used(b).length || (used(a).at(-1)?.at ?? 0) - (used(b).at(-1)?.at ?? 0))
}

/** Minutes for one exercise. The learner's own speed corrects the estimate after ten exercises. */
export const minutesFor = (s: State, level: number): number => {
  const base = (l: number) => (l <= 2 ? 2 : l <= 5 ? 3 : 5)
  const recent = s.attempts.slice(-20)
  if (recent.length < 10) return base(level)
  const ratios = recent.map((a) => Math.min(a.ms, 15 * 60_000) / 60_000 / base(a.level)).sort((x, y) => x - y)
  return base(level) * Math.min(2, Math.max(0.5, ratios[Math.floor(ratios.length / 2)]!))
}

export const buildSession = (s: State, now: number): Session => {
  const used = touched(s)
  const planned = new Set<string>()
  const share = s.settings.minutes / 60
  const target = weakest(s)
  const fill = (skills: string[], minutes: number, mode: SessionItem['mode'], focus: Competency | null, rounds = 1): SessionItem[] => {
    const out: SessionItem[] = []
    const families = new Set<string>()
    let left = minutes
    for (let i = 0; i < skills.length * rounds && left > 0; i++) {
      const t = pickFamily(s, skills[i % skills.length]!, focus, families, now)
      const id = fresh(t.id, used)
      if (planned.has(id)) continue
      used.add(id)
      planned.add(id)
      families.add(t.id)
      out.push({ exercise: id, mode })
      left -= minutesFor(s, t.level)
    }
    return out
  }
  const open = openSkills(s)
  const due = dueSkills(s, now)
  const weak = open.filter((k) => !skillReport(s, k, now).accurate && !due.includes(k))
  const recentFirst = [...weak].reverse()
  const rest = open.filter((k) => !due.includes(k) && !recentFirst.slice(0, 3).includes(k))
  return {
    startedAt: now,
    warmup: fill(looks(s), (target === 'intuition' ? 8 : 5) * share, 'mixed', null),
    retrieval: fill(due, 10 * share, 'review', null),
    lesson: nextLesson(s)?.id ?? null,
    practice: fill(recentFirst.slice(0, 3), 15 * share, 'practice', target, 4),
    // Neighbors come from different modules when possible, so that the lesson does not reveal the method.
    mixed: fill(rest.toSorted((a, b) => hashDay(a, now) - hashDay(b, now)), 10 * share, 'mixed', target),
    done: [],
    reflected: false,
  }
}
const hashDay = (k: string, now: number) => [...`${k}${Math.floor(now / DAY)}`].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 9973, 7)

/* ---------- Module assessment ---------- */

/** One demanding new exercise for each skill, one flawed solution and one nonroutine problem, in mixed order. */
export const buildAssessment = (s: State, module: number): string[] => {
  const used = touched(s)
  const skills = PILOT_SKILLS.filter((k) => k.module === module).map((k) => k.id)
  const machine = (t: Template) => !isFixed(t) && !exercise(`${t.id}#1`).parts.some((p) => p.kind === 'explain')
  const main = skills.map((k) => own(k).filter(machine).at(-1)!).map((t) => t.id)
  const flaw = TEMPLATES.find((t) => skills.includes(t.skill) && machine(t) && !main.includes(t.id) && exercise(`${t.id}#1`).parts.some((p) => p.kind === 'find-error' || p.kind === 'counterexample'))
  const open = TEMPLATES.filter((t) => t.challenge && machine(t)).find((t) => SKILLS[t.skill]!.module === module)
  const ids = [...main, ...(flaw ? [flaw.id] : []), ...(open ? [open.id] : [])]
  return ids.map((id) => fresh(id, used)).sort((a, b) => hashDay(a, s.attempts.length * DAY) - hashDay(b, s.attempts.length * DAY))
}

export const challengeFamilies = () => TEMPLATES.filter((t) => t.challenge)
