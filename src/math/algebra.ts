import { type Equation, type Node, parse, parseEquation, variables } from './parser'
import * as Q from './rational'
import type { Rat } from './rational'

/** Polynomial in several variables: monomial key ("a^1 x^2") to coefficient. */
type Poly = Map<string, Rat>
interface Fraction {
  n: Poly
  d: Poly
}

const constant = (v: Rat): Poly => (Q.isZero(v) ? new Map() : new Map([['', v]]))
const ONE_POLY = constant(Q.ONE)

const addPoly = (a: Poly, b: Poly, scale: Rat = Q.ONE): Poly => {
  const out = new Map(a)
  for (const [k, v] of b) {
    const c = Q.add(out.get(k) ?? Q.ZERO, Q.mul(v, scale))
    if (Q.isZero(c)) out.delete(k)
    else out.set(k, c)
  }
  return out
}

const joinKeys = (a: string, b: string): string => {
  const pow = new Map<string, number>()
  for (const f of `${a} ${b}`.split(' ').filter(Boolean)) {
    const [v, e] = f.split('^') as [string, string]
    pow.set(v, (pow.get(v) ?? 0) + Number(e))
  }
  return [...pow].sort(([x], [y]) => (x < y ? -1 : 1)).map(([v, e]) => `${v}^${e}`).join(' ')
}

const mulPoly = (a: Poly, b: Poly): Poly => {
  if (a.size * b.size > 2000) throw new Q.TooLarge('Too many terms')
  let out: Poly = new Map()
  for (const [ka, va] of a) for (const [kb, vb] of b) out = addPoly(out, new Map([[joinKeys(ka, kb), Q.mul(va, vb)]]))
  return out
}

const toFraction = (n: Node): Fraction => {
  switch (n.t) {
    case 'num':
      return { n: constant(n.v), d: ONE_POLY }
    case 'var':
      return { n: new Map([[`${n.name}^1`, Q.ONE]]), d: ONE_POLY }
    case 'group':
      return toFraction(n.a)
    case 'neg': {
      const a = toFraction(n.a)
      return { n: addPoly(new Map(), a.n, Q.rat(-1)), d: a.d }
    }
    case '^': {
      const a = toFraction(n.a)
      let out: Fraction = { n: ONE_POLY, d: ONE_POLY }
      for (let i = 0; i < n.b; i++) out = { n: mulPoly(out.n, a.n), d: mulPoly(out.d, a.d) }
      return out
    }
    case '*': {
      const [a, b] = [toFraction(n.a), toFraction(n.b)]
      return { n: mulPoly(a.n, b.n), d: mulPoly(a.d, b.d) }
    }
    case '/': {
      const [a, b] = [toFraction(n.a), toFraction(n.b)]
      if (!b.n.size) throw new RangeError('Division by zero')
      return { n: mulPoly(a.n, b.d), d: mulPoly(a.d, b.n) }
    }
    default: {
      const [a, b] = [toFraction(n.a), toFraction(n.b)]
      const sign = n.t === '+' ? Q.ONE : Q.rat(-1)
      if (samePoly(a.d, b.d)) return { n: addPoly(a.n, b.n, sign), d: a.d }
      return { n: addPoly(mulPoly(a.n, b.d), mulPoly(b.n, a.d), sign), d: mulPoly(a.d, b.d) }
    }
  }
}

const samePoly = (a: Poly, b: Poly) => a.size === b.size && [...a].every(([k, v]) => b.has(k) && Q.eq(v, b.get(k)!))

const proportional = (a: Poly, b: Poly): boolean => {
  if (a.size !== b.size || !a.size) return false
  const [k, v] = [...a][0]!
  const w = b.get(k)
  return !!w && samePoly(addPoly(new Map(), a, Q.div(w, v)), b)
}

/** True when two expressions agree for every value where both are defined. */
export const equivalent = (a: Node, b: Node): boolean => {
  const [x, y] = [toFraction(a), toFraction(b)]
  return samePoly(mulPoly(x.n, y.d), mulPoly(y.n, x.d))
}

const difference = (e: Equation): Poly => toFraction({ t: '-', a: e.left, b: e.right }).n

/** True when two equations are the same relationship, up to rearranging and non-zero scaling. */
export const equivalentEquations = (a: Equation, b: Equation) => proportional(difference(a), difference(b))

const literals = (n: Node): Rat[] =>
  n.t === 'num' ? [n.v] : [...('a' in n ? literals(n.a) : []), ...('b' in n && typeof n.b === 'object' ? literals(n.b) : [])]

/** The factor c with (a) = c · (b) when both equations are proportional, else null. */
export const scaleBetween = (a: Equation, b: Equation): Rat | null => {
  const [p, q] = [difference(a), difference(b)]
  if (!proportional(p, q)) return null
  const [k, v] = [...q][0]!
  return Q.div(p.get(k)!, v)
}

/**
 * Compares the structure of two linear models. In one unknown, all equations with the same solution
 * are proportional, so x + 2 = 22 is proportional to x + 3x = 80. The scale exposes the difference:
 * a restatement of the same relationship keeps it, multiplies it by a whole number, or divides it by
 * a number that the relationship contains.
 */
export const sameModel = (mine: Equation, target: Equation): boolean => {
  const c = scaleBetween(mine, target)
  if (!c) return false
  const abs = c.n < 0n ? Q.neg(c) : c
  return abs.d === 1n || [...literals(target.left), ...literals(target.right)].some((v) => Q.eq(abs, Q.div(Q.ONE, v.n < 0n ? Q.neg(v) : v)))
}

/** Constant term of left − right, without its sign. */
export const constantTerm = (e: Equation): Rat => {
  const c = difference(e).get('') ?? Q.ZERO
  return c.n < 0n ? Q.neg(c) : c
}

export const evaluate = (n: Node, at: Record<string, Rat>): Rat => {
  switch (n.t) {
    case 'num':
      return n.v
    case 'var': {
      const v = at[n.name]
      if (!v) throw new RangeError(`No value for ${n.name}`)
      return v
    }
    case 'neg':
      return Q.neg(evaluate(n.a, at))
    case 'group':
      return evaluate(n.a, at)
    case '^': {
      const base = evaluate(n.a, at)
      let out = Q.ONE
      for (let i = 0; i < n.b; i++) out = Q.mul(out, base)
      return out
    }
    case '+':
      return Q.add(evaluate(n.a, at), evaluate(n.b, at))
    case '-':
      return Q.sub(evaluate(n.a, at), evaluate(n.b, at))
    case '*':
      return Q.mul(evaluate(n.a, at), evaluate(n.b, at))
    case '/':
      return Q.div(evaluate(n.a, at), evaluate(n.b, at))
  }
}

export const evaluateText = (expr: string, at: Record<string, number | Rat> = {}): Rat =>
  evaluate(
    parse(expr),
    Object.fromEntries(Object.entries(at).map(([k, v]) => [k, typeof v === 'number' ? Q.fromDecimal(String(v)) : v])),
  )

/** Values where two inequivalent expressions differ. This is the evidence shown to the learner. */
/** Values where the two sides differ. It prefers small values for which `b` is a positive whole number. */
export const counterexample = (a: Node, b: Node, like?: Record<string, number>) => {
  const names = [...variables(b, variables(a))].sort()
  const test = (values: number[]) => {
    const at = Object.fromEntries(names.map((v, i) => [v, Q.rat(values[i]!)]))
    try {
      const [x, y] = [evaluate(a, at), evaluate(b, at)]
      return Q.eq(x, y) ? null : { at, first: x, second: y }
    } catch {
      return null
    }
  }
  if (like && names.every((n) => n in like)) {
    const found = test(names.map((n) => like[n]!))
    if (found) return found
  }
  if (names.length === 1)
    for (const n of [2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 20, 30, 50]) {
      const found = test([n])
      if (found && found.second.d === 1n && found.second.n > 0n) return found
    }
  for (const base of [2, 3, 5, 10, 7]) {
    const found = test(names.map((_, k) => base + k))
    if (found) return found
  }
  return null
}

/** A letter that must not be zero in `mine`, although `target` allows it. For example `b` in `b(c + b)/(ab)`. */
export const extraRestriction = (mine: Node, target: Node): string | null => {
  const names = [...variables(target, variables(mine))].sort()
  const defined = (n: Node, at: Record<string, Q.Rat>) => {
    try {
      evaluate(n, at)
      return true
    } catch {
      return false
    }
  }
  return names.find((zero) => {
    const at = Object.fromEntries(names.map((v, i) => [v, Q.rat(v === zero ? 0 : [101, 211, 307, 401, 503][i % 5]!)]))
    return defined(target, at) && !defined(mine, at)
  }) ?? null
}

const ungroup = (n: Node): Node => (n.t === 'group' ? ungroup(n.a) : n)

const countTerms = (n: Node): number => (n.t === '+' || n.t === '-' ? countTerms(n.a) + countTerms(n.b) : n.t === 'neg' ? countTerms(n.a) : 1)
const has = (n: Node, p: (n: Node) => boolean): boolean =>
  p(n) || ('a' in n && has(n.a, p)) || ('b' in n && typeof n.b === 'object' && has(n.b, p))

/** No parentheses left to expand and no like terms left to combine. */
export const isSimplified = (n: Node): boolean => {
  const root = ungroup(n)
  if (has(root, (m) => m.t === 'group' && has(m, (k) => k.t === '+' || k.t === '-'))) return false
  const numeric = (m: Node): boolean => variables(m).size === 0
  if (has(root, (m) => m.t === '*' && numeric(m))) return false
  return countTerms(root) <= Math.max(1, toFraction(root).n.size)
}

/** The last operation is a multiplication, and one factor is a sum. */
export const isFactored = (n: Node): boolean => {
  const root = ungroup(n)
  if (root.t !== '*') return root.t === '^' && has(root.a, (m) => m.t === '+' || m.t === '-')
  return has(root, (m) => m.t === 'group' && ['+', '-'].includes(ungroup(m).t))
}

/** True when no whole number greater than 1 divides every term of a sum in the product. */
export const isFullyFactored = (n: Node): boolean => {
  const gcd = (a: bigint, b: bigint): bigint => (b ? gcd(b, a % b) : a < 0n ? -a : a)
  return !has(ungroup(n), (m) => {
    if (m.t !== 'group' || !['+', '-'].includes(ungroup(m).t)) return false
    const values = [...toFraction(m).n.values()]
    return values.every((v) => v.d === 1n) && values.reduce((g, v) => gcd(g, v.n), 0n) > 1n
  })
}

/** An equation such as x = 20 states a result, not a model. */
export const isSolvedForm = ({ left, right }: Equation) => {
  const [l, r] = [ungroup(left), ungroup(right)]
  return (l.t === 'var' && !variables(r).size) || (r.t === 'var' && !variables(l).size)
}

/** Solution of a linear equation in one variable, or null when there is no unique solution. */
export const solveLinear = (e: Equation, v: string): Rat | null => {
  const p = difference(e)
  if ([...p.keys()].some((k) => k !== '' && k !== `${v}^1`)) return null
  const a = p.get(`${v}^1`)
  return a ? Q.div(Q.neg(p.get('') ?? Q.ZERO), a) : null
}

/** Unique solution of a linear system, or null. Uses exact Gaussian elimination. */
export const solveSystem = (equations: Equation[], names: string[]): Record<string, Rat> | null => {
  const rows = equations.map((e) => {
    const p = difference(e)
    const known = new Set(['', ...names.map((v) => `${v}^1`)])
    if ([...p.keys()].some((k) => !known.has(k))) return null
    return [...names.map((v) => p.get(`${v}^1`) ?? Q.ZERO), Q.neg(p.get('') ?? Q.ZERO)]
  })
  if (rows.some((r) => !r)) return null
  const m = rows as Rat[][]
  for (let c = 0; c < names.length; c++) {
    const pivot = m.findIndex((r, i) => i >= c && !Q.isZero(r[c]!))
    if (pivot < 0) return null
    ;[m[c], m[pivot]] = [m[pivot]!, m[c]!]
    const p = m[c]![c]!
    m[c] = m[c]!.map((v) => Q.div(v, p))
    m.forEach((r, i) => {
      if (i !== c && !Q.isZero(r[c]!)) {
        const f = r[c]!
        m[i] = r.map((v, j) => Q.sub(v, Q.mul(f, m[c]![j]!)))
      }
    })
  }
  if (m.slice(names.length).some((r) => !Q.isZero(r[names.length]!))) return null
  return Object.fromEntries(names.map((v, i) => [v, m[i]![names.length]!]))
}

export { parse, parseEquation }
