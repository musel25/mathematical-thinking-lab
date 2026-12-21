import { describe, expect, it } from 'vitest'
import { exercise } from '../content/registry'
import type { Part } from '../content/types'
import { type Answer, grade } from './grade'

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
