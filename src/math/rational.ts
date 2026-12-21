/** Exact fractions. All answer checking uses these, never floating point. */
export interface Rat {
  readonly n: bigint
  readonly d: bigint
}

const gcd = (a: bigint, b: bigint): bigint => {
  let [x, y] = [a < 0n ? -a : a, b < 0n ? -b : b]
  while (y) [x, y] = [y, x % y]
  return x
}

/** Stops calculations that would freeze the page. No exercise needs numbers with 200 digits. */
export class TooLarge extends RangeError {}
const LIMIT = 10n ** 200n

export const rat = (n: bigint | number, d: bigint | number = 1n): Rat => {
  let [a, b] = [BigInt(n), BigInt(d)]
  if (b === 0n) throw new RangeError('Division by zero')
  if (b < 0n) [a, b] = [-a, -b]
  if (a > LIMIT || a < -LIMIT || b > LIMIT) throw new TooLarge('Number too large')
  const g = gcd(a, b) || 1n
  return { n: a / g, d: b / g }
}

export const ZERO = rat(0)
export const ONE = rat(1)
export const add = (a: Rat, b: Rat) => rat(a.n * b.d + b.n * a.d, a.d * b.d)
export const neg = (a: Rat): Rat => ({ n: -a.n, d: a.d })
export const sub = (a: Rat, b: Rat) => add(a, neg(b))
export const mul = (a: Rat, b: Rat) => rat(a.n * b.n, a.d * b.d)
export const div = (a: Rat, b: Rat) => rat(a.n * b.d, a.d * b.n)
export const eq = (a: Rat, b: Rat) => a.n === b.n && a.d === b.d
export const isZero = (a: Rat) => a.n === 0n
export const toNumber = (a: Rat) => Number(a.n) / Number(a.d)

/** Reads "12", "-3.25" or "7". */
export const fromDecimal = (s: string): Rat => {
  const [whole, frac = ''] = s.split('.')
  return rat(BigInt((whole || '0') + frac), 10n ** BigInt(frac.length))
}

/** Shows integers and short decimals as decimals, and everything else as a fraction. */
export const show = (a: Rat): string => {
  if (a.d === 1n) return a.n.toString()
  const x = toNumber(a)
  return 100n % a.d === 0n ? String(x) : `${a.n}/${a.d}`
}
