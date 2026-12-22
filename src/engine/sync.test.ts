import { describe, expect, it } from 'vitest'
import { type Attempt, initialState, type State } from './state'
import { merge } from './sync'

const attempt = (exercise: string, at: number): Attempt => ({ exercise, at, skill: 'tot', level: 2, competencies: [], mode: 'practice', ms: 1, hints: 0, solutionShown: false, parts: [] })
const state = (x: Partial<State>): State => ({ ...initialState(), ...x })

describe('merge', () => {
  it('keeps the work of both devices, once and in order', () => {
    const shared = attempt('tot.model#1', 1)
    const m = merge(state({ attempts: [shared, attempt('tot.model#3', 3)] }), state({ attempts: [shared, attempt('tot.model#2', 2)] }))
    expect(m.attempts.map((a) => a.at)).toEqual([1, 2, 3])
  })
  it('gives the same evidence in both directions', () => {
    const a = state({ attempts: [attempt('tot.model#1', 1)], diagnostic: 'done', lessons: { parts: { block: 5, done: false, notes: { x: 'a' } } } })
    const b = state({ attempts: [attempt('tot.model#2', 2)], diagnostic: 'open', lessons: { parts: { block: 2, done: true, notes: { y: 'b' } } } })
    for (const m of [merge(a, b), merge(b, a)]) {
      expect(m.attempts).toHaveLength(2)
      expect(m.diagnostic).toBe('done')
      expect(m.lessons.parts).toEqual({ block: 5, done: true, notes: { x: 'a', y: 'b' } })
    }
  })
  it('does not bring back work that the learner deleted on another device', () => {
    const old = state({ attempts: [attempt('tot.model#1', 1)] }), fresh = state({ epoch: 1 })
    expect(merge(old, fresh)).toBe(fresh)
    expect(merge(fresh, old)).toBe(fresh)
  })
  it('removes open work that one device finished', () => {
    const w = { answers: [], closed: [], hints: 0, misses: 0, parts: [], ms: 0 }
    const m = merge(state({ open: { 'tot.model#1': w, 'tot.model#2': w } }), state({ attempts: [attempt('tot.model#1', 1)] }))
    expect(Object.keys(m.open)).toEqual(['tot.model#2'])
  })
})
