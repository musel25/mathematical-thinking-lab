import { describe, expect, it } from 'vitest'
import { counterexample, equivalent, equivalentEquations, evaluateText, isFactored, isSimplified, isSolvedForm, parse, parseEquation, solveLinear, solveSystem } from './algebra'
import { previewLatex } from './parser'
import { rat, show } from './rational'

const same = (a: string, b: string) => equivalent(parse(a), parse(b))
const sameEq = (a: string, b: string) => equivalentEquations(parseEquation(a), parseEquation(b))

describe('expressions', () => {
  it.each([
    ['3(x+2)', '3x+6'],
    ['x + x + x', '3x'],
    ['2x/2', 'x'],
    ['T/(k+1)', '(1/(1+k))*T'],
    ['(a+b)^2', 'a²+2ab+b²'],
    ['0.1+0.2', '0.3'],
    ['-x^2', '-(x^2)'],
    ['8/4/2', '1'],
    ['10-3-2', '5'],
    ['1,200 × 2', '2400'],
  ])('%s equals %s', (a, b) => expect(same(a, b)).toBe(true))

  it.each([
    ['(a+b)^2', 'a^2+b^2'],
    ['3(x+2)', '3x+2'],
    ['x+1/2', '(x+1)/2'],
    ['-x^2', '(-x)^2'],
  ])('%s differs from %s', (a, b) => expect(same(a, b)).toBe(false))

  it('gives learner-readable syntax errors', () => {
    expect(() => parse('3 +')).toThrow(/ends too early/)
    expect(() => parse('(3+x')).toThrow(/parenthesis/)
    expect(() => parse('ball + 3')).toThrow(/one letter/)
    expect(() => parse('3 4')).toThrow(/two numbers/)
    expect(() => parse('')).toThrow(/first/)
    expect(() => parse('x^99')).toThrow(/exponent/)
    expect(() => parse('3 # 4')).toThrow(/cannot read/)
  })

  it('finds a counterexample', () => {
    const c = counterexample(parse('3x+2'), parse('3(x+2)'))!
    expect([show(c.first), show(c.second)]).toEqual(['8', '12'])
  })

  it('recognises simplified and factored forms', () => {
    expect(isSimplified(parse('3x+6'))).toBe(true)
    expect(isSimplified(parse('7x'))).toBe(true)
    expect(isSimplified(parse('2x+x+6'))).toBe(false)
    expect(isSimplified(parse('3(x+2)'))).toBe(false)
    expect(isSimplified(parse('3*2x'))).toBe(false)
    expect(isFactored(parse('3(x+2)'))).toBe(true)
    expect(isFactored(parse('3x+6'))).toBe(false)
  })
})

describe('equations', () => {
  it('accepts rearranged and scaled models', () => {
    expect(sameEq('x+100x=110', '110 = 101x')).toBe(true)
    expect(sameEq('x+3x=80', '80-x=3x')).toBe(true)
    expect(sameEq('x + x/100 = 110', '100x + x = 11000')).toBe(true)
  })
  it('rejects a different relationship', () => {
    expect(sameEq('x+100x=110', 'x+(x+100)=110')).toBe(false)
    expect(sameEq('x=x', 'x+3x=80')).toBe(false)
  })
  it('tells a model from a result', () => {
    expect(isSolvedForm(parseEquation('x=20'))).toBe(true)
    expect(isSolvedForm(parseEquation('x+3x=80'))).toBe(false)
  })
  it('requires exactly one equals sign', () => {
    expect(() => parseEquation('x+3')).toThrow(/equals sign/)
    expect(() => parseEquation('x=3=4')).toThrow(/one equals/)
  })
  it('solves exactly', () => {
    expect(solveLinear(parseEquation('x+100x=110'), 'x')).toEqual(rat(110, 101))
    expect(solveLinear(parseEquation('x=x+1'), 'x')).toBeNull()
    const s = solveSystem(['b=2a', 'c=a+b+10', 'a+b+c=210'].map(parseEquation), ['a', 'b', 'c'])!
    expect(Object.values(s).map(show)).toEqual(['100/3', '200/3', '110'])
    expect(solveSystem(['a+b=2', '2a+2b=4'].map(parseEquation), ['a', 'b'])).toBeNull()
  })
})

it('evaluates and typesets', () => {
  expect(show(evaluateText('3x+5', { x: 10 }))).toBe('35')
  expect(previewLatex('(x+1)/2 = 3')).toBe('\\frac{x + 1}{2} = 3')
  expect(previewLatex('3x +')).toBeNull()
})
