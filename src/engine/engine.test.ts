import katex from 'katex'
import { describe, expect, it } from 'vitest'
import { INTUITION_SKILLS, PILOT_SKILLS } from '../content/curriculum'
import { LESSONS } from '../content/lessons'
import { exercise, fresh, hasTemplate, template } from '../content/registry'
import { LESSON_PARTS } from '../content/types'
import { competencyReport, DAY, demonstrated, moduleCriteria, review, skillReport } from './mastery'
import { buildAssessment, buildSession, DIAGNOSTIC, diagnosticMost, dueSkills, LOOKS, looks, missesLooks, nextDiagnostic, nextLesson, openSkills, pickFamily, touched, underway } from './plan'
import { type Attempt, initialState, type Mode, readState, type State } from './state'

const T0 = Date.UTC(2027, 0, 1)
const attempt = (id: string, good: boolean, more: Partial<Attempt> = {}): Attempt => {
  const e = exercise(id)
  return {
    exercise: id, skill: e.skill, level: e.level, competencies: e.competencies, mode: 'practice', at: T0, ms: 60_000, hints: 0, solutionShown: false,
    parts: e.parts.map((p) => ({ kind: p.kind, first: good, solved: true, errors: good ? [] : [{ error: 'relationships', given: 'x', say: 's' }] })), ...more,
  }
}
const withAttempts = (...attempts: Attempt[]): State => ({ ...initialState(), attempts })
const run = (ids: string[], good: (i: number) => boolean, more: Partial<Attempt> = {}) => ids.map((id, i) => attempt(id, good(i), { at: T0 + i * 1000, ...more }))

describe('lessons', () => {
  it('have all 13 parts, in order, with content', () => {
    for (const l of LESSONS) {
      expect(l.blocks.map((b) => b.part), l.id).toEqual(Object.keys(LESSON_PARTS))
      for (const b of l.blocks) {
        expect(b.body || b.ask || b.exercises || b.visual, `${l.id} ${b.part}`).toBeTruthy()
        b.exercises?.forEach((t) => expect(hasTemplate(t), `${l.id}: ${t}`).toBe(true))
      }
    }
  })
  it('contain valid mathematics markup', () => {
    for (const [, tex] of JSON.stringify(LESSONS).matchAll(/`([^`]+)`/g)) expect(() => katex.renderToString(JSON.parse(`"${tex}"`), { throwOnError: true, strict: false }), tex).not.toThrow()
  })
  it('cover every pilot skill once', () => {
    expect(LESSONS.flatMap((l) => l.skills).sort()).toEqual(PILOT_SKILLS.map((s) => s.id).sort())
  })
})

describe('mastery', () => {
  const mixed = ['tot.model#1', 'tot.bars#1', 'tot.symbols#1', 'tot.combined#1']
  it('needs enough new and varied exercises', () => {
    expect(skillReport(withAttempts(...run(mixed.slice(0, 3), () => true)), 'tot', T0).status).toBe('learning')
    expect(skillReport(withAttempts(...run(mixed, () => true)), 'tot', T0 + 5000).status).toBe('secure')
    expect(skillReport(withAttempts(...run(['tot.model#1', 'tot.model#2', 'tot.model#3', 'tot.model#4'], () => true)), 'tot', T0).status).toBe('learning')
  })
  it('does not count repeated exercises, hints or errors as mastery', () => {
    expect(skillReport(withAttempts(...run([...mixed.slice(0, 3), mixed[0]!], () => true)), 'tot', T0).items).toBe(3)
    expect(skillReport(withAttempts(...run(mixed, () => true, { hints: 1 })), 'tot', T0).accurate).toBe(false)
    expect(skillReport(withAttempts(...run(mixed, (i) => i > 0)), 'tot', T0).accurate).toBe(false)
  })
  it('does not call a module mastered because of volume', () => {
    const s = withAttempts(...run(Array.from({ length: 60 }, (_, i) => `tot.model#${i + 1}`), () => true))
    expect(moduleCriteria(s, 2, T0).filter((c) => c.met)).toHaveLength(0)
  })
  it('separates formulation from calculation', () => {
    const ids = [1, 2, 3, 4].map((n) => `tot.model#${n}`)
    const attempts = run(ids, () => true).map((a) => ({ ...a, parts: [{ ...a.parts[0]!, first: false }, a.parts[1]!] }))
    const report = Object.fromEntries(competencyReport(withAttempts(...attempts)).map((c) => [c.id, c.rate]))
    expect(report.formulation).toBe(0)
    expect(report.symbolic).toBeNull()
  })
})

describe('spaced review', () => {
  const at = (day: number) => ({ at: T0 + day * DAY })
  it('grows from 1 to 3 to 7 days, and returns after an error', () => {
    const a = attempt('tot.model#1', true, at(0)), b = attempt('tot.model#2', true, at(1)), c = attempt('tot.model#3', true, at(4)), d = attempt('tot.model#4', false, at(11))
    const due = (...xs: Attempt[]) => (review(withAttempts(...xs), 'tot')!.due - T0) / DAY
    expect([due(a), due(a, b), due(a, b, c), due(a, b, c, d)]).toEqual([1, 4, 11, 12])
    expect(review(withAttempts(a, b), 'tot')!.retained).toBe(false)
    expect(review(withAttempts(a, b, c), 'tot')!.retained).toBe(true)
  })
  it('does not advance when the practice is early', () => {
    const s = withAttempts(attempt('tot.model#1', true, at(0)), attempt('tot.model#2', true, at(0.1)))
    expect((review(s, 'tot')!.due - T0) / DAY).toBe(1)
  })
})

describe('diagnostic', () => {
  const answerAll = (good: (id: string) => boolean) => {
    const s = initialState()
    for (let id = nextDiagnostic(s); id; id = nextDiagnostic(s)) s.attempts = [...s.attempts, attempt(id, good(id), { mode: 'diagnostic', at: T0 })]
    return s
  }
  it('asks 23 questions when the learner succeeds, and fewer when the learner does not', () => {
    expect(answerAll(() => true).attempts).toHaveLength(23)
    expect(answerAll(() => false).attempts).toHaveLength(15)
  })
  it('starts at the first gap and skips demonstrated lessons', () => {
    expect(nextLesson(answerAll(() => false))!.id).toBe('parts')
    expect(nextLesson(answerAll((id) => ['cmp', 'chg', 'sd', 'rel'].includes(id.split('.')[0]!)))!.id).toBe('groups')
    expect(nextLesson(answerAll(() => true))).toBeNull()
  })
  it('lets later failures cancel a diagnostic result', () => {
    const s = answerAll(() => true)
    s.attempts = [...s.attempts, ...run(['mod.linear#90', 'mod.linear#91'], () => false, { at: T0 + DAY })]
    expect(demonstrated(s).has('mod')).toBe(false)
  })
  it('never announces fewer questions than it asks', () => {
    for (const good of [() => true, () => false, (id: string) => id.length % 2 === 0]) {
      const s = initialState()
      let most = Infinity
      for (let id = nextDiagnostic(s); id; id = nextDiagnostic(s)) {
        expect(s.attempts.length + diagnosticMost(s)).toBeLessThanOrEqual(most)
        most = s.attempts.length + diagnosticMost(s)
        s.attempts = [...s.attempts, attempt(id, good(id), { mode: 'diagnostic', at: T0 })]
      }
      expect(most).toBe(s.attempts.length)
    }
  })
  it('looks at every intuition skill once, also after an older result', () => {
    expect(LOOKS.flat().map((t) => t.split('.')[0]).sort()).toEqual(INTUITION_SKILLS.map((k) => k.id).sort())
    const s = answerAll(() => false)
    expect(missesLooks({ ...s, diagnostic: 'done' })).toBe(false)
    const old = { ...s, diagnostic: 'done' as const, attempts: s.attempts.filter((a) => PILOT_SKILLS.some((k) => k.id === a.skill)) }
    expect(missesLooks(old)).toBe(true)
    expect(diagnosticMost(old)).toBe(7)
  })
  it('has machine-checked questions only', () => {
    for (const id of [...DIAGNOSTIC, ...LOOKS].flat()) expect(exercise(`${id}#1`).parts.some((p) => p.kind === 'explain'), id).toBe(false)
  })
})

describe('sessions', () => {
  const done = (ids: string[]): State => ({ ...initialState(), lessons: Object.fromEntries(ids.map((id) => [id, { block: 12, done: true, notes: {} }])) })
  it('starts a new learner with a lesson and no review', () => {
    const p = buildSession(initialState(), T0)
    expect(p.warmup.length).toBeGreaterThan(1)
    expect(p).toMatchObject({ retrieval: [], practice: [], mixed: [], lesson: 'parts' })
  })
  it('reviews due skills, practices weak skills and never repeats an exercise', () => {
    const s = { ...done(['parts', 'sumdiff', 'information', 'groups']), attempts: [attempt('cmp.language#1', true), attempt('sd.solve#1', true), attempt('tot.model#1', false)] }
    const p = buildSession(s, T0 + 2 * DAY)
    expect(dueSkills(s, T0 + 2 * DAY).sort()).toEqual(['cmp', 'sd'])
    expect(p.retrieval.map((i) => exercise(i.exercise).skill).sort()).toEqual(['cmp', 'sd'])
    const all = [...p.retrieval, ...p.practice, ...p.mixed].map((i) => i.exercise)
    expect(new Set(all).size).toBe(all.length)
    expect(all.some((id) => s.attempts.some((a) => a.exercise === id))).toBe(false)
    expect(p.practice.length).toBeGreaterThan(2)
    expect(p.mixed.length).toBeGreaterThan(0)
    expect(p.mixed.every((i) => (i.mode as Mode) === 'mixed')).toBe(true)
  })
  it('warms up with the intuition skills that the learner used least', () => {
    const s = withAttempts(attempt('est.dots#1', true), attempt('mag.line#1', true))
    expect(looks(s).slice(-2).sort()).toEqual(['est', 'mag'])
    const skills = buildSession(s, T0 + DAY).warmup.map((i) => exercise(i.exercise).skill)
    expect(new Set(skills).size).toBe(skills.length)
    expect(skills).not.toContain('est')
  })
  it('reads a session from before the warm-up', () => {
    const { warmup: _, ...old } = buildSession(initialState(), T0)
    expect(readState(JSON.parse(JSON.stringify({ ...initialState(), session: old })), hasTemplate).session).toMatchObject({ warmup: [], lesson: 'parts' })
  })
  it('only practices skills that the learner has met', () => expect(openSkills(done(['parts']))).toEqual(['pw', 'cmp']))
  it('climbs after success and steps down after two failures', () => {
    expect(pickFamily(initialState(), 'tot').id).toBe('tot.combined')
    const passed = run(['tot.combined#1', 'tot.bars#1'], () => true)
    expect(pickFamily(withAttempts(...passed), 'tot').id).toBe('tot.model')
    const failed = run(['tot.bars#2', 'tot.bars#3'], () => false, { at: T0 + 10_000 })
    expect(pickFamily(withAttempts(...passed.slice(0, 1), ...failed), 'tot').id).toBe('tot.combined')
    // After a success one step below, the learner tries the difficult family again.
    expect(pickFamily(withAttempts(...failed, attempt('tot.combined#2', true, { at: T0 + 20_000 })), 'tot').id).toBe('tot.bars')
  })
  it('targets the weak competency', () => expect(pickFamily(withAttempts(attempt('tot.combined#1', true)), 'tot', 'formulation').id).toBe('tot.model'))
  it('builds an assessment with every skill of the module and new exercises', () => {
    for (const m of [1, 2, 3, 4]) {
      const ids = buildAssessment(initialState(), m)
      const skills = new Set(ids.map((id) => template(id.split('#')[0]!).skill))
      for (const k of PILOT_SKILLS.filter((x) => x.module === m)) expect(skills.has(k.id), k.id).toBe(true)
      expect(new Set(ids).size).toBe(ids.length)
    }
  })
})

describe('stored data', () => {
  const knows = (id: string) => hasTemplate(id.split('#')[0]!)
  it('survives export and import', () => {
    const s = withAttempts(attempt('tot.model#1', true))
    expect(readState(JSON.parse(JSON.stringify(s)), knows)).toEqual(s)
  })
  it('rejects foreign files and removes unknown exercises and bad settings', () => {
    expect(() => readState({ hello: 1 }, knows)).toThrow(/progress file/)
    const s = { ...withAttempts({ ...attempt('tot.model#1', true), exercise: 'old.thing#1' }), settings: { accuracy: 9, intervals: [5, 1] } }
    const r = readState(s, knows)
    expect(r.attempts).toHaveLength(0)
    expect(r.settings.accuracy).toBe(0.85)
    expect(r.settings.intervals).toEqual([1, 3, 7, 14, 30])
  })
  it('repairs or removes damaged entries and keeps the rest', () => {
    const good = attempt('tot.model#1', true)
    const raw = {
      ...withAttempts(good, { ...attempt('tot.model#2', false), skill: 'nonsense' }, { ...attempt('tot.model#3', false), parts: [{ errors: [{ error: 'nonsense' }] }] } as unknown as Attempt),
      session: { ...buildSession(initialState(), T0), practice: [null] }, lessons: { parts: { block: 99, done: false, notes: {} }, old: { block: 1 } },
      open: { 'tot.model#4': { answers: [] }, 'old.thing#1': {} },
    }
    const r = readState(JSON.parse(JSON.stringify(raw)), knows)
    expect(r.attempts.map((a) => a.skill)).toEqual(['tot', 'tot'])
    expect(r).toMatchObject({ session: null, open: {}, lessons: { parts: { block: 12 } } })
    expect(Object.keys(r.lessons)).toEqual(['parts'])
    expect(readState({ ...raw, session: { ...buildSession(initialState(), T0), lesson: 'nonsense' } }, knows).session).toBeNull()
  })
})

describe('families with one instance', () => {
  it('return after three days when the learner needed help', () => {
    const s = withAttempts(...run(['gap.posts#1', 'gap.remainder#1'], () => true), attempt('gap.identity#0', false, { at: T0 + 5000 }))
    expect(pickFamily(s, 'gap', null, new Set(), T0 + DAY).id).not.toBe('gap.identity')
    expect(pickFamily(s, 'gap', null, new Set(), T0 + 4 * DAY).id).toBe('gap.identity')
    const explained = (st: State) => moduleCriteria(st, 2, T0)[1]!.met
    const fail = { ...attempt('gap.identity#0', false), parts: attempt('gap.identity#0', false).parts.map((p) => ({ ...p, solved: false })) }
    expect(explained(withAttempts(fail, attempt('gap.identity#0', true, { at: T0 + DAY })))).toBe(false)
    expect(explained(withAttempts(fail, attempt('gap.identity#0', true, { at: T0 + 4 * DAY })))).toBe(true)
  })
  it('do not block a skill after many reviews', () => {
    const ids = Array.from({ length: 12 }, (_, i) => `${i % 2 ? 'ctr.claim' : 'ctr.single'}#${i + 1}`)
    expect(skillReport(withAttempts(...run(ids, () => true)), 'ctr', T0).accurate).toBe(true)
  })
  it('are never the only evidence for a skill', () => {
    for (const k of PILOT_SKILLS) {
      let s = initialState()
      for (let i = 0; i < 20; i++) {
        const t = pickFamily(s, k.id, null, new Set(), T0 + i * DAY)
        s = { ...s, attempts: [...s.attempts, attempt(fresh(t.id, new Set(s.attempts.map((a) => a.exercise))), true, { at: T0 + i * DAY })] }
      }
      expect(skillReport(s, k.id, T0 + 20 * DAY).accurate, k.id).toBe(true)
    }
  })
})

describe('unfinished assessments', () => {
  it('keeps corrections back until the last answer', () => {
    const s = initialState()
    const ids = buildAssessment(s, 1)
    const attempt = (id: string): Attempt => ({ exercise: id, skill: id.split('.')[0]!, level: 1, competencies: [], mode: 'assessment', at: 1, ms: 1, hints: 0, solutionShown: false, parts: [] })
    const half: State = { ...s, assessments: { 1: ids }, attempts: [attempt(ids[0]!)] }
    expect(underway(half).has(ids[0]!)).toBe(true)
    expect(underway({ ...half, attempts: ids.map(attempt) }).size).toBe(0)
  })
  it('reserves its problems and does not count work from another place', () => {
    const s = initialState()
    const ids = buildAssessment(s, 2)
    const elsewhere = ids.map((id): Attempt => ({ exercise: id, skill: id.split('.')[0]!, level: 1, competencies: [], mode: 'challenge', at: 1, ms: 1, hints: 0, solutionShown: false, parts: [] }))
    const open: State = { ...s, assessments: { 2: ids } }
    expect(ids.every((id) => touched(open).has(id))).toBe(true)
    expect(underway({ ...open, attempts: elsewhere }).size).toBe(ids.length)
  })
})
