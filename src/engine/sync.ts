import type { State } from './state'

const RANK = { none: 0, open: 1, done: 2 } as const
const last = (s: State) => Math.max(s.attempts.at(-1)?.at ?? 0, s.session?.startedAt ?? 0)

/**
 * Joins the work of two devices. No attempt is lost.
 * The epoch grows when the learner deletes or restores progress. Then the older state must not come back.
 */
export const merge = (a: State, b: State): State => {
  if (a.epoch !== b.epoch) return a.epoch > b.epoch ? a : b
  const [older, newer] = last(a) > last(b) ? [b, a] : [a, b]
  const attempts = [...new Map([...a.attempts, ...b.attempts].map((x) => [`${x.exercise}|${x.at}`, x])).values()].sort((x, y) => x.at - y.at)
  const finished = new Set(attempts.map((x) => x.exercise))
  const lessons = { ...older.lessons }
  for (const [id, l] of Object.entries(newer.lessons)) {
    const o = lessons[id]
    lessons[id] = o ? { block: Math.max(o.block, l.block), done: o.done || l.done, notes: { ...o.notes, ...l.notes } } : l
  }
  return {
    ...newer,
    attempts,
    lessons,
    reflections: [...new Map([...a.reflections, ...b.reflections].map((r) => [r.at, r])).values()].sort((x, y) => x.at - y.at),
    diagnostic: RANK[a.diagnostic] > RANK[b.diagnostic] ? a.diagnostic : b.diagnostic,
    assessments: { ...older.assessments, ...newer.assessments },
    open: Object.fromEntries(Object.entries({ ...older.open, ...newer.open }).filter(([id]) => !finished.has(id))),
  }
}
