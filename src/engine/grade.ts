import type { ErrorKind, Mistake, Part } from '../content/types'
import {
  constantTerm, counterexample, equivalent, equivalentEquations, evaluate, evaluateText, extraRestriction, isFactored, isFullyFactored, isSimplified, isSolvedForm, parse, parseEquation, sameModel, scaleBetween, solveSystem,
} from '../math/algebra'
import { MathSyntaxError, type Node, variables } from '../math/parser'
import * as Q from '../math/rational'

/** Learner input for one part. Every kind stores plain strings so that history stays portable. */
export interface Answer {
  text: string
  /** Chosen option, or chosen step. */
  choice?: number
  /** Bar model: [units, extra] for each row. */
  bars?: [number, number][]
  /** Counterexample values by letter. */
  values?: Record<string, string>
  /** Criteria that the learner confirmed in the self-review. */
  met?: number[]
}
export const emptyAnswer = (): Answer => ({ text: '' })

export type Verdict =
  | { status: 'correct'; say: string }
  /** The mathematics is right and the form is not yet right. This is not recorded as an error. */
  | { status: 'almost'; say: string }
  | { status: 'wrong'; error: ErrorKind; say: string }
  /** The input cannot be read. This is not an attempt. */
  | { status: 'unreadable'; say: string }
  /** The learner must now compare the text with the criteria. */
  | { status: 'review'; say: string; missing: string[] }

const ok = (say = 'Correct.'): Verdict => ({ status: 'correct', say })
const wrong = (error: ErrorKind, say: string): Verdict => ({ status: 'wrong', error, say })

type Of<K extends Part['kind']> = Extract<Part, { kind: K }>

const matching = (mistakes: Mistake[] | undefined, test: (when: string) => boolean): Verdict | null => {
  const m = mistakes?.find((k) => test(k.when))
  return m ? wrong(m.error, m.say) : null
}

const at = (v: Record<string, Q.Rat>) =>
  Object.entries(v).map(([k, x]) => `\`${k} = ${Q.show(x)}\``).join(' and ')

const stem = (w: string) => w.toLowerCase().replace(/s$/, '').replace(/e$/, '')
const MEASURES: Record<string, string> = Object.fromEntries(
  Object.entries({
    km: 'kilometer kilometre', m: 'meter metre', cm: 'centimeter centimetre', mm: 'millimeter millimetre', kg: 'kilogram kilo', g: 'gram gr', mg: 'milligram',
    l: 'liter litre', ml: 'milliliter millilitre', gb: 'gigabyte', mb: 'megabyte', hour: 'h hr', minute: 'min', day: '', week: '', month: '', year: 'yr', dollar: 'usd', '%': 'percent', 'm²': 'm2 m^2',
  }).flatMap(([k, names]) => [k, ...names.split(' ').filter(Boolean)].map((n) => [stem(n), k])),
)
const measure = (u: string): string | undefined => MEASURES[stem(u)] ?? (/^(square (meter|metre)s?|sq\.? ?m)$/i.test(u) ? 'm²' : undefined)

/** Decides if the unit that the learner wrote fits. An unknown word is a question of notation, not an error. */
const unitVerdict = (p: Of<'number'>, given: string): Verdict | null => {
  const allowed = [p.unit, ...(p.units ?? [])].filter((u) => u !== undefined)
  const same = (u: string) => stem(u) === stem(given) || (!!measure(u) && measure(u) === measure(given))
  if ([...allowed, ...(p.label.match(/[a-zA-Z]+/g) ?? []).filter((w) => w.length > 2)].some(same)) return null
  if (p.unit && measure(p.unit) && measure(given)) return wrong('quantities', `The question asks for ${p.unit}, not “${given}”.`)
  return { status: 'unreadable', say: `I do not know the unit “${given}” in this question. Write only the number.` }
}

/** Accepts X for x when the exercise uses only one of them. */
const fold = (raw: string, names: Iterable<string>): string => {
  const known = new Set(names)
  return raw.replace(/[a-zA-Z]/g, (c) => {
    const other = c === c.toLowerCase() ? c.toUpperCase() : c.toLowerCase()
    return !known.has(c) && known.has(other) ? other : c
  })
}

const number = (p: Of<'number'>, raw: string): Verdict => {
  let text = raw.trim().replace(/^[a-zA-Z]\s*=\s*/, '')
  const unit = /^(.*?[\d)])\s*([a-zA-Z°%][a-zA-Z°/%. ]*(?:²|\^?2)?)$/.exec(text)
  if (unit) {
    const problem = unitVerdict(p, unit[2]!.trim())
    if (problem) return problem
    text = unit[1]!
  }
  const node = parse(text)
  if (variables(node).size) return { status: 'unreadable', say: 'Write a number here, without letters.' }
  const v = evaluate(node, {})
  const target = evaluateText(p.answer)
  if (Q.eq(v, target)) return ok()
  if (p.round !== undefined && Math.abs(Q.toNumber(v) - Q.toNumber(target)) <= 0.5 * 10 ** -p.round + 1e-12)
    return ok(`Correct to ${p.round} decimal places. The exact value is \`${target.n}/${target.d}\`.`)
  const known = matching(p.mistakes, (w) => Q.eq(evaluateText(w), v))
  if (known) return known
  if (p.check) {
    const r = evaluateText(p.check.expr, { x: v })
    if (!Q.eq(r, evaluateText(p.check.equals)))
      return wrong('verification', p.check.say.replaceAll('{v}', Q.show(v)).replaceAll('{r}', Q.show(r)))
  }
  return wrong('calculation', 'This value does not fit the relationships. Put it back into the situation and check each statement.')
}

const expression = (p: Of<'expression'>, raw: string): Verdict => {
  if (raw.includes('=')) return { status: 'unreadable', say: 'Write only the expression, without an equals sign.' }
  const target = parse(p.answer)
  const expected = variables(target)
  const node = parse(fold(raw, expected))
  const stray = [...variables(node)].filter((v) => !expected.has(v))
  if (stray.length && expected.size)
    return wrong('variables', `The letter \`${stray[0]}\` has no meaning in this problem. Use ${[...expected].map((v) => `\`${v}\``).join(', ')}.`)
  if (equivalent(node, target)) {
    if (p.form === 'simplified' && !isSimplified(node))
      return { status: 'almost', say: 'Your expression is equivalent. Now simplify it: remove the parentheses and combine like terms.' }
    if (p.form === 'factored' && !isFactored(node))
      return { status: 'almost', say: 'Your expression is equivalent. Now write it as a product with one pair of parentheses.' }
    if (p.form === 'factored' && !isFullyFactored(node))
      return { status: 'almost', say: 'Your product is equivalent. But the terms inside the parentheses still have a common factor. Take it out too.' }
    const lost = extraRestriction(node, target)
    if (lost) return { status: 'almost', say: `Your expression has the right value almost everywhere. But for \`${lost} = 0\` it divides by zero, and the relationship does not. Cancel the factor \`${lost}\`.` }
    return ok('Correct. Your expression is equivalent for every allowed value.')
  }
  const known = matching(p.mistakes, (w) => equivalent(node, parse(w)))
  if (known) return known
  return wrong(expected.size ? 'relationships' : 'calculation', disagreement(node, target, p.like))
}

/** The learner must be able to imagine the test values, so the exercise can supply values that fit its situation. */
const disagreement = (mine: Node, target: Node, like?: Record<string, number>) => {
  const c = counterexample(mine, target, like)
  return c && Object.keys(c.at).length
    ? `Test it with numbers. When ${at(c.at)}, your expression gives \`${Q.show(c.first)}\`. The relationship requires \`${Q.show(c.second)}\`.`
    : 'This value does not match the relationship. Read the situation again and name each quantity.'
}

const model = (p: Of<'model'>, a: Answer): Verdict => {
  if (a.choice === undefined) return { status: 'unreadable', say: 'First choose what `x` stands for.' }
  const option = p.options[a.choice]!
  if (!option.equation) return wrong('variables', option.say ?? 'A variable must stand for a number: a measurable quantity with a unit.')
  const mine = parseEquation(fold(a.text, ['x']))
  const names = new Set([...variables(mine.left), ...variables(mine.right)])
  if (names.size !== 1 || !names.has('x'))
    return wrong('variables', 'Use only the letter `x`. Describe the other quantities with `x`.')
  if (isSolvedForm(mine) && !isSolvedForm(parseEquation(option.equation)))
    return wrong('equation', 'This states a value for `x`. It does not show the relationships that produce the value. Write the equation that you would solve.')
  const target = parseEquation(option.equation)
  if (sameModel(mine, target)) return ok('Correct. Your equation states the relationships in the situation.')
  const other = p.options.find((o) => o !== option && o.equation && sameModel(mine, parseEquation(o.equation)))
  if (other) return wrong('variables', `This equation is right when \`x\` is ${other.define}. You chose ${option.define}. Make the two agree.`)
  const known = matching(p.mistakes, (w) => {
    const c = scaleBetween(mine, parseEquation(w))
    return !!c && c.d === 1n
  })
  if (known) return known
  if (equivalentEquations(mine, target))
    return { status: 'almost', say: 'Your equation has the right solution, but it does not show the relationships in the text. Write it with the numbers that the text gives.' }
  const x = Q.rat(12)
  const [l, r] = [evaluate(mine.left, { x }), evaluate(mine.right, { x })]
  return wrong('equation', `Test your equation. Suppose that \`x = 12\`. Your left side becomes \`${Q.show(l)}\` and your right side becomes \`${Q.show(r)}\`. Say in words what each number measures. The two sides must describe the same quantity.`)
}

const place = (p: Of<'place'>, raw: string): Verdict => {
  const v = Number(raw)
  if (!raw.trim() || !Number.isFinite(v)) return { status: 'unreadable', say: 'Move the point to a place on the line.' }
  const off = (v - p.answer) / (p.max - p.min)
  if (Math.abs(off) <= p.slack) return ok(`Correct. Your point is ${Math.abs(off) < 0.015 ? 'almost exactly right' : `a little too far to the ${off > 0 ? 'right' : 'left'}, and this is a good estimate`}.`)
  return wrong('quantities', `Your point is ${Math.abs(off) > 0.3 ? 'much ' : ''}too far to the ${off > 0 ? 'right' : 'left'}. ${p.say}`)
}

const estimate = (p: Of<'estimate'>, raw: string): Verdict => {
  const text = raw.trim().replace(/(?<=\d)[, ](?=\d{3}(?!\d))/g, '').replace(/\s*(million|mio)\b/i, '*1000000').replace(/\s*(billion)\b/i, '*1000000000').replace(/\s*(thousand|k)\b/i, '*1000')
  const node = parse(text)
  if (variables(node).size) return { status: 'unreadable', say: 'Write a number. You can also write a product, for example 60 * 24.' }
  const v = Q.toNumber(evaluate(node, {}))
  if (v <= 0) return { status: 'unreadable', say: 'Write a number greater than zero.' }
  const ratio = v / p.answer
  const value = Number(p.answer.toPrecision(2)).toLocaleString('en-US')
  if (ratio <= p.factor && 1 / ratio <= p.factor) return ok(`This is a good estimate. A careful value is about ${value}.`)
  const far = Math.max(ratio, 1 / ratio)
  return wrong('quantities', `Your estimate is too ${ratio > 1 ? 'large' : 'small'}${far >= 100 ? ', by a factor of more than 100' : far >= 10 ? ', by a factor of more than 10' : ''}. ${p.say}`)
}

const system = (p: Of<'system'>, raw: string): Verdict => {
  const names = Object.keys(p.unknowns)
  const lines = raw.split(/[\n;]/).map((s) => s.trim()).filter(Boolean)
  if (!lines.length) return { status: 'unreadable', say: 'Write one equation on each line.' }
  const mine = lines.map((l) => parseEquation(fold(l, names)))
  const stray = mine.flatMap((e) => [...variables(e.left), ...variables(e.right)]).find((v) => !names.includes(v))
  if (stray) return wrong('variables', `The letter \`${stray}\` has no meaning here. Use ${names.map((n) => `\`${n}\``).join(', ')}.`)
  const empty = mine.findIndex((e) => !variables(e.left).size && !variables(e.right).size)
  if (empty >= 0) return wrong('equation', `Line ${empty + 1} has no letter, so it says nothing about the unknown quantities.`)
  const truth = solveSystem(p.equations.map(parseEquation), names)!
  for (const [i, e] of mine.entries()) {
    if (isSolvedForm(e)) return wrong('equation', `Line ${i + 1} states a value. Write the relationships that produce the values.`)
    if (!Q.eq(evaluate(e.left, truth), evaluate(e.right, truth)))
      return wrong('equation', `Line ${i + 1} does not agree with the situation. Read it aloud with the meaning of each letter, then compare it with the text.`)
  }
  // Any true line passes the test above. A line must also come from the numbers in the text.
  const given = p.equations.map((e) => constantTerm(parseEquation(e)))
  const sums = given.reduce<Q.Rat[]>((acc, c) => acc.flatMap((s) => [s, Q.add(s, c), Q.sub(s, c)]), [Q.ZERO])
  const invented = mine.findIndex((e) => !sums.some((s) => Q.eq(s, constantTerm(e))))
  if (invented >= 0)
    return { status: 'almost', say: `Line ${invented + 1} is true for the solution, but its number does not come from the text. State a relationship that the text gives.` }
  // The learner may describe a quantity with the other letters instead of its own letter.
  const used = names.filter((n) => mine.some((e) => variables(e.left).has(n) || variables(e.right).has(n)))
  if (!solveSystem(mine, used))
    return wrong('relationships', 'Every line is true, but the lines do not yet fix all the quantities. One relationship from the text is missing.')
  return ok('Correct. Together, your equations state every relationship.')
}

const set = (p: Of<'set'>, raw: string): Verdict => {
  const mine = [...new Set(raw.split(/[,;\s]+/).filter(Boolean).map((s) => Q.toNumber(evaluate(parse(s), {}))))]
  if (!mine.length) return { status: 'unreadable', say: 'Write the values with commas between them.' }
  const extra = mine.find((v) => !p.answer.includes(v))
  if (extra !== undefined) return wrong('verification', `The value \`${extra}\` does not satisfy the condition: ${p.rule}`)
  if (mine.length < p.answer.length)
    return wrong('understanding', `Each value that you wrote is valid. The list is not complete. How can you order the search so that you miss nothing?`)
  return ok('Correct. The list is complete.')
}

const bars = (p: Of<'bars'>, a: Answer): Verdict => {
  const mine = a.bars ?? p.rows.map(() => [0, 0] as [number, number])
  if (mine.every(([u, e]) => !u && !e)) return { status: 'unreadable', say: 'Add at least one unit to each bar.' }
  const scale = mine[0]![0] / p.rows[0]!.units
  if (!scale) return wrong('quantities', `${p.rows[0]!.label}: ${p.rows[0]!.why}`)
  for (const [i, row] of p.rows.entries()) {
    const [u, e] = mine[i]!
    if (u !== row.units * scale || e !== row.extra) return wrong('relationships', `${row.label}: ${row.why}`)
  }
  return ok(scale === 1 ? 'Correct. The bars show the relationship.' : 'Correct. The proportions are right. You can use fewer units.')
}

const counter = (p: Of<'counterexample'>, a: Answer): Verdict => {
  const [l, r] = [parse(p.left), parse(p.right)]
  const names = [...variables(r, variables(l))].sort()
  const values: Record<string, Q.Rat> = {}
  for (const n of names) {
    const raw = a.values?.[n]?.trim()
    if (!raw) return { status: 'unreadable', say: `Choose a value for \`${n}\`.` }
    values[n] = evaluate(parse(raw), {})
  }
  let x: Q.Rat, y: Q.Rat
  try {
    ;[x, y] = [evaluate(l, values), evaluate(r, values)]
  } catch {
    return wrong('verification', 'One side is undefined for these values, because it divides by zero. Choose other values.')
  }
  return Q.eq(x, y)
    ? wrong('verification', `Both sides equal \`${Q.show(x)}\` for these values. One agreement does not prove the claim, and it does not refute it. Try values that are less special.`)
    : ok(`The left side is \`${Q.show(x)}\` and the right side is \`${Q.show(y)}\`. One counterexample is enough: the claim is false.`)
}

const explain = (p: Of<'explain'>, a: Answer): Verdict => {
  const words = a.text.trim().split(/\s+/).filter(Boolean).length
  if (words < 8) return { status: 'unreadable', say: 'Write at least one full sentence. Your own words are the exercise.' }
  const text = a.text.toLowerCase()
  const missing = (p.mention ?? []).filter((m) => !m.split('|').some((k) => new RegExp(`(^|[^\\w.])${k}([^\\w]|$)`).test(text)))
  if (!a.met)
    return {
      status: 'review',
      missing: missing.map((m) => m.split('|')[0]!),
      say: 'Compare your text with each criterion. Mark only the criteria that your text already meets.',
    }
  return a.met.length === p.criteria.length
    ? ok('You judged that your text meets every criterion.')
    : wrong('generalisation', 'You found what is missing. Read the example, then rewrite your explanation in your own words.')
}

/** In an exam, a comment must not say that an unfinished answer is on the right way. */
export const gradeExam = (part: Part, a: Answer): Verdict => {
  if (part.kind === 'expression' && part.form) {
    try {
      const node = parse(a.text)
      if (part.form === 'simplified' && !isSimplified(node)) return { status: 'unreadable', say: 'The question asks for a simplified expression: no parentheses, and no like terms to combine.' }
      if (part.form === 'factored' && !isFactored(node)) return { status: 'unreadable', say: 'The question asks for a product with one pair of parentheses.' }
    } catch {
      /* The normal verdict explains the notation. */
    }
  }
  const v = grade(part, a)
  return v.status === 'almost' ? wrong(part.kind === 'expression' ? 'symbols' : 'equation', v.say) : v
}

export const grade = (part: Part, a: Answer): Verdict => {
  try {
    switch (part.kind) {
      case 'number':
        return number(part, a.text)
      case 'expression':
        return expression(part, a.text)
      case 'model':
        return model(part, a)
      case 'system':
        return system(part, a.text)
      case 'set':
        return set(part, a.text)
      case 'place':
        return place(part, a.text)
      case 'estimate':
        return estimate(part, a.text)
      case 'bars':
        return bars(part, a)
      case 'counterexample':
        return counter(part, a)
      case 'explain':
        return explain(part, a)
      case 'choice': {
        if (a.choice === undefined) return { status: 'unreadable', say: 'Choose one option.' }
        const o = part.options[a.choice]!
        return o.correct ? ok(o.say) : wrong(o.error ?? 'understanding', o.say)
      }
      case 'find-error': {
        if (a.choice === undefined) return { status: 'unreadable', say: 'Select the first incorrect step.' }
        if (a.choice === part.wrong) return ok(part.why)
        return wrong(
          'verification',
          a.choice < part.wrong
            ? `Step ${a.choice + 1} is valid. It follows from what comes before it. Look later.`
            : `Step ${a.choice + 1} inherits an earlier error. Find the first step that is not justified.`,
        )
      }
    }
  } catch (e) {
    if (e instanceof MathSyntaxError) return { status: 'unreadable', say: e.message }
    if (e instanceof Q.TooLarge) return { status: 'unreadable', say: 'This number or expression is too large to check. Write a smaller one.' }
    if (e instanceof RangeError) return { status: 'unreadable', say: 'This expression divides by zero, so it has no value.' }
    throw e
  }
}

/** True when a listed mistake is, by coincidence, the right answer for these parameters. */
export const coincides = (p: Part, when: string): boolean =>
  p.kind === 'number' ? Q.eq(evaluateText(when), evaluateText(p.answer))
  : p.kind === 'expression' ? equivalent(parse(when), parse(p.answer))
  : p.kind === 'model' ? p.options.some((o) => o.equation && sameModel(parseEquation(when), parseEquation(o.equation)))
  : false

/** The input that a perfect learner would give. Tests use it to prove that every exercise is solvable. */
export const idealAnswer = (p: Part): Answer => {
  switch (p.kind) {
    case 'number':
    case 'expression':
      return { text: p.answer }
    case 'model': {
      const i = p.options.findIndex((o) => o.equation)
      return { text: p.options[i]!.equation!, choice: i }
    }
    case 'place':
    case 'estimate':
      return { text: String(p.answer) }
    case 'system':
      return { text: p.equations.join('\n') }
    case 'set':
      return { text: p.answer.join(', ') }
    case 'bars':
      return { text: '', bars: p.rows.map((r) => [r.units, r.extra]) }
    case 'choice':
      return { text: '', choice: p.options.findIndex((o) => o.correct) }
    case 'find-error':
      return { text: '', choice: p.wrong }
    case 'counterexample': {
      const c = counterexample(parse(p.left), parse(p.right))!
      return { text: '', values: Object.fromEntries(Object.entries(c.at).map(([k, v]) => [k, Q.show(v)])) }
    }
    case 'explain':
      return { text: p.exemplar, met: p.criteria.map((_, i) => i) }
  }
}
