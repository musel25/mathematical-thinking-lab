import type { Panel, Point, Rng, Template, Tone } from '../types'
import { extra, family, known, num, unit } from './kit'

/*
 * Intuition: the learner looks, estimates or predicts first. The exact method comes after the answer.
 * Most families have an experiment (`after`) that shows the result.
 */

const count = (n: number) => n.toLocaleString('en-US')
const shuffle = <T>(r: Rng, xs: readonly T[]): T[] => {
  const out = [...xs]
  for (let i = out.length - 1; i > 0; i--) {
    const j = r.int(0, i)
    ;[out[i], out[j]] = [out[j]!, out[i]!]
  }
  return out
}
const rect = (x: number, y: number, w: number, h: number): Point[] => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]
const squares = (cells: Point[], tone: Tone = 'known') => cells.map(([x, y]) => ({ points: rect(x, y, 1, 1), tone }))

/** The level of the water for each poured amount. A slice of the vessel takes as much water as it is wide. */
export const fillCurve = (widths: number[]): Point[] => {
  const total = widths.reduce((a, b) => a + b, 0)
  let sum = 0
  return [[0, 0], ...widths.map((w, i): Point => [(sum += w) / total, (i + 1) / widths.length])]
}

const PLACES = [
  { ctx: 'Heartbeats', q: 'How many times does the heart of a resting adult beat in', per: 70, unit: 'beats', fact: 'You can count your pulse. It is near 70 beats in one minute.' },
  { ctx: 'Breaths', q: 'How many times does a resting adult breathe in', per: 15, unit: 'breaths', fact: 'One slow breath takes about 4 seconds. This is 15 breaths in one minute.' },
] as const
const SPANS = [['one hour', 60, '60 minutes'], ['one day', 1440, '`60 \\cdot 24`, or about 1,400 minutes'], ['one week', 10080, 'about `1,400 \\cdot 7`, or 10,000 minutes'], ['a month of 30 days', 43200, 'about `1,400 \\cdot 30`, or 42,000 minutes']] as const

/** Five glasses with a narrow width `a`, a wide width `b` and, for the straight one, the width `s`. */
export const vessels = (a: number, b: number, s: number) => {
  const m = (a + b) / 2
  return {
    straight: { widths: Array<number>(8).fill(s), about: 'a straight line', where: 'It has the same speed everywhere.' },
    opening: { widths: Array.from({ length: 8 }, (_, i) => a + ((b - a) * i) / 7), about: 'steep at first, then flatter and flatter', where: 'Near the bottom.' },
    closing: { widths: Array.from({ length: 8 }, (_, i) => b - ((b - a) * i) / 7), about: 'flat at first, then steeper and steeper', where: 'Near the top.' },
    waist: { widths: [b, m, a, a, a, a, m, b], about: 'flat, then steep in the middle, then flat', where: 'In the middle.' },
    belly: { widths: [a, m, b, b, b, b, m, a], about: 'steep, then flat in the middle, then steep', where: 'Near the bottom and near the top.' },
  }
}
const STEEP = ['Near the bottom.', 'In the middle.', 'Near the top.', 'Near the bottom and near the top.', 'It has the same speed everywhere.']

type Growth = { f: (n: number) => number; cells: (n: number) => Point[]; name: string; why: string; linear: boolean; rule: (n: number) => string }
const range = (n: number) => Array.from({ length: n }, (_, i) => i)
const GROWTH: Growth[] = [
  { name: 'corner', linear: true, f: (n) => 2 * n - 1, cells: (n) => [...range(n).map((i): Point => [0, i]), ...range(n - 1).map((i): Point => [i + 1, n - 1])], why: 'Two arms of equal length share one corner square', rule: (n) => `2 \\cdot ${n} - 1` },
  { name: 'frame', linear: true, f: (n) => 4 * n, cells: (n) => range((n + 1) ** 2).map((i): Point => [i % (n + 1), Math.floor(i / (n + 1))]).filter(([x, y]) => !x || !y || x === n || y === n), why: 'You can cut the frame into 4 equal strips', rule: (n) => `4 \\cdot ${n}` },
  { name: 'cross', linear: true, f: (n) => 4 * n + 1, cells: (n) => [...range(2 * n + 1).map((i): Point => [i, n]), ...range(2 * n + 1).filter((i) => i !== n).map((i): Point => [n, i])], why: 'There are 4 equal arms and one square in the middle', rule: (n) => `4 \\cdot ${n} + 1` },
  { name: 'square', linear: false, f: (n) => n * n, cells: (n) => range(n * n).map((i): Point => [i % n, Math.floor(i / n)]), why: 'The number of rows and the length of each row both grow', rule: (n) => `${n} \\cdot ${n}` },
  { name: 'rectangle', linear: false, f: (n) => n * (n + 1), cells: (n) => range(n * (n + 1)).map((i): Point => [i % (n + 1), Math.floor(i / (n + 1))]), why: 'Each row has one square more than the number of rows', rule: (n) => `${n} \\cdot ${n + 1}` },
  { name: 'stairs', linear: false, f: (n) => (n * (n + 1)) / 2, cells: (n) => range(n).flatMap((y) => range(y + 1).map((x): Point => [x, y])), why: 'Two equal stairs make a rectangle with one more column than rows', rule: (n) => `${n} \\cdot ${n + 1} \\div 2` },
]
const figure = (g: Growth, n: number): Panel => {
  const cells = g.cells(n)
  return { label: `Figure ${n}`, w: Math.max(...cells.map((c) => c[0])) + 1, h: Math.max(...cells.map((c) => c[1])) + 1, polys: squares(cells) }
}

type Effect = 'more' | 'square' | 'same' | 'less'
const EFFECTS: { ctx: string; s: (k: string) => string; q: string; e: Effect; why: string }[] = [
  { ctx: 'Opening the taps', s: (k) => `Equal taps fill a pool. You open ${k} as many taps.`, q: 'What happens to the time?', e: 'less', why: 'The pool is the same. Each minute brings more water, so the time shrinks by the same factor.' },
  { ctx: 'A faster train', s: (k) => `A train travels the same route ${k} as fast.`, q: 'What happens to the travel time?', e: 'less', why: 'The distance is fixed. Speed and time change in opposite directions.' },
  { ctx: 'Sharing a prize', s: (k) => `A prize is shared equally. Now ${k} as many people share it.`, q: 'What happens to the share of each person?', e: 'less', why: 'The prize is fixed. More equal parts are smaller parts.' },
  { ctx: 'A larger floor', s: (k) => `The sides of a square floor become ${k} as long.`, q: 'What happens to the number of tiles?', e: 'square', why: 'There are more tiles in each row, and there are also more rows.' },
  { ctx: 'A larger pizza', s: (k) => `The diameter of a pizza becomes ${k} as large.`, q: 'What happens to the amount of dough?', e: 'square', why: 'The pizza grows in length and in width at the same time.' },
  { ctx: 'Drying shirts', s: (k) => `Shirts dry side by side in the sun. You hang up ${k} as many shirts.`, q: 'What happens to the drying time?', e: 'same', why: 'The shirts dry at the same time. One shirt does not wait for another.' },
  { ctx: 'An orchestra', s: (k) => `An orchestra plays a piece. Then ${k} as many musicians play the same piece.`, q: 'What happens to the duration?', e: 'same', why: 'The musicians play at the same time. The piece does not become shorter.' },
  { ctx: 'Buying rice', s: (k) => `The price for each kilogram is fixed. You buy ${k} as much rice.`, q: 'What happens to the cost?', e: 'more', why: 'Every kilogram costs the same, so the cost follows the amount.' },
  { ctx: 'A longer copy job', s: (k) => `A printer needs the same time for every page. A document has ${k} as many pages.`, q: 'What happens to the printing time?', e: 'more', why: 'The pages come one after the other, so every page adds the same time.' },
]

export const intuition: Template[] = [
  /* ---------- Estimate an amount ---------- */
  family('est.dots', 1, ['intuition', 'numerical'], (r) => {
    const n = r.int(28, 140), seed = r.int(1, 9999)
    return {
      context: 'A cloud of points', params: { n }, domain: 'A whole number of points.', prompt: 'Look for about ten seconds. Do not count one by one. About how many points are there?',
      visual: { kind: 'dots', n, seed },
      parts: [{ kind: 'estimate', label: 'Your estimate', answer: n, factor: 1.3, say: 'Find a group of about ten points. How many groups of this size cover the picture?' }],
      hints: ['Which small group can you see without counting?', 'The points have about the same density everywhere.', 'The blue group has ten points. Look at the space that it takes.', 'Imagine this space again and again, until it covers the whole picture.', 'Multiply the number of groups by ten.'],
      hintVisual: { kind: 'dots', n, seed, marked: 10 },
      after: { kind: 'dots', n, seed, marked: 10, caption: `The blue group has 10 points. The picture has ${n}.` },
      solution: [`There are ${n} points. Every value from ${Math.ceil(n / 1.3)} to ${Math.floor(n * 1.3)} is a good estimate.`, 'A small counted group and the number of such groups give the size. You use the same idea for people in a square or cells under a microscope.'],
    }
  }, { heuristics: ['Compare with a known amount'] }),

  family('est.product', 2, ['intuition', 'numerical'], (r) => {
    const a = r.int(18, 98), b = a > 50 ? r.int(11, 39) : a + r.int(6, 45), P = a * b
    const M = [1000, 2000, 5000, 10000].find((m) => m > P * 1.15)!
    const [big, small] = [Math.max(a, b), Math.min(a, b)]
    return {
      context: 'A product without a calculation', params: { a, b, P }, domain: 'Whole numbers.', prompt: `Do not calculate \`${a} \\cdot ${b}\` exactly. Feel its size.`,
      parts: [
        { kind: 'place', label: `Where is \`${a} \\cdot ${b}\`?`, min: 0, max: M, ends: ['0', count(M)], answer: P, slack: 0.08, say: `Replace each factor with an easy number near it. Then compare the result with ${count(M / 2)}, the middle of the line.` },
        { kind: 'choice', label: 'You may add 1 to only one of the two factors. Which choice makes the product larger?', options: [
          { text: `Add 1 to ${big}.`, error: 'relationships', say: `Then you get one more group of ${small}. Compare this with the other choice.` },
          { text: `Add 1 to ${small}.`, correct: true, say: `Correct. You get one more group of ${big}. The smaller factor counts the larger groups.` },
          { text: 'Both choices give the same result.', error: 'relationships', say: 'Try it with 2 and 10: `3 \\cdot 10` and `2 \\cdot 11`.' }] }],
      hints: ['Which easy numbers are near the two factors?', 'If you make one factor larger and the other smaller, the errors almost cancel.', 'Imagine a rectangle with these two sides.', `For the first question, use \`${Math.round(a / 10) * 10} \\cdot ${Math.round(b / 10) * 10}\`.`, `For the second question, one more row has ${a} or ${b} squares. Which row is longer?`],
      solution: [`An easy product is \`${Math.round(a / 10) * 10} \\cdot ${Math.round(b / 10) * 10} = ${count(Math.round(a / 10) * Math.round(b / 10) * 100)}\`. The exact value is ${count(P)}.`, `One more on the factor ${small} adds ${big}. One more on the factor ${big} adds only ${small}.`],
    }
  }, { heuristics: ['Use easy numbers'] }),

  family('est.everyday', 6, ['intuition', 'heuristic', 'transfer'], (r) => {
    const body = r.pick(PLACES), [span, minutes, chain] = r.pick(SPANS), k = r.int(2, 9)
    const c = r.pick([
      { ctx: body.ctx, q: `${body.q} ${span}?`, v: body.per * minutes, f: [body.fact, `The time has ${chain}.`] as const, u: body.unit },
      { ctx: body.ctx, q: `${body.q} ${span}?`, v: body.per * minutes, f: [body.fact, `The time has ${chain}.`] as const, u: body.unit },
      { ctx: 'Steps', q: `How many steps do you need to walk ${k} km?`, v: 1400 * k, f: ['One normal step is about 70 cm long. So 10 steps are about 7 m.', 'One kilometer has 1,000 m, so it needs about 1,400 steps.'] as const, u: 'steps' },
      { ctx: 'A stack of paper', q: `How many sheets of printer paper are in a stack that is ${k * 10} cm high?`, v: 1000 * k, f: ['A pack of 500 sheets is about 5 cm high.', 'So 1 cm has about 100 sheets.'] as const, u: 'sheets' },
      { ctx: 'Words in a book', q: `How many words are in a novel of ${k * 50} pages?`, v: 15000 * k, f: ['A line of a novel has about 10 words, and a page has about 30 lines.', 'So one page has about 300 words.'] as const, u: 'words' },
    ])
    return {
      context: c.ctx, params: { v: c.v }, domain: 'Any value of the right size is good. Your assumptions can be different.', prompt: `${c.q}\n\nNobody knows the exact number. Find a chain of simple facts that gives a good size.`,
      parts: [{ kind: 'estimate', label: 'Your estimate', answer: c.v, factor: 3, say: 'Check each fact in your chain. Which one do you know from your own life?' }],
      hints: ['Which similar, smaller amount can you imagine or measure?', 'Build a chain: a small known amount, and how many times it fits.', 'Write the chain as a product with two or three easy factors.', c.f[0], c.f[1]],
      solution: [c.f[0], c.f[1], `Together this gives about ${count(Number(c.v.toPrecision(2)))} ${c.u}.`, 'A result that is three times too large or too small is still useful. It tells you the size of the world that you talk about.'],
    }
  }, { heuristics: ['Divide a question into known facts'] }),

  /* ---------- Feel how large a number is ---------- */
  family('mag.line', 2, ['intuition', 'numerical'], (r) => {
    const share = r.pick([r.int(6, 41), r.int(59, 94)]) / 100
    const q = r.int(3, 9), p = r.pick([1, q - 1, Math.max(1, Math.floor(q / 3))])
    const c = r.pick([
      ...[1000, 10_000, 1_000_000].map((m) => ({ shown: `${count(m * share)}`, at: m * share, max: m, end: count(m) })),
      { shown: `\`\\frac{${p}}{${q}}\``, at: p / q, max: 1, end: '1' },
      { shown: `\`\\frac{${2 * q + p}}{${q}}\``, at: 2 + p / q, max: 5, end: '5' },
    ])
    return {
      context: 'A place for a number', params: { at: c.at, max: c.max }, domain: `Numbers from 0 to ${c.end}.`, prompt: `The line goes from 0 to ${c.end}. Where is ${c.shown}?`,
      parts: [{ kind: 'place', label: 'Move the point', min: 0, max: c.max, ends: ['0', c.end], answer: c.at, slack: 0.06, say: 'First mark the middle of the line in your mind. Is the number before it or after it?' }],
      hints: ['Which number is exactly in the middle?', 'Is your number smaller or larger than the middle?', 'Cut the line into two halves, and cut the correct half again.', 'Between which two marks is the number now?', 'Is it nearer to the left mark or to the right mark?'],
      hintVisual: { kind: 'line', min: 0, max: 4, marks: [{ at: 0, label: '0' }, { at: 1, label: '' }, { at: 2, label: 'middle' }, { at: 3, label: '' }, { at: 4, label: c.end }] },
      solution: [`The number is at ${Math.round((100 * c.at) / c.max)}% of the line.`, 'You do not need this percentage. The middle and the quarters are good marks for every line.'],
    }
  }, { heuristics: ['Compare with a known amount'] }),

  family('mag.double', 5, ['intuition', 'heuristic', 'independent'], (r) => {
    const N = r.int(12, 40), k = r.int(1, 3), part = ['', 'half', 'one quarter', 'one eighth'][k]!
    const c = r.pick([
      { ctx: 'Lilies on a pond', s: `Water lilies cover an area that doubles every day. On day ${N} they cover the whole pond.`, w: 'pond', v: 'covered', u: 'day' },
      { ctx: 'Mold on bread', s: `The area of a mold doubles every hour. After ${N} hours it covers the whole slice of bread.`, w: 'slice', v: 'covered', u: 'hour' },
      { ctx: 'A file that copies itself', s: `A faulty program doubles its files every minute. After ${N} minutes the disk is full.`, w: 'disk', v: 'full', u: 'minute' },
    ])
    return {
      context: c.ctx, params: { N, k }, domain: 'Whole steps.', prompt: `${c.s}`,
      parts: [
        num(`After how many ${c.u}s was ${part} of the ${c.w} ${c.v}?`, N - k, { units: [c.u], mistakes: [{ when: `${N}/${2 ** k}`, error: 'relationships', say: `This is right if every ${c.u} adds the same amount. Here every ${c.u} doubles the amount. Go back only one step from the end.` }] }),
        { kind: 'choice', label: `How much was ${c.v} 5 ${c.u}s before the end?`, options: [
          { text: 'About 3%', correct: true, say: `Correct. Almost everything happens in the last few ${c.u}s. This is why growth by doubling surprises people.` },
          { text: 'About 50%', error: 'relationships', say: `Half was reached only one ${c.u} before the end.` },
          { text: 'About 85%', error: 'relationships', say: 'This is a feeling for steady growth. Halve the full amount five times.' }] }],
      hints: ['Do you know more about the start or about the end?', 'Go backward. What is the opposite of “it doubles”?', `Draw the ${c.w} at the end. Then draw it one ${c.u} earlier.`, `One ${c.u} before the end, half was ${c.v}.`, 'Halve again for each step back.'],
      hintVisual: { kind: 'shapes', about: 'A full square, a half square and a quarter of the square.', panels: [[4, 'the end'], [2, '1 step before'], [1, '2 steps before']].map(([w, label]) => ({ label: label as string, w: 4, h: 4, polys: [{ points: rect(0, 0, 4, 4), tone: 'ghost' as const }, { points: rect(0, 0, w as number, 4), tone: 'known' as const }] })) },
      solution: [`Backward, each step halves the amount: ${part} was reached ${k} ${k === 1 ? 'step' : 'steps'} before the end, at \`${N} - ${k} = ${N - k}\`.`, 'Five steps before the end, the amount was halved five times: `1 \\div 32`, or about 3%.'],
    }
  }, { heuristics: ['Work backward'] }),

  family('mag.time', 5, ['intuition', 'numerical', 'transfer'], (r) => {
    const k = r.int(1, 40), days = k * 11.574
    return {
      context: 'Millions of seconds', params: { k }, domain: 'Rounded values are enough.', prompt: `A clock counts ${k === 1 ? 'one million' : `${k} million`} seconds. Guess first. Then use easy numbers.`,
      parts: [
        { kind: 'estimate', label: 'About how many days is this?', answer: days, factor: 1.5, say: 'One day has 86,400 seconds. This is almost 100,000. How many such days make one million seconds?' },
        { kind: 'choice', label: 'And about how long is one **billion** seconds?', options: [
          { text: 'About 4 months', error: 'quantities', say: 'This is about 10 million seconds. One billion is a thousand million.' },
          { text: 'About 3 years', error: 'quantities', say: 'This is about 100 million seconds. You need ten times as much.' },
          { text: 'About 32 years', correct: true, say: 'Correct. A million seconds is less than two weeks. A billion seconds is a large part of a life.' }] }],
      hints: ['How many seconds are in one hour?', 'Round the number of seconds in a day to an easy number.', 'Make a table: 1 day, 10 days, 100 days.', 'About 10 days are `10 \\cdot 100,000` seconds, or one million.', 'One billion is one thousand millions. So take your time for one million, and make it 1,000 times as long.'],
      hintVisual: { kind: 'table', head: ['days', 'seconds, about'], rows: [['1', '100,000'], ['10', '1,000,000'], ['100', '?']] },
      solution: ['One day has `24 \\cdot 60 \\cdot 60 = 86,400` seconds. One million seconds is about 11.6 days.', `So ${k} million seconds is about ${Math.round(days)} days.`, 'One billion seconds is 1,000 times 11.6 days. This is 11,600 days, or almost 32 years.'],
    }
  }, { heuristics: ['Use easy numbers'] }),

  /* ---------- See shapes ---------- */
  family('shp.cover', 3, ['intuition', 'visual'], (r) => {
    const w = r.int(4, 6) * 2, h = r.int(2, 3) * 2, t = r.int(1, w - 1), y = r.int(1, h - 1)
    const c = r.pick([
      { polys: [[[0, h], [w, h], [t, 0]]] as Point[][], is: 1, why: 'Draw a vertical line through the top corner. It cuts the picture into two rectangles, and the triangle covers one half of each.' },
      { polys: [[[0, 0], [0, h], [t, y]], [[w, 0], [w, h], [t, y]]] as Point[][], is: 1, why: 'Draw a vertical line through the inner point. Each colored triangle covers one half of the rectangle on its side.' },
      { polys: [[[w / 2, 0], [w, h / 2], [w / 2, h], [0, h / 2]]] as Point[][], is: 1, why: 'Draw both middle lines. In each of the four small rectangles, one half is colored.' },
      { polys: [[[0, h], [w - 2, h], [t, 0]]] as Point[][], is: 0, why: `With the complete lower side, the triangle covers exactly one half. This lower side is shorter, so the triangle covers less.` },
      { polys: [[[0, h], [w, h], [Math.min(t + 2, w), 0], [t, 0]]] as Point[][], is: 2, why: 'With one corner at the top, a triangle covers exactly one half. This shape has a piece of the upper side too, so it covers more.' },
    ])
    const say = ['The colored part covers less than one half.', 'The colored part covers exactly one half.', 'The colored part covers more than one half.']
    return {
      context: 'The colored part', params: { w, h, t }, domain: 'The corners are on the crossings or on the edge.', prompt: 'Look at the rectangle. How much of it is colored? Decide with your eyes, and then find a reason.',
      visual: { kind: 'shapes', about: `A rectangle, ${w} by ${h}. ${c.polys.length === 2 ? 'Two colored triangles stand on the left side and on the right side, and meet at one inner point.' : `A colored shape has the corners ${c.polys[0]!.map(([a, b]) => `(${a}, ${h - b})`).join(', ')}.`}`, panels: [{ w, h, polys: [{ points: rect(0, 0, w, h), tone: 'ghost' }, ...c.polys.map((points) => ({ points, tone: 'unit' as const }))] }] },
      parts: [{ kind: 'choice', label: 'The colored part is', options: ['less than one half.', 'exactly one half.', 'more than one half.'].map((text, i) => ({ text, ...(i === c.is ? { correct: true } : { error: 'relationships' as const }), say: i === c.is ? `Correct. ${c.why}` : 'Look again. Can you cut the rectangle so that each colored piece has an equal white piece?' })) }],
      hints: ['Compare the colored part with the white part.', 'One line can cut the picture into simple pieces.', 'Draw a vertical line through a corner of the colored shape that is not on the lower side.', 'Each new rectangle is cut by a diagonal or by a similar line.', 'A diagonal cuts a rectangle into two equal halves.'],
      solution: [c.why, say[c.is]!, 'You do not need any length for this argument. It works for every rectangle.'],
    }
  }, { heuristics: ['Add a helpful line'] }),

  family('shp.cut', 4, ['intuition', 'visual', 'independent'], (r) => {
    const w = r.int(6, 9), h = r.int(4, 6), a = r.int(2, 3), d = r.int(1, h - 2), corner = r.pick([true, false]), x = r.int(1, w - a - 1)
    const cut: Point[] = corner ? [[0, 0], [w - a, 0], [w - a, d], [w, d], [w, h], [0, h]] : [[0, 0], [x, 0], [x, d], [x + a, d], [x + a, 0], [w, 0], [w, h], [0, h]]
    const options = [
      { text: 'It becomes shorter.', error: 'relationships' as const, say: 'The area becomes smaller. But the edge is a different quantity. Follow it with your finger.' },
      { text: 'It stays the same.', ...(corner ? { correct: true } : { error: 'relationships' as const }), say: corner ? 'Correct. The two new pieces are as long as the two pieces that you removed.' : 'This is right for a cut at a corner. Here two new vertical pieces appear, and nothing vertical disappears.' },
      { text: 'It becomes longer.', ...(corner ? { error: 'relationships' as const } : { correct: true }), say: corner ? 'There are more corners, but not more length. Move the two new pieces outward.' : 'Correct. The area is smaller, and the edge is longer.' }]
    return {
      context: 'A piece is cut out', params: { w, h, a, d }, domain: 'Lengths on squared paper.', prompt: `You cut a rectangle of ${a} by ${d} squares out of a sheet of paper. What happens to the length of the edge, all the way around the sheet?`,
      visual: { kind: 'shapes', about: `Before: a rectangle of ${w} by ${h}. After: the same sheet without a piece of width ${a} and height ${d}, ${corner ? 'at a corner' : 'from the middle of the upper side'}.`, panels: [{ label: 'before', w, h, polys: [{ points: rect(0, 0, w, h), tone: 'known' }] }, { label: 'after', w, h, polys: [{ points: cut, tone: 'known' }] }] },
      parts: [
        { kind: 'choice', label: 'The length of the edge', options },
        num('By how many units does it change?', corner ? 0 : 2 * d, { mistakes: [{ when: corner ? String(a + d) : String(2 * d + a), error: 'relationships', say: corner ? 'You counted the new pieces. Now also count the pieces that disappeared.' : 'The horizontal piece of the cut only replaces the piece that you removed. It does not add length.' }, ...(corner || a > 2 ? [{ when: String(a * d), error: 'quantities' as const, say: 'This is the change of the area. The question is about the edge.' }] : [])] })],
      hints: ['Area and edge are two different quantities. Which one does the question ask for?', 'Compare the old edge and the new edge piece by piece.', 'Mark all horizontal pieces in one color and all vertical pieces in another color.', 'Move each new horizontal piece back to the old edge. Does it fit?', 'Do the same with the vertical pieces. Which ones have no old partner?'],
      solution: [corner ? 'Move the two new pieces outward. They fit exactly on the old corner, so the length does not change.' : `The horizontal new piece replaces the removed one. The two vertical pieces of length ${d} are new: \`2 \\cdot ${d} = ${2 * d}\`.`, `The area becomes smaller by \`${a} \\cdot ${d} = ${a * d}\` squares. A smaller area can have the same edge or a longer edge.`],
    }
  }, { heuristics: ['Move pieces'] }),

  family('shp.scale', 5, ['intuition', 'visual', 'generalisation'], (r) => {
    const k = r.int(2, 5)
    const c = r.pick([{ ctx: 'A square tile', n: 'tile' }, { ctx: 'A square photo', n: 'photo' }, { ctx: 'A square garden', n: 'garden' }, { ctx: 'A square sticker', n: 'sticker' }])
    const panel = (n: number, label: string): Panel => ({ label, w: n, h: n, polys: squares(range(n * n).map((i): Point => [i % n, Math.floor(i / n)]), 'known') })
    return {
      context: c.ctx, params: { k }, domain: 'Any size at the start.', prompt: `Every side of a square ${c.n} becomes ${k} times as long. Imagine the result before you calculate.`,
      visual: { kind: 'shapes', about: 'One small square.', panels: [panel(1, 'at the start')] },
      parts: [
        num('How many times as long is the edge around it?', k, { mistakes: [{ when: String(k * k), error: 'relationships', say: 'This is the change of the area. The edge is a length.' }] }),
        num('How many of the small squares cover the large one?', k * k, { mistakes: [{ when: String(k), error: 'relationships', say: `${k} small squares make only one row. How many rows are there?` }] }),
        num(`A cube grows in the same way: every edge becomes ${k} times as long. How many small cubes fill the large one?`, k ** 3, { mistakes: [{ when: String(k * k), error: 'relationships', say: 'This is only one layer. How many layers are there?' }, { when: String(k), error: 'relationships', say: 'This is only one row of cubes.' }] })],
      hints: ['Put copies of the small square into the large one.', 'How many copies fit in one row? How many rows fit?', 'Draw the large square with its copies.', `One row has ${k} copies.`, 'For the cube, count one layer first. Then count the layers.'],
      after: { kind: 'shapes', about: `A small square, and a large square with ${k} rows of ${k} small squares.`, panels: [panel(1, 'at the start'), panel(k, `${k} times as long`)] },
      solution: [`Length: ${k} times. Area: \`${k} \\cdot ${k} = ${k * k}\` times. Volume: \`${k} \\cdot ${k} \\cdot ${k} = ${k ** 3}\` times.`, 'This works for every shape, not only for squares. It explains why a large pizza is a good offer, and why a large animal needs thick legs.'],
    }
  }, { heuristics: ['Count in rows and layers'] }),

  /* ---------- See how a pattern grows ---------- */
  family('pat.figures', 4, ['intuition', 'visual', 'generalisation'], (r) => {
    const g = r.pick(GROWTH), M = r.pick([10, 20, 50, 100])
    const step = g.f(3) - g.f(2)
    return {
      context: 'Figures made of squares', params: { M, f: g.f(M) }, domain: 'Figure numbers 1, 2, 3, …', prompt: `Do not make a formula first. Look at how each figure grows out of the one before it.`,
      visual: { kind: 'shapes', about: `Three figures made of unit squares. They have ${g.f(1)}, ${g.f(2)} and ${g.f(3)} squares.`, panels: [1, 2, 3].map((n) => figure(g, n)) },
      parts: [
        num('How many squares does figure 4 have?', g.f(4), { mistakes: g.linear ? [] : [{ when: String(g.f(3) + step), error: 'relationships', say: `You added ${step} again. Look at the new squares in each step. Is their number always the same?` }] }),
        { kind: 'choice', label: 'How do the figures grow?', options: [
          { text: 'Every step adds the same number of squares.', ...(g.linear ? { correct: true } : { error: 'relationships' as const }), say: g.linear ? `Correct. Every step adds ${step} squares.` : `From figure 1 to 2 there are ${g.f(2) - g.f(1)} new squares. From 2 to 3 there are ${step}.` },
          { text: 'Every step adds more squares than the step before.', ...(g.linear ? { error: 'relationships' as const } : { correct: true }), say: g.linear ? 'Color only the new squares in each figure. Count them.' : 'Correct. The figure grows in two directions at the same time.' }] },
        num(`How many squares does figure ${M} have?`, g.f(M), { mistakes: [{ when: g.linear ? `${g.f(4)}*${M}/4` : `${g.f(3)}+${M - 3}*${step}`, error: 'generalisation', say: g.linear ? 'You multiplied a small figure. Test this method with figures 1 and 2.' : 'You added the same number every time. This figure grows faster and faster.' }] })],
      hints: ['What is new in figure 2? What is new in figure 3?', 'Look for equal parts in the figure: arms, rows, strips or a rectangle.', 'Draw figure 4. Color the parts that you can count quickly.', `${g.why}.`, `Describe figure ${M} in words before you count.`],
      solution: [`${g.why}.`, `Figure 4: \`${g.rule(4)} = ${g.f(4)}\`. Figure ${M}: \`${g.rule(M)} = ${count(g.f(M))}\`.`, 'If you see the parts, one picture explains every figure. A list of numbers does not do this.'],
    }
  }, { heuristics: ['Look for a pattern', 'Divide into equal parts'] }),

  family('pat.cycle', 4, ['intuition', 'heuristic'], (r) => {
    const word = r.pick(['BYR', 'BBYR', 'BYYR', 'BYRR', 'BYBR', 'BBYYR', 'BYRYY', 'BBBYR']), L = word.length, n = r.int(40, 200)
    const NAME = { B: 'blue', Y: 'yellow', R: 'red' } as const, letters = [...word] as (keyof typeof NAME)[]
    const at = letters[(n - 1) % L]!, per = letters.filter((x) => x === 'Y').length, rest = letters.slice(0, n % L).filter((x) => x === 'Y').length
    const rods = [...letters, ...letters, ...letters].slice(0, 2 * L + 1).map((x) => (x === 'B' ? known(1) : x === 'Y' ? unit('', 1) : extra(1)))
    return {
      context: 'A chain of beads', params: { L, n }, domain: 'Positions 1, 2, 3, …', prompt: `The colors in this chain repeat without an end: ${letters.map((x) => NAME[x]).join(', ')}, and again from the start.`,
      visual: { kind: 'bars', rows: [{ label: '', parts: rods }] },
      parts: [
        { kind: 'choice', label: `Which color has bead ${n}?`, options: (['B', 'Y', 'R'] as const).map((x) => ({ text: NAME[x][0]!.toUpperCase() + NAME[x].slice(1), ...(x === at ? { correct: true } : { error: 'relationships' as const }), say: x === at ? 'Correct. Only the position inside the last block matters.' : `Jump over complete blocks of ${L} beads. Which position in the block remains?` })) },
        num(`How many of the first ${n} beads are yellow?`, Math.floor(n / L) * per + rest, { mistakes: !rest ? [] : [{ when: String(Math.floor(n / L) * per), error: 'quantities', say: 'You counted the complete blocks. Look also at the last block, which is not complete.' }] })],
      hints: ['Which part of the chain repeats?', `One block has ${L} beads. Can you jump from block to block?`, 'Write the numbers of the last bead in each block.', `The largest multiple of ${L} up to ${n} is ${Math.floor(n / L) * L}. There a block ends.`, n % L ? `After bead ${Math.floor(n / L) * L}, count ${n % L} more.` : 'Your bead is the last bead of a block.'],
      solution: [`There are ${Math.floor(n / L)} complete blocks, up to bead ${Math.floor(n / L) * L}. ${n % L ? `Then ${n % L} ${n % L === 1 ? 'bead remains' : 'beads remain'}.` : 'No bead remains.'}`, `So bead ${n} is ${NAME[at]}.`, `Yellow beads: \`${Math.floor(n / L)} \\cdot ${per} + ${rest} = ${Math.floor(n / L) * per + rest}\`. The remainder decides the color, as it does for the days of a week.`],
    }
  }, { heuristics: ['Look for a pattern'] }),

  /* ---------- Predict how things change together ---------- */
  family('cha.fill', 4, ['intuition', 'visual', 'transfer'], (r) => {
    const all = vessels(r.int(2, 3), r.int(6, 8), r.int(4, 7)), names = Object.keys(all) as (keyof typeof all)[]
    const [right, ...others] = shuffle(r, names), own = all[right!]
    const shown = shuffle(r, [right!, ...others.slice(0, 2)])
    return {
      context: 'Water rises in a glass', params: { form: names.indexOf(right!) }, domain: 'The tap gives the same amount of water in each second.', prompt: 'You see a glass from the side. A tap fills it, with the same amount of water in every second. Imagine how the water level rises.',
      visual: { kind: 'vessel', widths: own.widths },
      parts: [
        { kind: 'choice', label: 'Which graph shows the water level?', options: shown.map((n, i) => ({
          text: `Graph ${'ABC'[i]}`, visual: { kind: 'curve' as const, points: fillCurve(all[n].widths), x: 'time', y: 'water level', about: `Graph ${'ABC'[i]}: ${all[n].about}` },
          ...(n === right ? { correct: true } : { error: 'relationships' as const }), say: n === right ? 'Correct. Where the glass is wide, the level rises slowly.' : `In this graph the line is ${all[n].about}. Does this fit the glass?` })) },
        { kind: 'choice', label: 'Where does the level rise fastest?', options: STEEP.map((text) => ({ text, ...(text === own.where ? { correct: true } : { error: 'relationships' as const }), say: text === own.where ? 'Correct.' : 'In a narrow part, the same amount of water needs more height. Where is the glass narrow?' })) }],
      hints: ['What stays the same in every second: the amount of water or the height?', 'Compare one cup of water in a wide pot and in a thin tube.', 'Follow the glass from the bottom to the top. Is it wide or narrow?', 'A fast rise is a steep piece of the graph. A slow rise is a flat piece.', 'Look at the lowest part of the glass first. Which graphs begin in the right way?'],
      after: { kind: 'vessel', widths: own.widths, live: true, caption: 'Pour the water with the slider. The point follows the level.' },
      solution: ['In every second, the same amount of water arrives. In a wide part it spreads out, so the level rises slowly. In a narrow part it rises quickly.', `The correct graph is ${own.about}.`, 'You read a speed from the steepness of a graph. Module 9 gives this idea the name slope.'],
    }
  }, { heuristics: ['Follow one small step'] }),

  family('cha.ride', 5, ['intuition', 'translation', 'transfer'], (r) => {
    const t1 = r.pick([10, 20]), d1 = r.int(2, 4), stop = r.pick([10, 20]), t2 = r.pick([10, 20]), d2 = d1 + r.int(1, 4), back = r.pick([20, 30])
    const T = t1 + stop + t2 + back, speeds = [d1 / t1, (d2 - d1) / t2, d2 / back], top = Math.max(...speeds)
    const clear = speeds.filter((v) => v > top * 0.999).length === 1
    const who = r.pick(['Mara', 'Tom', 'Lena', 'Omar'])
    const names = ['Before the stop', 'Between the stop and the farthest point', 'On the way home']
    return {
      context: 'A bicycle ride', params: { d1, d2, T }, domain: 'The graph shows the distance from home, not the route.', prompt: `${who} rides a bicycle on a straight road. The graph shows the distance from home.`,
      visual: { kind: 'curve', points: [[0, 0], [t1, d1], [t1 + stop, d1], [t1 + stop + t2, d2], [T, 0]], x: 'minutes', y: 'km from home', xs: [0, t1, t1 + stop, t1 + stop + t2, T], ys: [0, d1, d2], about: `Distance from home. At 0 minutes: 0 km. At ${t1}: ${d1} km. At ${t1 + stop}: ${d1} km. At ${t1 + stop + t2}: ${d2} km. At ${T}: 0 km.` },
      parts: [
        { kind: 'choice', label: 'What does the flat piece mean?', options: [
          { text: 'The road is flat there.', error: 'understanding', say: 'The graph is not a picture of the road. The vertical direction is the distance from home.' },
          { text: `${who} does not move.`, correct: true, say: 'Correct. The time continues, and the distance does not change.' },
          { text: `${who} rides at a constant speed.`, error: 'relationships', say: 'With a constant speed, the distance changes in every minute.' }] },
        { kind: 'choice', label: 'When is the ride fastest?', options: [...names.map((text, i) => ({ text, ...(clear && speeds[i] === top ? { correct: true } : { error: 'relationships' as const }), say: clear && speeds[i] === top ? 'Correct. This is the steepest piece.' : 'Look for the steepest piece, up or down. The highest point is not a speed.' })),
          { text: 'Two or more pieces have the same highest speed.', ...(clear ? { error: 'relationships' as const } : { correct: true }), say: clear ? 'Compare how many kilometers belong to 10 minutes in each piece.' : 'Correct. These pieces have the same steepness.' }] },
        num('How many kilometers is the complete ride?', 2 * d2, { units: ['km'], mistakes: [{ when: String(d2), error: 'understanding', say: `This is the greatest distance from home. ${who} also rides back.` }, { when: '0', error: 'understanding', say: `The ride ends at home. But the wheels did turn.` }] })],
      hints: ['What does the height of a point tell you?', 'Tell the story of the ride from left to right.', 'Put your finger on the graph, and move it with the time.', 'A steep piece means many kilometers in a few minutes.', 'For the complete ride, add the way out and the way back.'],
      solution: ['Flat means that the distance does not change: a stop.', `Kilometers for each 10 minutes: ${speeds.map((v) => Number((v * 10).toFixed(1))).join(', then ')}. ${clear ? `The fastest part is: ${names[speeds.indexOf(top)]!.toLowerCase()}.` : 'The highest speed appears more than once.'}`, `The way out and the way back have ${d2} km each, so the ride has ${2 * d2} km.`],
    }
  }, { heuristics: ['Tell the story'] }),

  family('cha.factor', 5, ['intuition', 'translation', 'independent'], (r) => {
    const c = r.pick(EFFECTS), k = r.int(2, 4), word = ['', '', 'twice', 'three times', 'four times'][k]!, inv = ['', '', 'one half', 'one third', 'one quarter'][k]!
    const list: { e: Effect; text: string }[] = [{ e: 'more', text: `It becomes ${word} as large.` }, { e: 'square', text: `It becomes ${k * k} times as large.` }, { e: 'same', text: 'It does not change.' }, { e: 'less', text: `It becomes ${inv} of the old value.` }]
    return {
      context: c.ctx, params: { k }, domain: 'Everything else stays the same.', prompt: `${c.s(word)} Everything else stays the same. ${c.q}`,
      parts: [{ kind: 'choice', label: 'Your prediction', options: list.map((o) => ({ text: o.text, ...(o.e === c.e ? { correct: true } : { error: 'relationships' as const }), say: o.e === c.e ? `Correct. ${c.why}` : 'Imagine a small example with easy numbers, and compare it with your prediction.' })) }],
      hints: ['What is fixed in this situation? What changes?', 'Do the parts work together, one after another, or at the same time?', 'Imagine the extreme case: 100 times as much. What happens then?', 'Choose easy numbers for the start, and calculate the new value.', 'Compare the new value with the old one: is it larger, equal or smaller, and by which factor?'],
      solution: [c.why, `The answer is: ${list.find((o) => o.e === c.e)!.text.toLowerCase()}`, '“More of this” does not always mean “more of that”. First ask what stays fixed.'],
    }
  }, { heuristics: ['Use an extreme case'] }),

  /* ---------- Judge chance ---------- */
  family('luk.wheels', 3, ['intuition', 'numerical'], (r) => {
    const n = r.int(3, 5), a = r.int(1, n - 1), m = r.int(6, 9)
    const b = Math.max(1, Math.min(m - 1, r.pick([a + 1, a + 2, Math.round((a * m) / n)])))
    const [p, q] = [a / n, b / m]
    const is = Math.abs(p - q) < 1e-9 ? 2 : p > q ? 0 : 1
    const parts = (y: number, all: number): Tone[] => range(all).map((i) => (Math.floor(((i + 1) * y) / all) > Math.floor((i * y) / all) ? 'unit' : 'known'))
    return {
      context: 'Two wheels', params: { a, n, b, m }, domain: 'All fields of one wheel have the same size.', prompt: 'You spin one of these wheels. You win if the arrow stops on yellow. Which wheel do you choose?',
      visual: { kind: 'spinners', panels: [{ label: 'Wheel A', parts: parts(a, n) }, { label: 'Wheel B', parts: parts(b, m) }] },
      parts: [{ kind: 'choice', label: 'The better choice', options: ['Wheel A', 'Wheel B', 'Both are equally good.'].map((text, i) => ({ text, ...(i === is ? { correct: true } : { error: 'relationships' as const }), say: i === is ? 'Correct. The yellow share of the whole wheel decides, not the number of yellow fields.' : 'Do not compare the numbers of yellow fields. Compare how much of each wheel is yellow.' })) }],
      hints: ['On which wheel is more of the area yellow?', 'The number of yellow fields is not enough. The fields have different sizes.', 'Move all yellow fields of a wheel together in your mind.', `Wheel A: ${a} of ${n} fields. Wheel B: ${b} of ${m} fields.`, 'Compare each wheel with one half, or imagine 100 spins.'],
      after: { kind: 'trials', event: 'yellow', runs: [{ name: 'Wheel A', p, size: 50 }, { name: 'Wheel B', p: q, size: 50 }], caption: 'Each point is one series of 50 spins.' },
      solution: [`Wheel A is ${Math.round(p * 100)}% yellow. Wheel B is ${Math.round(q * 100)}% yellow.`, is === 2 ? 'The shares are equal, so both wheels are equally good.' : `So wheel ${'AB'[is]} is better. One spin can still give a different result. The better wheel wins in the long run.`],
    }
  }, { heuristics: ['Compare shares'] }),

  family('luk.series', 5, ['intuition', 'independent'], (r) => {
    const k = r.int(4, 9)
    const c = r.pick([
      { ctx: 'A fair coin', s: `A fair coin shows heads ${k} times in a row.`, a: 'heads', b: 'tails', q: 'What do you expect for the next toss?', v: 'tosses' },
      { ctx: 'Odd and even', s: `A fair die shows an even number ${k} times in a row.`, a: 'even', b: 'odd', q: 'What do you expect for the next roll?', v: 'rolls' },
      { ctx: 'Red and black cards', s: `You draw a card, look at its color, put it back and mix the cards. You see red ${k} times in a row. The deck has as many red cards as black cards.`, a: 'red', b: 'black', q: 'What do you expect for the next card?', v: 'cards' },
    ])
    return {
      context: c.ctx, params: { k }, domain: 'The object is fair, and it has no memory.', prompt: `${c.s} ${c.q}`,
      parts: [
        { kind: 'choice', label: 'Your expectation', options: [
          { text: `More probably ${c.b}, because it is time for a change.`, error: 'relationships', say: 'The object does not remember its results. What could make the other side more probable now?' },
          { text: `More probably ${c.a}, because the series continues.`, error: 'relationships', say: 'The text says that everything is fair. A series does not change the object.' },
          { text: 'Both are equally probable.', correct: true, say: 'Correct. The past results do not change the object.' }] },
        { kind: 'estimate', label: `In the next 1,000 ${c.v}, about how many times do you expect “${c.a}”?`, answer: 500, factor: 1.12, say: 'Nothing “pays back” the first series. Think only about a fair object.' }],
      hints: ['What does the object know about its past?', 'Would your answer change if you did not see the first results?', 'Imagine that a different person begins to watch now.', 'Each new try has two sides with the same chance.', 'In a long series, about one half shows each side.'],
      after: { kind: 'trials', event: c.a, runs: [{ name: `10 ${c.v}`, p: 0.5, size: 10 }, { name: `1,000 ${c.v}`, p: 0.5, size: 1000 }], caption: 'Each point is one complete series. Long series stay near 50%.' },
      solution: ['Both results have the same chance, because nothing in the object changed.', `In 1,000 new tries, you expect about 500. Together with the first ${k}, the share is about ${(((500 + k) / (1000 + k)) * 100).toFixed(1)}%.`, 'The long series does not correct the first results. It only makes them unimportant.'],
    }
  }, { heuristics: ['Ask what changes'] }),

  family('luk.size', 6, ['intuition', 'transfer', 'independent'], (r) => {
    const small = r.int(5, 15), large = r.int(10, 40) * 10
    const c = r.pick([
      { ctx: 'Two groups with coins', s: `Every day, team A tosses a fair coin ${small} times and team B tosses it ${large} times. Each team marks the days with more than 70% heads.`, A: 'Team A', B: 'Team B', q: 'Which team marks more days?' },
      { ctx: 'Two reviews of a café', s: `In truth, half of all guests like a new drink. Café A asks ${small} guests each day, and café B asks ${large}. Each café notes the days on which more than 70% like it.`, A: 'Café A', B: 'Café B', q: 'Which café notes more such days?' },
      { ctx: 'Two clinics', s: `In truth, a cold is over after one week for half of the patients. Clinic A asks ${small} patients each month, and clinic B asks ${large}. Each clinic reports the months in which more than 70% were healthy again after one week.`, A: 'Clinic A', B: 'Clinic B', q: 'Which clinic reports more such months?' },
    ])
    return {
      context: c.ctx, params: { small, large }, domain: 'Everything is random and fair.', prompt: `${c.s}\n\n${c.q}`,
      parts: [{ kind: 'choice', label: 'Your judgment', options: [
        { text: `${c.A}, with the small number.`, correct: true, say: 'Correct. In a small group, chance alone often gives an extreme share.' },
        { text: `${c.B}, with the large number.`, error: 'relationships', say: 'A large group has more results, but its share stays near 50%.' },
        { text: 'Both about equally often.', error: 'relationships', say: 'The average share is the same. But how far does the share move away from the average?' }] }],
      hints: ['Think of the extreme case: only one try each day. How often is the share 100%?', 'The average share is 50% for both. What is different?', 'Imagine many days as points on a line from 0% to 100%.', `For ${small} tries, a few lucky results change the share very much.`, `For ${large} tries, how many extra lucky results are necessary for 70%?`],
      after: { kind: 'trials', event: 'successes', runs: [{ name: `${small} tries`, p: 0.5, size: small }, { name: `${large} tries`, p: 0.5, size: large }], caption: 'Each point is one day. Which row has more points above 70%?' },
      solution: ['Both groups have an average of 50%. Small groups move far away from it much more often.', `With ${large} tries, more than 70% means at least ${Math.floor(0.7 * large) + 1} successes, and you expect only ${large / 2}. This almost never happens by chance.`, 'Remember this when you read about the “best” small school or the “worst” small town.'],
    }
  }, { heuristics: ['Use an extreme case'] }),

  family('luk.dice', 5, ['intuition', 'heuristic', 'numerical'], (r) => {
    const s = r.int(2, 12), gap = r.int(1, 4), t = s + gap <= 12 ? s + gap : s - gap, ways = (x: number) => 6 - Math.abs(7 - x), is = ways(s) === ways(t) ? 2 : ways(s) > ways(t) ? 0 : 1
    return {
      context: 'The sum of two dice', params: { s, t }, domain: 'Two fair dice, one red and one blue.', prompt: `You roll a red die and a blue die, and you add the two numbers. Which sum appears more often: ${s} or ${t}?`,
      parts: [
        { kind: 'choice', label: 'Your prediction', options: [`The sum ${s}`, `The sum ${t}`, 'Both appear equally often.'].map((text, i) => ({ text, ...(i === is ? { correct: true } : { error: 'relationships' as const }), say: i === is ? 'Correct.' : 'A sum is more frequent if more pairs give it. List the pairs for both sums.' })) },
        num(`How many of the 36 pairs (red, blue) give the sum ${s}?`, ways(s), { mistakes: [{ when: String(Math.ceil(ways(s) / 2)), error: 'quantities', say: 'For example, “red 1, blue 3” and “red 3, blue 1” are two different results.' }] })],
      hints: ['What must the two dice show for each sum?', 'Can you make a sum of 2 in many ways? And a sum of 7?', 'Draw a table with the red die at the top and the blue die on the left.', 'Equal sums are on a diagonal of the table.', `Begin with red 1. Which blue number gives the sum ${s}? Is it possible?`],
      after: { kind: 'table', head: ['+', '1', '2', '3', '4', '5', '6'], rows: range(6).map((i) => [String(i + 1), ...range(6).map((j) => String(i + j + 2))]) },
      solution: [`The sum ${s} has ${ways(s)} of 36 pairs. The sum ${t} has ${ways(t)} of 36 pairs.`, 'All sums are possible, but they are not equally frequent. The sum 7 is the most frequent one, because every red number has a partner.'],
    }
  }, { heuristics: ['List systematically'] }),

  /* ---------- Find what stays the same ---------- */
  family('sta.match', 4, ['intuition', 'heuristic', 'independent'], (r) => {
    const n = r.int(9, 200)
    const c = r.pick([{ ctx: 'A tennis tournament', who: 'players', what: 'matches' }, { ctx: 'A chess cup', who: 'players', what: 'games' }, { ctx: 'A debate contest', who: 'speakers', what: 'duels' }])
    return {
      context: c.ctx, params: { n }, domain: 'No match ends without a winner.', prompt: `${n} ${c.who} take part. The loser of each match goes home. If a number is not even, one person waits for the next round. The last person wins.\n\nHow many ${c.what} are necessary?`,
      parts: [num(`Number of ${c.what}`, n - 1, { mistakes: [{ when: `${n}/2`, error: 'understanding', say: 'This is about the first round only.' }, { when: String(n), error: 'quantities', say: 'One person never goes home.' }] })],
      hints: ['You can count round by round. Is there one thing that is the same in every match?', 'What happens to the number of people in each match?', 'Try it with 3 people, then with 4 and 5.', 'Every match sends exactly one person home.', 'How many people must go home until one remains?'],
      solution: [`Each match sends one person home. At the end, ${n - 1} people are at home.`, `So there are ${n - 1} ${c.what}. The order of the rounds does not matter.`, 'You counted something easier that has the same number. This is a strong idea.'],
    }
  }, { heuristics: ['Count something else', 'Simplify the problem'] }),

  family('sta.break', 5, ['intuition', 'heuristic', 'independent'], (r) => {
    const a = r.int(3, 9), b = r.int(3, 9)
    const c = r.pick([{ ctx: 'A bar of chocolate', s: 'a bar of chocolate', v: 'break', p: 'breaks' }, { ctx: 'A sheet of stamps', s: 'a sheet of stamps', v: 'tear', p: 'tears' }])
    return {
      context: c.ctx, params: { a, b }, domain: 'Each step divides one piece along one complete line.', prompt: `You ${c.v} ${c.s} with ${a} rows and ${b} columns into single pieces. In each step, you take **one** piece and ${c.v} it along a straight line. You must not put pieces on top of each other.`,
      visual: { kind: 'shapes', about: `A rectangle with ${a} rows and ${b} columns.`, panels: [{ w: b, h: a, polys: squares(range(a * b).map((i): Point => [i % b, Math.floor(i / b)])) }] },
      parts: [
        num(`How many ${c.p} do you need?`, a * b - 1, { mistakes: [{ when: String(a + b - 2), error: 'relationships', say: `This works only if you can ${c.v} many pieces at the same time.` }, { when: String(a * b), error: 'quantities', say: 'You already have one piece before you begin.' }] }),
        { kind: 'choice', label: 'Does a clever order need fewer steps?', options: [
          { text: 'Yes, you should always divide the largest piece in the middle.', error: 'generalisation', say: 'Test this with a small rectangle of 2 rows and 2 columns. Try every order.' },
          { text: 'No, every order needs the same number of steps.', correct: true, say: 'Correct. Every step gives exactly one piece more.' }] }],
      hints: ['Try a very small rectangle, for example 1 row and 3 columns.', `What changes in every step, no matter how you ${c.v} it?`, 'Make a table: steps and pieces.', 'You begin with 1 piece. After one step you have 2 pieces.', `How many pieces do you need at the end? It is \`${a} \\cdot ${b}\`.`],
      hintVisual: { kind: 'table', head: ['steps', '0', '1', '2', '3'], rows: [['pieces', '1', '2', '?', '?']] },
      solution: ['Every step makes one piece into two. So the number of pieces grows by exactly 1.', `You begin with 1 piece and need \`${a} \\cdot ${b} = ${a * b}\`. This takes ${a * b - 1} steps, in every order.`],
    }
  }, { heuristics: ['Simplify the problem', 'Look for what does not change'] }),

  family('sta.turn', 7, ['intuition', 'heuristic', 'transfer'], (r) => {
    const n = r.int(4, 15), even = n % 2 === 0
    const c = r.pick([{ ctx: 'Cups on a table', o: 'cups', up: 'with the opening up', down: 'with the opening down' }, { ctx: 'Coins on a table', o: 'coins', up: 'with heads up', down: 'with tails up' }, { ctx: 'Lamps with switches', o: 'lamps', up: 'switched on', down: 'switched off' }])
    return {
      context: c.ctx, params: { n }, domain: 'You can repeat the move as often as you like.', prompt: `There are ${n} ${c.o}, all ${c.up}. In each move, you must change **exactly two** of them. You can choose any two, and you can choose the same ones again later.`,
      parts: [
        { kind: 'choice', label: `Can all ${n} ${c.o} be ${c.down} at the same time?`, options: [
          { text: 'Yes', ...(even ? { correct: true } : { error: 'generalisation' as const }), say: even ? 'Correct. Change them in pairs.' : 'Try it with 3. Write down how many are changed after each move.' },
          { text: 'No, never', ...(even ? { error: 'generalisation' as const } : { correct: true }), say: even ? 'Can you divide them into pairs?' : 'Correct. The number of changed ones is always even, and this total is odd.' }] },
        num(`What is the largest number that can be ${c.down} at the same time?`, even ? n : n - 1, { mistakes: even ? [] : [{ when: String(n), error: 'verification', say: 'This number is odd. Which numbers can appear after each move?' }] })],
      hints: ['Try it with 3 and with 4 objects.', `After each move, write the number of ${c.o} that are ${c.down}.`, 'A move can change two new ones, two old ones, or one of each. What happens to the number each time?', 'The number changes by +2, by −2 or by 0.', 'You begin with 0. Which numbers can you reach?'],
      hintVisual: { kind: 'table', head: ['the two objects', 'change'], rows: [['both up', '+ 2'], ['both down', '− 2'], ['one of each', '0']] },
      solution: ['Every move changes the number by +2, −2 or 0. It begins with 0, so it is always even.', even ? `The number ${n} is even. You reach it with ${n / 2} moves: one for each pair.` : `The number ${n} is odd, so you can never reach it. The largest even number below it is ${n - 1}.`, 'To show that something is impossible, you do not try all ways. You find a property that never changes.'],
    }
  }, { heuristics: ['Look for what does not change'] }),

  family('sta.mix', 6, ['intuition', 'heuristic', 'transfer'], (r) => {
    const V = r.int(4, 12) * 25, k = r.int(1, 5) * 5
    const c = r.pick([{ ctx: 'Coffee and milk', x: 'coffee', y: 'milk' }, { ctx: 'Red and blue paint', x: 'red paint', y: 'blue paint' }, { ctx: 'Apple juice and grape juice', x: 'apple juice', y: 'grape juice' }])
    return {
      context: c.ctx, params: { V, k }, domain: 'Both glasses contain the same amount at the start and at the end.', prompt: `Glass 1 has ${V} mL of ${c.x}. Glass 2 has ${V} mL of ${c.y}. You move ${k} mL from glass 1 to glass 2 and stir. Then you move ${k} mL of the mixture back to glass 1.\n\nIs there now more ${c.y} in glass 1, or more ${c.x} in glass 2?`,
      parts: [{ kind: 'choice', label: 'Your judgment', options: [
        { text: `More ${c.y} in glass 1`, error: 'relationships', say: `The amount that comes back is not pure ${c.y}.` },
        { text: `More ${c.x} in glass 2`, error: 'relationships', say: `The first amount was pure ${c.x}. But a part of it goes back.` },
        { text: 'The two amounts are equal.', correct: true, say: `Correct. Each glass has ${V} mL again. So the ${c.y} that is in glass 1 fills exactly the place of the missing ${c.x}.` }] }],
      hints: ['Do not follow the stirring. Compare only the start and the end.', `How much liquid is in each glass at the end?`, `Draw glass 1 at the end as one bar: ${c.x} and ${c.y}.`, `Some ${c.x} is missing in glass 1. What fills its place?`, `Where is the missing ${c.x} now?`],
      hintVisual: { kind: 'bars', rows: [{ label: 'glass 1', parts: [known(8, c.x), unit('?', 2)] }, { label: 'glass 2', parts: [known(2, '?'), unit(c.y, 8)] }] },
      solution: [`At the end, glass 1 has ${V} mL again. If some ${c.x} is missing, the same amount of ${c.y} fills its place.`, `The missing ${c.x} is in glass 2. So the two amounts are equal.`, 'The result does not depend on the size of the spoon or on the stirring. Only the equal volumes matter.'],
    }
  }, { heuristics: ['Look for what does not change', 'Compare the start and the end'] }),
]
