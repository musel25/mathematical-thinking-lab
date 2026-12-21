import { describe, expect, it } from 'vitest'
import { coincides, grade, idealAnswer } from '../engine/grade'
import { equivalent, evaluateText, sameModel, parse, parseEquation, solveLinear } from '../math/algebra'
import katex from 'katex'
import { variables } from '../math/parser'
import * as Q from '../math/rational'
import { PILOT_SKILLS } from './curriculum'
import { exercise, face, followUp, fresh, hasTemplate, isFixed, rawParts, TEMPLATES } from './registry'
import type { Exercise, Part } from './types'

const seeds = (fixed: boolean) => (fixed ? [0] : Array.from({ length: 80 }, (_, i) => i + 1))
const texts = (v: unknown): string[] =>
  typeof v === 'string' ? [v] : Array.isArray(v) ? v.flatMap(texts) : v && typeof v === 'object' ? Object.values(v).flatMap(texts) : []

const checkPart = (e: Exercise, p: Part) => {
  const at = `${e.id} / ${p.label}`
  expect(grade(p, idealAnswer(p)), at).toMatchObject({ status: 'correct' })
  if (p.kind === 'number') {
    for (const m of p.mistakes ?? []) {
      const [w, a] = [evaluateText(m.when), evaluateText(p.answer)]
      if (!Q.eq(w, a)) expect(grade(p, { text: m.when }), `${at} mistake ${m.when}`).toMatchObject({ status: 'wrong' })
    }
    if (p.check) expect(Q.eq(evaluateText(p.check.expr, { x: evaluateText(p.answer) }), evaluateText(p.check.equals)), `${at} check`).toBe(true)
  }
  if (p.kind === 'expression') {
    for (const m of p.mistakes ?? []) {
      expect(equivalent(parse(m.when), parse(p.answer)), `${at} mistake ${m.when}`).toBe(false)
      expect([...variables(parse(m.when))].every((v) => variables(parse(p.answer)).has(v)), `${at} letters in ${m.when}`).toBe(true)
    }
  }
  if (p.kind === 'model') {
    const valid = p.options.filter((o) => o.equation)
    expect(valid.length).toBeGreaterThan(0)
    for (const o of p.options) {
      if (!o.equation) expect(o.say, at).toBeTruthy()
      else {
        expect(solveLinear(parseEquation(o.equation), 'x'), at).not.toBeNull()
        for (const m of p.mistakes ?? []) expect(sameModel(parseEquation(m.when), parseEquation(o.equation)), `${at} ${m.when}`).toBe(false)
      }
    }
    // At least one definition of x gives a value that the exercise then asks for.
    const asked = e.parts.filter((q) => q.kind === 'number').map((q) => evaluateText(q.answer))
    if (asked.length) expect(valid.some((o) => asked.some((a) => Q.eq(a, solveLinear(parseEquation(o.equation!), 'x')!))), at).toBe(true)
  }
  if (p.kind === 'choice') expect(p.options.filter((o) => o.correct), at).toHaveLength(1)
}

describe.each(TEMPLATES.map((t) => [t.id, t] as const))('%s', (id, t) => {
  it('is coherent, solvable and complete for every seed', () => {
    for (const s of seeds(isFixed(t))) {
      const e = exercise(`${id}#${s}`)
      expect(e.hints).toHaveLength(5)
      expect(e.solution.length).toBeGreaterThanOrEqual(2)
      e.parts.forEach((p) => checkPart(e, p))
      for (const text of texts(e)) {
        expect(text, e.id).not.toMatch(/undefined|NaN|\[object/)
        for (const [, tex] of text.matchAll(/`([^`]+)`/g)) expect(() => katex.renderToString(tex!, { throwOnError: true, strict: false }), `${e.id}: ${tex}`).not.toThrow()
      }
    }
  }, 20000)
  it('lists mistakes that are normally wrong', () => {
    const all = seeds(isFixed(t))
    const hits = new Map<number, number>()
    for (const s of all) rawParts(id, s).forEach((p, i) => 'mistakes' in p && p.mistakes?.forEach((m, j) => coincides(p, m.when) && hits.set(i * 100 + j, (hits.get(i * 100 + j) ?? 0) + 1)))
    for (const [k, n] of hits) expect(n / all.length, `part ${Math.floor(k / 100)}, mistake ${k % 100}`).toBeLessThan(0.3)
  })
  it('does not give the complete model or expression in a hint', () => {
    for (const s of seeds(isFixed(t)).slice(0, 12)) {
      const e = exercise(`${id}#${s}`)
      for (const p of e.parts) {
        if (p.kind !== 'expression' && p.kind !== 'model') continue
        const ideal = idealAnswer(p)
        for (const h of e.hints) for (const [, tex] of h.matchAll(/`([^`]+)`/g))
          expect(grade(p, { ...ideal, text: tex!.replaceAll('\\cdot', '*') }).status, `${e.id}: ${h}`).not.toBe('correct')
      }
    }
  })
  it('offers many different texts', () => {
    if (isFixed(t) || t.challenge) return
    expect(new Set(seeds(false).map((s) => face(`${id}#${s}`))).size).toBeGreaterThanOrEqual(12)
  })
  it('has a structurally equivalent follow-up', () => {
    if (t.follow) expect(hasTemplate(t.follow)).toBe(true)
    else expect(isFixed(t)).toBe(false)
    const e = exercise(`${id}#0`)
    expect(followUp(e, new Set([e.id]))).not.toBe(e.id)
  })
})

it('gives the same exercise for the same identifier', () => {
  expect(exercise('tot.model#7')).toEqual(exercise('tot.model#7'))
  expect(exercise('tot.model#7').params).not.toEqual(exercise('tot.model#8').params)
})

it('never repeats a text while the family has a new one', () => {
  const used = new Set<string>()
  for (let i = 0; i < 12; i++) used.add(fresh('avm.sort', used))
  expect(new Set([...used].map(face)).size).toBe(12)
})

it('covers every pilot skill with at least two generative families, or one and a retry', () => {
  for (const s of PILOT_SKILLS) {
    const own = TEMPLATES.filter((t) => t.skill === s.id && !t.challenge)
    expect(own.length, s.id).toBeGreaterThanOrEqual(2)
    expect(own.some((t) => !isFixed(t)), s.id).toBe(true)
  }
})
