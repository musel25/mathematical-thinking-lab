import { fromDecimal, type Rat, show } from './rational'

export type Node =
  | { t: 'num'; v: Rat }
  | { t: 'var'; name: string }
  | { t: 'neg'; a: Node }
  | { t: 'group'; a: Node }
  | { t: '+' | '-' | '*' | '/'; a: Node; b: Node; implicit?: boolean }
  | { t: '^'; a: Node; b: number }

export interface Equation {
  left: Node
  right: Node
}

/** The message is written for the learner. */
export class MathSyntaxError extends Error {}

type Token = { k: 'num' | 'var' | 'op'; s: string }

const MAX_EXPONENT = 8
const MAX_LENGTH = 120

export const normalise = (input: string) =>
  input
    .replace(/[−–—]/g, '-')
    .replace(/[×·∙⋅]/g, '*')
    .replace(/÷/g, '/')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .replace(/[[{]/g, '(')
    .replace(/[\]}]/g, ')')
    .replace(/(\d),(?=\d{3}(\D|$))/g, '$1')
    .replace(/[$€£]/g, '')

const tokenise = (raw: string): Token[] => {
  const s = normalise(raw)
  if (s.length > MAX_LENGTH) throw new MathSyntaxError('This is too long to read. Write a shorter expression.')
  const out: Token[] = []
  const re = /\s*(?:(\d+\.?\d*|\.\d+)|([a-zA-Z]+)|([-+*/^()]))/y
  let at = 0
  while (at < s.trimEnd().length) {
    re.lastIndex = at
    const m = re.exec(s)
    if (!m) throw new MathSyntaxError(`I cannot read the character “${s.slice(at).trim()[0]}”.`)
    if (m[1]) out.push({ k: 'num', s: m[1] })
    else if (m[2]) {
      if (m[2].length > 2)
        throw new MathSyntaxError(`Use one letter for each quantity instead of the word “${m[2]}”.`)
      for (const c of m[2]) out.push({ k: 'var', s: c })
    } else out.push({ k: 'op', s: m[3]! })
    at = re.lastIndex
  }
  if (!out.length) throw new MathSyntaxError('Write an expression first.')
  return out
}

export const parse = (raw: string): Node => {
  const toks = tokenise(raw)
  let i = 0
  const peek = () => toks[i]
  const isOp = (s: string) => peek()?.k === 'op' && peek()!.s === s

  const sum = (): Node => {
    let a = product()
    while (isOp('+') || isOp('-')) {
      const t = toks[i++]!.s as '+' | '-'
      a = { t, a, b: product() }
    }
    return a
  }
  const product = (): Node => {
    let a = unary()
    for (;;) {
      if (isOp('*') || isOp('/')) {
        const t = toks[i++]!.s as '*' | '/'
        a = { t, a, b: unary() }
      } else if (peek() && (peek()!.k !== 'op' || peek()!.s === '(')) {
        if (peek()!.k === 'num' && toks[i - 1]!.k === 'num')
          throw new MathSyntaxError('There are two numbers side by side. Put an operation between them.')
        a = { t: '*', a, b: power(), implicit: true }
      } else return a
    }
  }
  const unary = (): Node => {
    if (isOp('-')) {
      i++
      return { t: 'neg', a: unary() }
    }
    if (isOp('+')) i++
    return power()
  }
  const power = (): Node => {
    const a = atom()
    if (!isOp('^')) return a
    i++
    const e = peek()
    if (e?.k !== 'num' || !/^\d+$/.test(e.s) || Number(e.s) > MAX_EXPONENT)
      throw new MathSyntaxError(`Use a whole number from 0 to ${MAX_EXPONENT} as the exponent.`)
    i++
    return { t: '^', a, b: Number(e.s) }
  }
  const atom = (): Node => {
    const k = toks[i++]
    if (!k) throw new MathSyntaxError('The expression ends too early. Something is missing after the last symbol.')
    if (k.k === 'num') return { t: 'num', v: fromDecimal(k.s) }
    if (k.k === 'var') return { t: 'var', name: k.s }
    if (k.s === '(') {
      const a = sum()
      if (!isOp(')')) throw new MathSyntaxError('An opening parenthesis has no closing partner.')
      i++
      return { t: 'group', a }
    }
    throw new MathSyntaxError(`Something is missing before “${k.s}”.`)
  }

  const root = sum()
  if (i < toks.length) throw new MathSyntaxError(`I did not expect “${toks[i]!.s}” here.`)
  return root
}

export const parseEquation = (raw: string): Equation => {
  const sides = raw.split('=')
  if (sides.length === 1) throw new MathSyntaxError('An equation needs an equals sign: two descriptions of the same quantity.')
  if (sides.length > 2) throw new MathSyntaxError('Write one equation with one equals sign.')
  if (!sides[0]!.trim() || !sides[1]!.trim()) throw new MathSyntaxError('One side of the equation is empty.')
  return { left: parse(sides[0]!), right: parse(sides[1]!) }
}

export const variables = (n: Node, out = new Set<string>()): Set<string> => {
  if (n.t === 'var') out.add(n.name)
  else if (n.t === 'neg' || n.t === 'group' || n.t === '^') variables(n.a, out)
  else if (n.t !== 'num') {
    variables(n.a, out)
    variables(n.b, out)
  }
  return out
}

const strip = (n: Node): Node => (n.t === 'group' ? strip(n.a) : n)

export const toLatex = (n: Node): string => {
  switch (n.t) {
    case 'num':
      return show(n.v)
    case 'var':
      return n.name
    case 'neg':
      return `-${toLatex(n.a)}`
    case 'group':
      return `\\left(${toLatex(n.a)}\\right)`
    case '^':
      return `${toLatex(n.a)}^{${n.b}}`
    case '/':
      return `\\frac{${toLatex(strip(n.a))}}{${toLatex(strip(n.b))}}`
    case '*': {
      const b = toLatex(n.b)
      const dot = /^[\d-]/.test(b) || !n.implicit
      return toLatex(n.a) + (dot ? ' \\cdot ' : '') + b
    }
    default:
      return `${toLatex(n.a)} ${n.t} ${toLatex(n.b)}`
  }
}

/** Typeset preview of an expression or equation, or null while it is incomplete. */
export const previewLatex = (raw: string): string | null => {
  try {
    if (!raw.includes('=')) return toLatex(parse(raw))
    const { left, right } = parseEquation(raw)
    return `${toLatex(left)} = ${toLatex(right)}`
  } catch {
    return null
  }
}
