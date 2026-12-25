import { describe, expect, it } from 'vitest'
import { exercise } from '../content/registry'
import type { Part } from '../content/types'
import { type Answer, grade, gradeExam } from './grade'

const g = (p: Part, text: string, more: Partial<Answer> = {}) => grade(p, { text, ...more })
const bat = exercise('avm.anchor#0')
const [batModel, batPrice] = bat.parts as [Part, Part]

describe('the bat that costs 100 times as much', () => {
  it('accepts the exact fraction and the rounded price', () => {
    expect(g(batPrice, '110/101').status).toBe('correct')
    expect(g(batPrice, '$1.09').status).toBe('correct')
    expect(g(batPrice, '1.0').status).toBe('wrong')
  })
  it('separates the additive from the multiplicative reading', () => {
    expect(g(batPrice, '5')).toMatchObject({ status: 'wrong', error: 'relationships', say: expect.stringContaining('$100 more') })
    expect(g(batModel, 'x+(x+100)=110', { choice: 0 })).toMatchObject({ error: 'relationships' })
  })
  it('accepts either definition of x, but not a mixture', () => {
    expect(g(batModel, '110 = 101x', { choice: 0 }).status).toBe('correct')
    expect(g(batModel, 'x + x/100 = 110', { choice: 1 }).status).toBe('correct')
    expect(g(batModel, 'x + 100x = 110', { choice: 1 })).toMatchObject({ status: 'wrong', error: 'variables' })
    expect(g(batModel, 'x + 100x = 110', { choice: 2 })).toMatchObject({ status: 'wrong', error: 'variables' })
  })
})

describe('models', () => {
  const p: Part = { kind: 'model', label: '', options: [{ define: 'the small price', equation: 'x+3x=80' }] }
  it.each(['x+3x=80', '4x=80', '80-x=3x', 'x=80-3x', '(80-x)/3=x', '2x+6x=160'])('accepts %s', (t) => expect(g(p, t, { choice: 0 }).status).toBe('correct'))
  it('does not accept an equation that only shares the solution', () => {
    expect(g(p, 'x+2=22', { choice: 0 }).status).toBe('almost')
    expect(g(p, 'x+60=80', { choice: 0 }).status).toBe('almost')
    expect(g(p, 'x=20', { choice: 0 })).toMatchObject({ status: 'wrong', error: 'equation' })
  })
  it('does not count unreadable input as an error', () => {
    expect(g(p, 'x+3x', { choice: 0 }).status).toBe('unreadable')
    expect(g(p, 'x+3x=80').status).toBe('unreadable')
  })
})

describe('expressions, numbers and units', () => {
  it('asks for simplification without recording an error', () => {
    const p: Part = { kind: 'expression', label: '', answer: '3x+6', form: 'simplified' }
    expect(g(p, '3(x+2)').status).toBe('almost')
    expect(g(p, '6+3x').status).toBe('correct')
    expect(g(p, '3x+2')).toMatchObject({ status: 'wrong', say: expect.stringContaining('x = 2') })
    expect(g(p, '3y+6')).toMatchObject({ error: 'variables' })
  })
  it('checks units and substitutes the learner’s value', () => {
    const p: Part = { kind: 'number', label: '', answer: '20', unit: 'cm', check: { expr: 'x+3x', equals: '80', say: '{v} gives {r}' } }
    expect(g(p, '20 cm').status).toBe('correct')
    expect(g(p, '20').status).toBe('correct')
    expect(g(p, '20 kg')).toMatchObject({ error: 'quantities' })
    expect(g(p, '25')).toMatchObject({ error: 'verification', say: '25 gives 100' })
    expect(g(p, '1/0').status).toBe('unreadable')
  })
})

describe('other forms', () => {
  it('reads systems with one or several letters', () => {
    const p = exercise('mix.three#1').parts[0]! as Extract<Part, { kind: 'system' }>
    expect(g(p, p.equations.join('\n')).status).toBe('correct')
    expect(g(p, p.equations.slice(0, 2).join(';'))).toMatchObject({ status: 'wrong', error: 'relationships' })
    expect(g(p, p.equations.join('\n').replace('b=', 'b=1+'))).toMatchObject({ error: 'equation' })
  })
  it('compares bar models by structure', () => {
    const p: Part = { kind: 'bars', label: '', rows: [{ label: 'A', units: 1, extra: 0, why: '' }, { label: 'B', units: 3, extra: 0, why: 'three' }] }
    expect(g(p, '', { bars: [[2, 0], [6, 0]] }).status).toBe('correct')
    expect(g(p, '', { bars: [[1, 0], [1, 3]] })).toMatchObject({ status: 'wrong', say: 'B: three' })
  })
  it('accepts a real counterexample only', () => {
    const p: Part = { kind: 'counterexample', label: '', left: '3(a+b)', right: '3a+b' }
    expect(g(p, '', { values: { a: '2', b: '0' } }).status).toBe('wrong')
    expect(g(p, '', { values: { a: '2', b: '1' } }).status).toBe('correct')
    expect(g(p, '', { values: { a: '2' } }).status).toBe('unreadable')
  })
  it('never judges an explanation by itself', () => {
    const p: Part = { kind: 'explain', label: '', criteria: ['a', 'b'], exemplar: '', mention: ['unit|units'] }
    const text = 'The whole contains four equal pieces and I divide it.'
    expect(g(p, 'too short').status).toBe('unreadable')
    expect(g(p, text)).toMatchObject({ status: 'review', missing: ['unit'] })
    expect(g(p, text, { met: [0] }).status).toBe('wrong')
    expect(g(p, text, { met: [0, 1] }).status).toBe('correct')
  })
  it('lists missing and invalid values of a set', () => {
    const p: Part = { kind: 'set', label: '', answer: [1, 4], rule: 'r' }
    expect(g(p, '4, 1').status).toBe('correct')
    expect(g(p, '4').status).toBe('wrong')
    expect(g(p, '1,2,4')).toMatchObject({ say: expect.stringContaining('2') })
  })
})

describe('answers that a learner can write', () => {
  const check = (id: string, part: number, text: string) => grade(exercise(id).parts[part]!, { text })
  const count: Part = { kind: 'number', label: 'How many lights are there?', answer: '9' }
  const km: Part = { kind: 'number', label: 'Remaining distance', answer: '32', unit: 'km' }
  const area: Part = { kind: 'number', label: 'Area', answer: '280', units: ['m²'] }
  it('accepts names of units, singular forms and x = value', () => {
    for (const [p, text] of [[count, '9 lights'], [count, '9 light'], [count, 'x = 9'], [km, '32 kilometers'], [km, '32 km'], [area, '280 m²'], [area, '280 m2'], [area, '280 square meters']] as const)
      expect(grade(p, { text }), text).toMatchObject({ status: 'correct' })
  })
  it('separates a wrong unit from an unknown word', () => {
    expect(grade(km, { text: '32 cm' })).toMatchObject({ status: 'wrong', error: 'quantities' })
    expect(grade(count, { text: '9 birds' })).toMatchObject({ status: 'unreadable' })
  })
  it('accepts a system with fewer letters', () => {
    const { s, k, c, T } = exercise('mix.three#1').params as Record<string, number>
    expect(s).toBeGreaterThan(0)
    expect(check('mix.three#1', 0, `a+${k}a+(a+${k}a+${c})=${T}`)).toMatchObject({ status: 'correct' })
    expect(check('mix.three#1', 0, `b=${k}a\na+b+(a+b+${c})=${T}`)).toMatchObject({ status: 'correct' })
    expect(check('mix.three#1', 0, `a+b+(a+b+${c})=${T}`)).toMatchObject({ status: 'wrong' })
  })
  it('ignores the case of a letter when it is not ambiguous', () => {
    expect(grade({ kind: 'expression', label: '', answer: '5x-3' }, { text: '5X-3' })).toMatchObject({ status: 'correct' })
    expect(grade({ kind: 'expression', label: '', answer: 'S+s' }, { text: '2s' })).toMatchObject({ status: 'wrong' })
  })
  it('asks for the largest common factor', () => {
    const p: Part = { kind: 'expression', label: '', answer: '6(3x+4)', form: 'factored' }
    for (const text of ['2(9x+12)', '1(18x+24)']) expect(grade(p, { text }), text).toMatchObject({ status: 'almost' })
    for (const text of ['6(3x+4)', '(4+3x)*6']) expect(grade(p, { text }), text).toMatchObject({ status: 'correct' })
  })
  it('refuses very large calculations quickly', () => {
    const start = performance.now()
    for (const text of ['(((((((9^8)^8)^8)^8)^8)^8)^8)^8', '(((((x+1)^8)^8)^8)^8)^8']) {
      expect(grade({ kind: 'number', label: '', answer: '1' }, { text }).status).toBe('unreadable')
      expect(grade({ kind: 'expression', label: '', answer: 'x' }, { text }).status).not.toBe('correct')
    }
    expect(performance.now() - start).toBeLessThan(1000)
  })
})

describe('findings of the second design council', () => {
  const part = (id: string, i: number) => exercise(id).parts[i]!
  it('accepts only the units of the generated situation', () => {
    for (let n = 1; n <= 30; n++) {
      for (const [id, i, pairs] of [['cmp.language', 0, [['bpm', 'ms']]], ['rel.noise', 0, [['sheets', 'doses']]], ['grp.two', 0, [['pages', 'tubes']]]] as const) {
        const p = part(`${id}#${n}`, i)
        if (p.kind !== 'number') throw new Error(id)
        for (const [a, b] of pairs) expect([a, b].filter((u) => g(p, `${p.answer} ${u}`).status === 'correct').length, `${id}#${n}`).toBeLessThanOrEqual(1)
        expect(g(p, p.answer).status).toBe('correct')
      }
    }
  })
  it('explains a wrong formula with values that can exist', () => {
    for (let n = 1; n <= 40; n++)
      for (const [id, i] of [['avm.general', 0], ['avm.general', 1], ['gen.share', 0], ['sd.general', 0], ['tim.fraction', 1]] as const) {
        const p = part(`${id}#${n}`, i)
        if (p.kind !== 'expression') throw new Error(id)
        const v = g(p, `(${p.answer})+1`)
        const needed = /requires `([^`]*)`/.exec(v.status === 'wrong' ? v.say : '')?.[1]
        expect(needed, `${id}#${n}`).toMatch(/^\d+(\.\d+)?$/)
      }
  })
  it('accepts the published equation of the three shares', () => {
    for (let n = 1; n <= 10; n++) {
      const e = exercise(`mix.three#${n}`)
      const published = e.solution[1]!.split('`')[1]!
      expect(g(e.parts[0]!, published).status, published).toBe('correct')
    }
  })
  it('gives no sign of an equivalent answer in an exam', () => {
    const p: Part = { kind: 'expression', label: '', answer: '3x+6', form: 'simplified' }
    expect(gradeExam(p, { text: '3(x+2)' })).toEqual(gradeExam(p, { text: '3(x+5)' }))
    expect(gradeExam(p, { text: '3x+6' }).status).toBe('correct')
    const m: Part = { kind: 'model', label: '', options: [{ define: 'the price', equation: 'x+3x=80' }] }
    expect(gradeExam(m, { text: 'x+60=80', choice: 0 }).status).toBe('wrong')
  })
})

describe('findings of the third design council', () => {
  it('does not accept a system without unknowns', () => {
    const p = exercise('mix.three#1').parts[0]!
    expect(g(p, '0=0')).toMatchObject({ status: 'wrong', error: 'equation' })
    expect(g(p, '3=3; 5=5').status).toBe('wrong')
  })
  it('finds a restriction that the relationship does not have', () => {
    const p: Part = { kind: 'expression', label: '', answer: '(c+b)/a' }
    expect(g(p, 'b*(c+b)/(a*b)')).toMatchObject({ status: 'almost', say: expect.stringContaining('b = 0') })
    expect(g(p, 'c/a+b/a').status).toBe('correct')
    expect(g(p, '2(c+b)/(2a)').status).toBe('correct')
  })
  it('explains a wrong part with a part that is not negative', () => {
    for (let n = 1; n <= 40; n++) {
      const v = g(exercise(`pw.letters#${n}`).parts[0]!, 'w+b')
      expect(v.status === 'wrong' && v.say, String(n)).toMatch(/requires `\d/)
    }
  })
})

describe('places and estimates', () => {
  const line = { kind: 'place' as const, label: '', min: 0, max: 1000, ends: ['0', '1,000'] as [string, string], answer: 300, slack: 0.06, say: 'Mark the middle first.' }
  const size = { kind: 'estimate' as const, label: '', answer: 10_000, factor: 3, say: 'Check each fact.' }
  const at = (text: string) => grade(line, { text }), about = (text: string) => grade(size, { text })
  it('accept every good place and give a direction without the answer', () => {
    expect(at('250').status).toBe('correct')
    expect(at('')).toMatchObject({ status: 'unreadable' })
    expect(at('700')).toMatchObject({ status: 'wrong', say: expect.stringContaining('much too far to the right') })
    expect(JSON.stringify(at('700'))).not.toContain('300')
  })
  it('accept products, commas and words for large numbers', () => {
    for (const t of ['10000', '10,000', '12 thousand', '60*24*7', '0.02 million']) expect(about(t).status, t).toBe('correct')
    expect(about('1,000')).toMatchObject({ status: 'wrong', say: expect.stringContaining('too small, by a factor of more than 10') })
    expect(about('3 million')).toMatchObject({ status: 'wrong', say: expect.stringContaining('more than 100') })
    for (const t of ['a lot', '-5', '0', 'x']) expect(about(t).status, t).toBe('unreadable')
  })
})
