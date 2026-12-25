import type { Template } from '../types'
import { bars, explain, expr, extra, family, ghost, known, model, MONEY, num, times, unit, units, WHOLE } from './kit'

const pairs = [
  { ctx: 'Lab equipment', a: 'pipette', b: 'microscope lamp', A: 'the price of the pipette, in dollars', B: 'the price of the lamp, in dollars' },
  { ctx: 'Stationery', a: 'notebook', b: 'backpack', A: 'the price of the notebook, in dollars', B: 'the price of the backpack, in dollars' },
  { ctx: 'Electronics', a: 'cable', b: 'keyboard', A: 'the price of the cable, in dollars', B: 'the price of the keyboard, in dollars' },
] as const

export const module2: Template[] = [
  family('grp.two', 1, ['numerical', 'translation'], (r) => {
    const size = r.int(6, 14), n = r.int(5, 12), T = size * n
    // The second situation has its own numbers. Otherwise each text gives the answer of the other.
    const size2 = size > 9 ? size - 3 : size + 3, n2 = n > 8 ? n - 2 : n + 2, T2 = size2 * n2
    const c = r.pick([
      { ctx: 'Test tubes', share: `${T} test tubes are divided equally between ${n} racks. How many tubes does each rack hold?`, u: ['tubes', 'racks'], measure: `${T2} test tubes go into racks that hold ${size2} tubes each. How many racks are necessary?` },
      { ctx: 'Reading plan', share: `You want to read ${T} pages in ${n} days, with the same number each day. How many pages do you read each day?`, u: ['pages', 'days'], measure: `You read ${size2} pages each day. How many days do you need for ${T2} pages?` },
    ])
    return {
      context: c.ctx, params: { size, n, T, size2, n2, T2 }, domain: WHOLE,
      prompt: `Compare two situations.\n\n**First:** ${c.share}\n\n**Second:** ${c.measure}`,
      parts: [
        num('Answer to the first', size, { units: [c.u[0]!], mistakes: [{ when: String(T * n), error: 'relationships', say: 'You multiplied. The total is already given, and it must be split.' }], check: { expr: `x*${n}`, equals: String(T), say: `${n} equal groups of {v} make {r}. The total is ${T}.` } }),
        num('Answer to the second', n2, { units: [c.u[1]!], check: { expr: `x*${size2}`, equals: String(T2), say: `{v} groups of ${size2} make {r}. The total is ${T2}.` } }),
        { kind: 'choice', label: 'What is different between the two?', options: [
          { text: 'The first needs division and the second needs multiplication.', error: 'relationships', say: 'Both answers come from a division of the total. Look at what each answer counts.' },
          { text: 'The first asks for the size of a group. The second asks for the number of groups.', correct: true, say: 'Correct. One multiplication, number of groups times size, contains both questions.' },
          { text: 'There is no difference.', error: 'understanding', say: 'The calculations look alike, but the answers count different things. What does each one count?' },
        ] },
      ],
      hints: ['What does each answer count?', 'In both situations: number of groups times size of a group equals the total.', 'Draw the total as one bar, cut into equal pieces.', `First: \`${n} \\cdot ? = ${T}\`. Second: \`? \\cdot ${size2} = ${T2}\`.`, `First: \`${T} \\div ${n}\`.`],
      solution: [`Both situations have the structure \`\\text{groups} \\times \\text{size} = \\text{total}\`.`, `First: the size is unknown. \`${T} \\div ${n} = ${size}\`.`, `Second: the number of groups is unknown. \`${T2} \\div ${size2} = ${n2}\`.`],
    }
  }),

  family('grp.letters', 3, ['translation'], (r) => {
    const v = r.pick([20, 30, 40, 50, 100, 150, 250, 500])
    const c = r.pick([
      { ctx: 'Infusion bags', s: `\`n\` bags contain ${v} mL each. The fluid is divided equally between \`p\` patients.`, q: 'the volume for each patient, in mL' },
      { ctx: 'A shared taxi', s: `A taxi makes \`n\` trips at $${v} each. \`p\` colleagues share the cost equally.`, q: 'the cost for each colleague, in dollars' },
      { ctx: 'A document archive', s: `\`n\` boxes contain ${v} documents each. \`p\` assistants divide the documents equally.`, q: 'the number of documents for each assistant' },
    ])
    return {
      context: c.ctx, params: { v }, domain: '`p ≥ 1`.', prompt: `${c.s} Write an expression for ${c.q}.`,
      parts: [expr(`Expression for ${c.q}`, `n*${v}/p`, { like: { n: 4, p: 2 }, mistakes: [
        { when: `n*p/${v}`, error: 'relationships', say: 'First find the total: how many groups, and how much in each one?' },
        { when: `${v}/p`, error: 'quantities', say: 'This divides only one of the `n` equal groups.' },
        { when: `${v}n`, error: 'understanding', say: 'This is the total. It is not yet divided.' },
        { when: `(n+${v})/p`, error: 'relationships', say: 'Equal groups give a product, not a sum.' }] })],
      hints: ['What is the total before the division?', `There are \`n\` equal groups of ${v}.`, 'Draw `n` equal pieces. Then cut the whole bar into `p` pieces.', `The total is \`n \\cdot ${v}\`.`, 'Divide the total by `p`.'],
      solution: [`Total: \`n \\cdot ${v} = ${v}n\`.`, `Each share: \`\\frac{${v}n}{p}\`.`, `Test with small numbers: 4 groups of ${v}, shared by 2, give ${2 * v} for each.`],
    }
  }),

  family('tim.language', 2, ['numerical', 'translation'], (r) => {
    const k = r.int(3, 6), s = r.int(12, 35), L = k * s
    const c = r.pick([
      { ctx: 'Two distances', big: 'The route to the hospital', small: 'the route to the laboratory', q: 'How long is the route to the laboratory?', u: 'km' },
      { ctx: 'Two training sets', big: 'The training file', small: 'the test file', q: 'How large is the test file?', u: 'MB' },
    ])
    return {
      context: c.ctx, params: { k, s, L }, domain: WHOLE,
      prompt: `${c.big} is ${L} ${c.u}. That is ${times(k)} as much as ${c.small}. ${c.q}`,
      parts: [num(c.q, s, { unit: c.u, mistakes: [
        { when: String(L * k), error: 'relationships', say: `You made the second amount larger. The word “times” describes the first amount: it is ${times(k)} the second.` },
        { when: String(L - k), error: 'relationships', say: `You subtracted ${k}. “${times(k)}” compares by a factor, not by a difference.` },
      ], check: { expr: `${k}*x`, equals: String(L), say: `If the smaller amount is {v}, ${times(k)} that is {r}. The text says ${L}.` } })],
      hints: ['Which of the two amounts is larger?', `The larger amount contains the smaller one ${k} times.`, `Draw the smaller amount as one unit. Draw the larger one with ${k} equal units.`, `${k} units are worth ${L}.`, `One unit is \`${L} \\div ${k}\`.`],
      hintVisual: bars([[`larger: ${L}`, ...units(k, '?')], ['smaller', unit('?')]], undefined, `The ${k} units of the larger bar are ${L} ${c.u}. The smaller bar is not part of the ${L}.`),
      solution: [`The larger amount is ${k} equal units. Together these units are worth ${L}.`, `One unit: \`${L} \\div ${k} = ${s}\`.`, `Look back: \`${k} \\cdot ${s} = ${L}\`.`],
    }
  }),

  family('tim.fraction', 5, ['translation', 'transfer'], (r) => {
    const k = r.int(3, 7), s = r.int(11, 30), L = k * s
    const n = ({ 3: 'one third', 4: 'one fourth', 5: 'one fifth', 6: 'one sixth', 7: 'one seventh' } as Record<number, string>)[k]!
    return {
      context: 'Two monitors', params: { k, s, L }, domain: WHOLE,
      prompt: `Two patients wore a monitor for 168 hours. Patient A had ${n} of the alarms that patient B had. Patient A had ${s} alarms.`,
      parts: [
        num('How many alarms did patient B have?', L, { units: ['alarms'], mistakes: [{ when: `${s}/${k}`, error: 'relationships', say: `You divided. But patient A is the small amount: ${n} of patient B.` }, { when: String(s + k), error: 'relationships', say: 'A fraction of an amount compares by a factor, not by a sum.' }], check: { expr: `x/${k}`, equals: String(s), say: `If B had {v}, then ${n} of that is {r}. Patient A had ${s}.` } }),
        expr(`Let \`b\` be the number of alarms of patient B. Write the number for patient A.`, `b/${k}`, { mistakes: [{ when: `${k}b`, error: 'relationships', say: `This makes patient A larger than B. A has ${n} of B.` }, { when: `b-${k}`, error: 'relationships', say: `This says “${k} fewer”. The text gives a fraction.` }] }),
      ],
      hints: ['Who had more alarms? Is every number in the text useful?', `“${n} of B” means: cut B into ${k} equal pieces and take one.`, `Draw B with ${k} equal units. Draw A with one unit.`, `One unit is worth ${s}.`, `B has ${k} units: \`${k} \\cdot ${s}\`.`],
      hintVisual: bars([['A', known(1, String(s))], ['B', ...Array.from({ length: k }, () => known(1, String(s)))]]),
      solution: [`A is one unit and B is ${k} units. “A is ${n} of B” and “B is ${k} times A” are the same relationship.`, `B: \`${k} \\cdot ${s} = ${L}\`.`, `With letters: \`a = \\frac{b}{${k}}\`. The 168 hours are not relevant.`],
    }
  }),

  family('tot.combined', 1, ['numerical'], (r) => {
    const k = r.int(3, 6), p = r.int(8, 24), c = r.pick(pairs)
    return {
      context: c.ctx, params: { k, p }, domain: MONEY,
      prompt: `A ${c.a} costs $${p}. A ${c.b} costs ${times(k)} as much. What is their combined price?`,
      parts: [num('Combined price, in dollars', p * (k + 1), { unit: 'dollars', mistakes: [
        { when: String(p * k), error: 'understanding', say: `This is the price of the ${c.b} alone. The question asks for both.` },
        { when: String(p + p + k), error: 'relationships', say: `You used “${k} more”. The text says “${times(k)} as much”.` },
      ] })],
      hints: ['Which two prices must you add?', `The ${c.b} is worth ${k} equal ${c.a}s.`, `Draw one unit for the ${c.a} and ${k} units for the ${c.b}.`, `Count all the units: \`1 + ${k}\`.`, `Each unit is worth $${p}.`],
      hintVisual: bars([[c.a, known(1, `$${p}`)], [c.b, ...Array.from({ length: k }, () => known(1, `$${p}`))]], '?'),
      solution: [`The ${c.b} costs \`${k} \\cdot ${p} = ${k * p}\`.`, `Together: \`${p} + ${k * p} = ${p * (k + 1)}\`.`, `A second way: there are ${k + 1} equal units, so \`${k + 1} \\cdot ${p} = ${p * (k + 1)}\`. This view helps when the unit is unknown.`],
    }
  }),

  family('tot.bars', 2, ['visual', 'numerical'], (r) => {
    const k = r.int(3, 6), p = r.int(8, 24), T = p * (k + 1), c = r.pick(pairs)
    return {
      context: c.ctx, params: { k, p, T }, domain: MONEY,
      prompt: `A ${c.b} and a ${c.a} cost $${T} together. The ${c.b} costs ${times(k)} as much as the ${c.a}. Build a bar model, then find the price of the ${c.a}.`,
      parts: [
        { kind: 'bars', label: 'Build the bars', rows: [
          { label: c.a, units: 1, extra: 0, why: 'This is the smallest amount. Let it be one unit.' },
          { label: c.b, units: k, extra: 0, why: `“${times(k)} as much” means exactly ${k} units like the first bar. It does not mean one unit and ${k} more units, and it does not mean an extra piece.` },
        ] },
        num(`Price of the ${c.a}, in dollars`, p, { unit: 'dollars', mistakes: [
          { when: `${T}/${k}`, error: 'relationships', say: `You divided the total by ${k}. But the total also contains the ${c.a}. Count the units in both bars.` },
          { when: String(p * k), error: 'understanding', say: `This is the price of the ${c.b}.` },
        ], check: { expr: `x+${k}*x`, equals: String(T), say: `If the ${c.a} costs {v}, then both together cost {r}. The text says ${T}.` } }),
      ],
      hints: [`Which item is cheaper? Let its price be one unit.`, `How many units does the $${T} contain? Count both bars.`, `Put 1 unit in the first bar and ${k} units in the second.`, `${k + 1} equal units are worth $${T}.`, `\`${T} \\div ${k + 1}\``],
      hintVisual: bars([[c.a, unit('?')], [c.b, ...units(k, '?')]], `$${T}`),
      solution: [`The ${c.a} is 1 unit and the ${c.b} is ${k} units. The total has ${k + 1} units.`, `One unit: \`${T} \\div ${k + 1} = ${p}\`.`, `Look back: \`${p} + ${k * p} = ${T}\`, and ${k * p} is ${times(k)} ${p}.`],
    }
  }, { heuristics: ['Draw a diagram'] }),

  family('tot.model', 3, ['formulation', 'translation'], (r) => {
    const k = r.int(3, 9), p = r.int(6, 22), T = p * (k + 1), c = r.pick(pairs)
    return {
      context: c.ctx, params: { k, p, T }, domain: MONEY,
      prompt: `A ${c.b} and a ${c.a} cost $${T} together. The ${c.b} costs ${times(k)} as much as the ${c.a}. Write an equation, then solve it.`,
      parts: [
        model([
          { define: `the ${c.a}`, say: `The ${c.a} is an object. An object has a price, a mass and a color. Which number do you mean?` },
          { define: c.B, equation: `x+x/${k}=${T}` },
          { define: c.A, equation: `x+${k}x=${T}` },
        ], [
          { when: `${k}x=${T}`, error: 'quantities', say: `This says that the ${c.b} alone costs $${T}. The total contains both prices.` },
          { when: `x+(x+${k})=${T}`, error: 'relationships', say: `\`x + ${k}\` means “$${k} more”. The text says “${times(k)} as much”.` },
          { when: `x+${k}=${T}`, error: 'relationships', say: `This adds a price and a factor. The number ${k} is not an amount of dollars. It tells how many times the unit appears.` },
        ]),
        num(`Price of the ${c.a}, in dollars`, p, { unit: 'dollars', mistakes: [{ when: String(p * k), error: 'understanding', say: `This is the price of the ${c.b}.` }], check: { expr: `x+${k}*x`, equals: String(T), say: `If the ${c.a} costs {v}, then both together cost {r}. The text says ${T}.` } }),
      ],
      hints: ['Which numbers do you not know?', `One price is ${times(k)} the other. The two prices add to ${T}.`, `Draw 1 unit and ${k} units. Write \`x\` in each unit.`, `If \`x\` is the price of the ${c.a}, the ${c.b} costs \`${k}x\`.`, `The bars contain \`1 + ${k}\` units with the length \`x\`. Together they are ${T}. Say this with an equation.`],
      hintVisual: bars([[c.a, unit('x')], [c.b, ...units(Math.min(k, 9), 'x')]], `$${T}`),
      solution: [`Let \`x\` be ${c.A}. The ${c.b} costs \`${k}x\`.`, `Both together: \`x + ${k}x = ${T}\`.`, `One \`x\` and ${k} more \`x\` are ${k + 1} \`x\`: \`${k + 1}x = ${T}\`, so \`x = ${p}\`.`, `Look back: \`${p} + ${k} \\cdot ${p} = ${T}\`.`],
    }
  }),

  family('tot.symbols', 4, ['symbolic'], (r) => {
    const x = r.int(4, 15), form = r.pick([1, 2, 3])
    const [a, b, c] = [r.int(2, 6), r.int(2, 5), r.int(1, 4)]
    const total = form === 1 ? 1 + a : form === 2 ? a + b : a + b + c
    const left = form === 1 ? `x + ${a}x` : form === 2 ? `${a}x + ${b}x` : `${a}x + ${b}x + ${c === 1 ? '' : c}x`
    const T = total * x
    return {
      context: 'Symbols only', params: { x, a, b, c, T }, domain: 'Any number.', prompt: `Solve the equation.\n\n\`${left} = ${T}\``,
      parts: [
        expr('Write the left side with a single term', `${total}x`, { form: 'simplified', mistakes: [
          { when: `${form === 1 ? a : total + 1}x`, error: 'symbols', say: 'Count the `x` terms again. A plain `x` counts as `1x`.' },
          { when: form === 3 ? `${a * b * c}x` : form === 2 ? `${a * b}x` : 'x*x', error: 'symbols', say: 'You multiplied. The terms are added: count how many `x` there are together.' }] }),
        num('`x =`', x, { mistakes: [{ when: String(T - total), error: 'symbols', say: `\`${total}x\` means ${total} times \`x\`. Undo a multiplication with a division, not with a subtraction.` }], check: { expr: left, equals: String(T), say: `Substitute your value: the left side becomes {r}. The right side is ${T}.` } }),
      ],
      hints: ['What does `x` count for when no number stands before it?', 'Every term on the left is a number of equal units.', 'Imagine one bar with all the `x` units side by side.', `The left side has ${total} units: \`${total}x = ${T}\`.`, `Divide both sides by ${total}.`],
      solution: [`Combine: \`${left} = ${total}x\`.`, `\`${total}x = ${T}\`, so \`x = ${T} \\div ${total} = ${x}\`.`, `Substitute to verify: the left side is ${T}.`],
    }
  }),

  family('tot.general', 8, ['generalisation', 'symbolic'], () => ({
    context: 'Any total, any factor', params: {}, domain: '`T > 0` and `k ≥ 1`. For a smaller `k`, `x` is the more expensive object.',
    prompt: 'Two objects cost `T` together. One costs `k` times as much as the other, and `k` is at least 1. Find a formula for the cheaper price, and justify it.',
    parts: [
      expr('Cheaper price', 'T/(k+1)', { like: { T: 80, k: 3 }, mistakes: [
        { when: 'T/k', error: 'generalisation', say: 'Test it: with `T = 80` and `k = 3` the units are 1 and 3. How many units does the total contain?' },
        { when: 'T/k+1', error: 'symbols', say: 'Only `k` is in the denominator here. The whole sum `k + 1` must divide `T`. Use parentheses.' },
        { when: 'k*T/(k+1)', error: 'understanding', say: 'This is the more expensive object.' }] }),
      explain('Why does the formula contain `k + 1` and not `k`?', ['I name what one unit represents.', 'I count the units of both objects.', 'I say what the formula gives when `k = 1`, and why this makes sense.'], 'Let one unit be the cheaper price. The cheaper object is 1 unit and the other is k units, so the total T contains k + 1 units. One unit is T divided by k + 1. When k = 1, both objects cost the same, and the formula gives T/2, which is half of the total.', ['unit|units|part|parts']),
    ],
    hints: ['Solve it first with `T = 80` and `k = 3`. Then with `T = 80` and `k = 4`.', 'What stays the same in your calculations? What changes?', 'Draw 1 unit and `k` units.', 'The total contains `1 + k` units.', '`(1 + k)x = T`'],
    hintVisual: bars([['cheaper', unit('x')], ['other', unit('x'), unit('x'), ghost(2, '…'), unit('x')]], 'T'),
    solution: ['Let `x` be the cheaper price. Then `x + kx = T`.', 'By the distributive law, `(1 + k)x = T`.', 'Divide by `k + 1`, which is not zero because `k ≥ 1`: `x = \\frac{T}{k + 1}`.', 'Test: `T = 80` and `k = 3` give 20. The other price is 60, and `20 + 60 = 80`.'],
  }), { follow: 'gen.share', heuristics: ['Test a small case', 'Generalize a solved case'] }),

  family('avm.sort', 5, ['translation'], (r) => {
    const n = r.int(4, 9), m = r.pick([2, 3, 5]), many = times(m)
    return {
      context: 'Five sentences about money', params: { n, m }, domain: MONEY,
      prompt: `Anna has \`a\` dollars. Each sentence describes a different person. Write an expression for each amount.`,
      parts: [
        expr(`John has $${n} more than Anna.`, `a+${n}`, { mistakes: [{ when: `${n}a`, error: 'relationships', say: `This is “${n} times as much”. The sentence gives a difference.` }] }),
        expr(`Luis has ${times(n)} as much money as Anna.`, `${n}a`, { mistakes: [{ when: `a+${n}`, error: 'relationships', say: `This is “$${n} more”. The sentence gives a factor.` }] }),
        expr(`Marta has $${n} less than Anna.`, `a-${n}`, { mistakes: [{ when: `${n}-a`, error: 'relationships', say: 'The order is reversed. Start from Anna’s amount.' }] }),
        expr(`Omar has 1/${n} of Anna’s money.`, `a/${n}`, { mistakes: [{ when: `a-1/${n}`, error: 'relationships', say: 'A fraction **of** an amount is a multiplication or a division, not a subtraction.' }] }),
        expr(`Sofia has ${many} Anna’s money, plus $${n}.`, `${m}a+${n}`, { mistakes: [{ when: `${m}(a+${n})`, error: 'relationships', say: `This multiplies the $${n} too. The sentence adds $${n} once, after the multiplication.` }] }),
      ],
      hints: ['For each sentence, suppose that Anna has $100. What does the other person have?', 'Decide first: does the sentence compare by a difference or by a factor?', 'For a difference, draw an extra piece. For a factor, draw equal units.', '“More” and “less” move the amount. “Times” and “of” scale the amount.', `If Anna has $100, then John has $${100 + n} and Luis has $${100 * n}. Which operation produced each number?`],
      solution: [`Differences: \`a + ${n}\` and \`a - ${n}\`.`, `Factors: \`${n}a\` and \`\\frac{a}{${n}}\`.`, `Both: \`${m}a + ${n}\`.`, `The same number ${n} appears in every sentence. Its role changes: an amount of dollars, or a number of times.`],
    }
  }),

  family('avm.pair', 5, ['independent', 'translation'], (r) => {
    const k = r.pick([4, 6, 8]), m = r.int(4, 12), T = 2 * (k + 1) * m
    const add = (T - k) / 2
    const [A, B] = r.pick([['The tablet', 'the case'], ['The sensor', 'the battery'], ['The textbook', 'the pen']] as const)
    return {
      context: 'Two almost identical problems', params: { k, T }, domain: MONEY,
      prompt: `Two shops sell the same kind of set for $${T}.\n\n**Shop 1:** ${A} costs **$${k} more** than ${B}.\n\n**Shop 2:** ${A} costs **${k} times as much** as ${B}.\n\nFind the price of ${B} in each shop.`,
      parts: [
        num('Shop 1, in dollars', `(${T}-${k})/2`, { unit: 'dollars', mistakes: [{ when: String(2 * m), error: 'relationships', say: `This value uses ${k} as a factor. In shop 1, the ${k} is a difference in dollars.` }, { when: String(T - k), error: 'relationships', say: `Then the other item would cost $${k}, and the difference would not be $${k}.` }], check: { expr: `x+x+${k}`, equals: String(T), say: `If it costs {v}, the set costs {r}. The set costs ${T}.` } }),
        num('Shop 2, in dollars', 2 * m, { unit: 'dollars', mistakes: [{ when: `(${T}-${k})/2`, error: 'relationships', say: `This value uses ${k} as a difference. In shop 2, the ${k} is a factor.` }, { when: `${T}/${k}`, error: 'relationships', say: `The set contains ${k} units and one more unit.` }], check: { expr: `x+${k}*x`, equals: String(T), say: `If it costs {v}, the set costs {r}. The set costs ${T}.` } }),
      ],
      hints: ['In which shop is the number an amount of dollars?', 'Shop 1 gives a difference. Shop 2 gives a factor.', 'Draw both models. One has an extra piece. The other has only equal units.', `Shop 1: \`x + (x + ${k}) = ${T}\`. Shop 2: \`x + ${k}x = ${T}\`.`, `Shop 1: remove the extra piece, \`${T} - ${k}\`. Shop 2: count ${k + 1} units.`],
      hintVisual: bars([['shop 1', unit('x', 3)], ['', unit('x', 3), extra(1, String(k))]], `$${T}`),
      solution: [`Shop 1: \`2x + ${k} = ${T}\`, so \`x = ${add}\`.`, `Shop 2: \`${k + 1}x = ${T}\`, so \`x = ${2 * m}\`.`, 'The numbers are identical. The structure is different, so the answers are different.'],
    }
  }, { heuristics: ['Compare two structures'] }),

  family('avm.anchor', 6, ['formulation', 'independent'], () => ({
    context: 'The bat and the ball, changed', params: { k: 100, T: 110 }, domain: MONEY,
    prompt: 'A bat costs **100 times as much** as a ball. Together they cost $110. How much does the ball cost? Give an exact fraction, or round to two decimal places.',
    parts: [
      model([
        { define: 'the price of the ball, in dollars', equation: 'x+100x=110' },
        { define: 'the price of the bat, in dollars', equation: 'x+x/100=110' },
        { define: 'the ball', say: 'A ball is not a number. Which measurable quantity of the ball do you mean?' },
      ], [
        { when: 'x+(x+100)=110', error: 'relationships', say: 'This is the famous version: “$100 more”. Here the bat costs 100 **times** as much.' },
        { when: '100x=110', error: 'quantities', say: 'This says that the bat alone costs $110.' },
        { when: 'x+100=110', error: 'relationships', say: 'Here the bat costs exactly $100. But $100 is not in the text. The 100 counts how many balls the bat is worth.' },
      ]),
      num('Price of the ball, in dollars', '110/101', { unit: 'dollars', round: 2, mistakes: [
        { when: '10', error: 'relationships', say: 'Then the bat would cost $1,000. The number 100 is a factor, not a price.' },
        { when: '5', error: 'relationships', say: 'This answers the version with “$100 more”. Here the bat costs 100 times as much: $500.' },
        { when: '1.1', error: 'quantities', say: 'You divided by 100. If the ball costs $1.10, the bat costs $110, and nothing remains for the ball.' },
      ], check: { expr: 'x+100*x', equals: '110', say: 'If the ball costs {v}, both together cost {r}. The text says 110.' } }),
    ],
    hints: ['Is 100 a price, a difference, or a number of times?', 'The bat is worth 100 balls. How many balls is the whole purchase worth?', 'Imagine one unit for the ball and 100 equal units for the bat.', 'Let `x` be the price of the ball. The bat costs `100x`.', 'Together there are `101x`.'],
    hintVisual: bars([['ball', unit('x', 0.4)], ['bat', unit('x', 0.4), ghost(5, '100 units in total'), unit('x', 0.4)]], '$110'),
    solution: ['Let `x` be the price of the ball, in dollars. The bat costs `100x`.', 'Together: `x + 100x = 110`, so `101x = 110`.', '`x = \\frac{110}{101} ≈ 1.09`. The ball costs about $1.09 and the bat about $108.91.', 'Look back: `1.09 \\cdot 100 ≈ 108.91` within rounding, and the sum is $110. An answer that is not a whole number is normal.'],
  }), { follow: 'tot.model' }),

  family('avm.flaw', 5, ['independent'], (r) => {
    const k = r.pick([3, 4, 5]), p = r.int(6, 15), T = p * (k + 1)
    return {
      context: 'Check this reasoning', params: { k, p, T }, domain: WHOLE,
      prompt: `Problem: “A long treatment lasts ${times(k)} as long as a short one. Both together last ${T} hours.” Select the first incorrect step.`,
      parts: [
        { kind: 'find-error', label: 'First incorrect step', wrong: 1, error: 'relationships', why: `Right. “${times(k)} as long” is \`${k}x\`. The expression \`x + ${k}\` means “${k} hours longer”.`, steps: [
          'Let `x` be the duration of the short treatment, in hours.', `The long treatment lasts \`x + ${k}\` hours.`, `Together: \`x + x + ${k} = ${T}\`.`, `\`2x = ${T - k}\`, so \`x = ${(T - k) / 2}\`.`] },
        num('Correct duration of the short treatment, in hours', p, { unit: 'hours', units: ['h'], check: { expr: `x+${k}*x`, equals: String(T), say: `If the short treatment lasts {v}, both last {r}. The text says ${T}.` } }),
      ],
      hints: ['Check that each step says the same thing as the text.', 'What does “times as long” become in symbols?', `Draw 1 unit and ${k} units. Compare the picture with step 2.`, `The model is \`x + ${k}x = ${T}\`.`, `\`${k + 1}x = ${T}\``],
      solution: [`Step 2 uses a difference in place of a factor.`, `Correct model: \`x + ${k}x = ${T}\`, so \`x = ${p}\`.`, `The later steps are calculated correctly, from a wrong model. Correct algebra cannot repair a wrong model.`],
    }
  }),

  family('avm.general', 8, ['generalisation', 'translation', 'transfer'], (r) => {
    const n = r.int(3, 12), T = (n + 1) * n * r.int(2, 4) * 2
    const c = r.pick([{ ctx: 'One number, two roles', a: 'a tool', A: 'The tool', b: 'its case', B: 'case' }, { ctx: 'A phone and a cable', a: 'a phone', A: 'The phone', b: 'its cable', B: 'cable' }, { ctx: 'A lamp and a bulb', a: 'a lamp', A: 'The lamp', b: 'its bulb', B: 'bulb' }])
    return {
      context: c.ctx, params: { n, T }, domain: `\`T ≥ ${n}\`, in dollars.`,
      prompt: `Together, ${c.a} and ${c.b} cost \`T\` dollars.\n\n**Shop A:** ${c.A} costs **$${n} more** than ${c.b}.\n\n**Shop B:** ${c.A} costs **${n} times as much** as ${c.b}.\n\nThe total and the number ${n} are the same in both shops.`,
      parts: [
        expr(`Price of the ${c.B} in shop A`, `(T-${n})/2`, { like: { T }, mistakes: [{ when: `T-${n}`, error: 'relationships', say: `Without the extra $${n}, two equal prices remain. This is both of them together.` }, { when: `T/2-${n}`, error: 'symbols', say: `Remove the extra $${n} from the total first. Then divide into two equal prices.` }, { when: `T/${n + 1}`, error: 'relationships', say: `This uses ${n} as a number of copies. In shop A it is an amount of dollars.` }] }),
        expr(`Price of the ${c.B} in shop B`, `T/${n + 1}`, { like: { T }, mistakes: [{ when: `T/${n}`, error: 'quantities', say: `The total contains ${n} copies and one more: the smaller price itself.` }, { when: `(T-${n})/2`, error: 'relationships', say: `This uses ${n} as an amount of dollars. In shop B it counts copies.` }] }),
        { kind: 'choice', label: `\`T\` becomes twice as large, and ${n} does not change. In which shop does the smaller price also become exactly twice as large?`, options: [
          { text: 'In both shops.', error: 'generalisation', say: `Test it with T = ${T} and T = ${2 * T}. In shop A, the extra piece does not grow with the total.` },
          { text: 'Only in shop A.', error: 'relationships', say: `In shop A the extra piece stays $${n}. So the equal parts receive more than twice as much.` },
          { text: 'Only in shop B.', correct: true, say: `Correct. In shop B the total is ${n + 1} equal units, so every unit grows with the total. In shop A, a fixed piece does not grow.` }] }],
      hints: [`Ask “${n} what?” for each shop.`, `In shop A, ${n} is one extra piece. In shop B, ${n} is a number of copies.`, 'Draw both shops with bars of the same total length.', `Shop A: two equal pieces and $${n}. Shop B: ${n + 1} equal pieces.`, `Try the total $${T} in both shops. Then write the same steps with \`T\`.`],
      solution: [`Shop A: \`x + (x + ${n}) = T\`, so \`x = \\frac{T - ${n}}{2}\`.`, `Shop B: \`x + ${n}x = T\`, so \`x = \\frac{T}{${n + 1}}\`.`, `For \`T = ${T}\`: \`${(T - n) / 2}\` and \`${T / (n + 1)}\`. The number ${n} is the same. Its role is different.`],
    }
  }, { heuristics: ['Compare two structures', 'Generalize a solved case'] }),

  family('avm.symbols', 5, ['symbolic'], (r) => {
    const n = r.pick([2, 4, 6, 8]), m = 2 * r.int(3, 9), T = (n + 1) * m, j = r.int(1, 2), c = (n + 1) * j
    return {
      context: 'Three equations, one total', params: { n, T, c }, domain: 'Numbers greater than zero.', prompt: `The total is always ${T}. Before you solve, say what each number counts.\n\n**A:** \`x + (x + ${n}) = ${T}\`\n\n**B:** \`x + ${n}x = ${T}\`\n\n**C:** \`x + (${n}x + ${c}) = ${T}\``,
      parts: [
        num('A: `x =`', (T - n) / 2, { mistakes: [{ when: String(m), error: 'relationships', say: `In A, the ${n} is added. It is one extra piece, not a number of \`x\`.` }], check: { expr: `x+x+${n}`, equals: String(T), say: `With {v}, the left side of A is {r}. It must be ${T}.` } }),
        num('B: `x =`', m, { mistakes: [{ when: `(${T}-${n})/2`, error: 'relationships', say: `In B, the ${n} multiplies \`x\`. It counts equal units.` }, { when: `${T}/${n}`, error: 'quantities', say: `The left side has ${n} units and one more unit.` }], check: { expr: `x+${n}*x`, equals: String(T), say: `With {v}, the left side of B is {r}. It must be ${T}.` } }),
        num('C: `x =`', m - j, { mistakes: [{ when: `${T}/${n + 1}-${c}`, error: 'symbols', say: `You divided first. But ${c} is not a part of every unit. Remove it from the total first.` }], check: { expr: `x+${n}*x+${c}`, equals: String(T), say: `With {v}, the left side of C is {r}. It must be ${T}.` } })],
      hints: ['In which equations is there an extra piece? In which are there more than two units?', 'Count the units and the extra pieces on each left side.', 'Draw one pair of bars for each equation. Use the same total length.', `A has 2 units and an extra ${n}. B has ${n + 1} units. C has ${n + 1} units and an extra ${c}.`, 'First remove the extra piece from the total. Then divide by the number of units.'],
      solution: [`A: \`2x = ${T - n}\`, so \`x = ${(T - n) / 2}\`.`, `B: \`${n + 1}x = ${T}\`, so \`x = ${m}\`.`, `C: \`${n + 1}x = ${T - c}\`, so \`x = ${m - j}\`.`, 'C joins the two structures: units from B, and an extra piece as in A.'],
    }
  }, { heuristics: ['Compare two structures'] }),

  family('mix.plus', 6, ['formulation', 'independent'], (r) => {
    const k = r.int(2, 5), c = r.int(3, 18), s = r.int(8, 30), T = (k + 1) * s + c
    const w = r.pick([
      { ctx: 'Two wallets', p: `Peter has ${times(k)} as much money as Anna, plus $${c}. Together they have $${T}.`, a: 'Anna’s amount, in dollars', b: 'Peter’s amount, in dollars', bad: 'Anna', u: 'dollars', q: 'Anna’s amount' },
      { ctx: 'Two datasets', p: `Dataset B has ${times(k)} as many records as dataset A, plus ${c} records. Together they have ${T} records.`, a: 'the number of records in A', b: 'the number of records in B', bad: 'dataset A', u: 'records', q: 'Records in A' },
      { ctx: 'Two infusions', p: `The second infusion is ${times(k)} the first, plus ${c} mL. Together they are ${T} mL.`, a: 'the volume of the first infusion, in mL', b: 'the volume of the second infusion, in mL', bad: 'the first infusion', u: 'mL', q: 'Volume of the first infusion' },
    ])
    return {
      context: w.ctx, params: { k, c, s, T }, domain: WHOLE, prompt: `${w.p} Construct a model and solve it.`,
      parts: [
        model([
          { define: w.a, equation: `x+(${k}x+${c})=${T}` },
          { define: w.bad, say: 'Name a number: what do you count or measure, and in which unit?' },
          { define: w.b, equation: `x+(x-${c})/${k}=${T}` },
        ], [
          { when: `x+${k}(x+${c})=${T}`, error: 'relationships', say: `Your parentheses also multiply the ${c}. The text multiplies first, and adds ${c} once.` },
          { when: `${k}x+${c}=${T}`, error: 'quantities', say: 'This is only the larger amount. The total contains both.' },
          { when: `x+${k}x=${T}`, error: 'relationships', say: `The extra ${c} is missing from the model.` },
          { when: `x+${k}x-${c}=${T}`, error: 'relationships', say: `The larger amount has ${c} **more** than ${times(k)} the smaller one.` },
        ]),
        num(`${w.q} (the smaller amount)`, s, { unit: w.u, mistakes: [{ when: String(k * s + c), error: 'understanding', say: 'This is the larger amount.' }, { when: `${T}/${k + 1}-${c}`, error: 'symbols', say: `You divided first. The extra ${c} belongs to the total before the division. Remove it first.` }], check: { expr: `x+${k}*x+${c}`, equals: String(T), say: `If the smaller amount is {v}, both together make {r}. The text says ${T}.` } }),
      ],
      hints: ['Which amount is described by means of the other one?', `The larger amount is ${k} equal units and an extra piece of ${c}.`, 'Draw the units first. Then add the extra piece.', `If the smaller amount is \`x\`, the larger is \`${k}x + ${c}\`.`, `Add the two amounts. The sum is ${T}. To solve, remove the extra piece from both sides first.`],
      hintVisual: bars([['smaller', unit('x', 2)], ['larger', ...units(k).map((u) => ({ ...u, w: 2 })), extra(1, String(c))]], String(T)),
      solution: [`Let \`x\` be ${w.a}. The other amount is \`${k}x + ${c}\`.`, `\`x + ${k}x + ${c} = ${T}\`, so \`${k + 1}x = ${T - c}\`.`, `\`x = ${s}\`. The larger amount is \`${k} \\cdot ${s} + ${c} = ${k * s + c}\`.`, `Look back: \`${s} + ${k * s + c} = ${T}\`.`],
    }
  }),

  family('mix.minus', 6, ['independent', 'visual'], (r) => {
    const k = r.int(2, 5), s = r.int(12, 30), c = r.int(3, 11), T = (k + 1) * s - c
    return {
      context: 'Two study groups', params: { k, c, s, T }, domain: WHOLE,
      prompt: `The control group has ${c} people **fewer** than ${times(k)} the pilot group. Together the groups have ${T} people. How many people are in each group?`,
      parts: [
        num('Pilot group', s, { units: ['people'], mistakes: [{ when: `(${T}-${c})/${k + 1}`, error: 'relationships', say: `You removed ${c} from the total. But the control group already lacks these ${c} people. What must you do to get complete units?` }], check: { expr: `x+${k}*x-${c}`, equals: String(T), say: `If the pilot group has {v} people, both groups have {r}. The text says ${T}.` } }),
        num('Control group', k * s - c, { units: ['people'], mistakes: [{ when: String(k * s), error: 'relationships', say: `This is exactly ${times(k)} the pilot group. The control group has ${c} fewer.` }] }),
      ],
      hints: ['Which group is described by means of the other?', `The control group is a little short of ${k} complete units.`, `Draw ${k} units and mark the missing piece of ${c}.`, `If you lend the control group ${c} people, the total has ${k + 1} complete units.`, `\`${T} + ${c} = ${T + c}\``],
      hintVisual: bars([['pilot', unit('x', 2)], ['control', ...units(k - 1).map((u) => ({ ...u, w: 2 })), unit('', 1.4), ghost(0.6, `−${c}`)]], String(T)),
      solution: [`Add the missing ${c}: \`${T} + ${c} = ${T + c}\`. This is ${k + 1} complete units.`, `One unit: \`${T + c} \\div ${k + 1} = ${s}\`. This is the pilot group.`, `Control group: \`${k} \\cdot ${s} - ${c} = ${k * s - c}\`.`, `Look back: \`${s} + ${k * s - c} = ${T}\`.`],
    }
  }, { heuristics: ['Make complete units', 'Draw a diagram'] }),

  family('gap.posts', 5, ['visual', 'heuristic'], (r) => {
    const g = r.int(4, 12), n = r.int(7, 15)
    const c = r.pick([
      { ctx: 'Path lights', p: `A path of ${g * (n - 1)} m has a light at each end and lights every ${g} m between them.`, q: 'How many lights are there?' },
      { ctx: 'Blood tests', p: `A patient has a blood test now and then one every ${g} hours. The last test is exactly ${g * (n - 1)} hours after the first.`, q: 'How many tests are there?' },
      { ctx: 'Electrodes', p: `Electrodes sit in a straight line, ${g} mm apart. The first and the last are ${g * (n - 1)} mm apart.`, q: 'How many electrodes are there?' },
    ])
    return {
      context: c.ctx, params: { g, n }, domain: WHOLE, prompt: `${c.p} ${c.q}`,
      parts: [num(c.q, n, { mistakes: [
        { when: String(n - 1), error: 'relationships', say: `This counts the gaps. Test a small case: one gap of ${g} has something at both ends. How many objects is that?` },
        { when: String(n + 1), error: 'relationships', say: 'You added one too many. Draw a case with 2 gaps and count the objects.' }] })],
      hints: ['Does the division count objects or spaces?', 'Between two neighbors there is one gap.', 'Draw 1 gap, then 2 gaps, then 3 gaps. Count the objects each time.', `There are \`${g * (n - 1)} \\div ${g} = ${n - 1}\` gaps.`, 'With both ends occupied, there is one object more than there are gaps.'],
      hintVisual: { kind: 'line', min: 0, max: 3 * g, marks: [0, 1, 2, 3].map((i) => ({ at: i * g, label: String(i + 1) })), jumps: [0, 1, 2].map((i) => ({ from: i * g, to: (i + 1) * g, label: String(g) })) },
      solution: [`Gaps: \`${g * (n - 1)} \\div ${g} = ${n - 1}\`.`, `Each gap adds one object, and the first object needs no gap: \`${n - 1} + 1 = ${n}\`.`, 'On a closed ring, the numbers of gaps and objects are equal. The shape of the situation decides, not the division.'],
    }
  }, { heuristics: ['Test a small case', 'Draw a diagram'] }),

  family('gap.remainder', 5, ['independent', 'translation'], (r) => {
    const s = r.int(6, 14), q = r.int(5, 12), m = r.int(1, s - 1), T = s * q + m
    return {
      context: 'One division, three questions', params: { s, q, m, T }, domain: WHOLE,
      prompt: `A courier must move ${T} sample boxes. A van holds ${s} boxes. The courier fills the van before each trip while enough boxes remain.`,
      parts: [
        num('How many trips are necessary to move all the boxes?', q + 1, { units: ['trips'], mistakes: [{ when: String(q), error: 'understanding', say: `After ${q} trips, ${m} ${m === 1 ? 'box remains' : 'boxes remain'} on the floor.` }] }),
        num('How many trips use a completely full van?', q, { units: ['trips'], mistakes: [{ when: String(q + 1), error: 'understanding', say: 'The last van is not full.' }] }),
        num('How many boxes does the last trip carry?', m, { units: ['boxes', 'box'], mistakes: [{ when: String(s - m), error: 'understanding', say: 'This is the number of empty places in the last van.' }] }),
      ],
      hints: ['What does each question count?', `${T} is a number of complete groups of ${s}, and a remainder.`, 'Draw full vans, and one van that is not full.', `\`${T} = ${s} \\cdot ? + \\text{rest}\``, `Count the boxes in full vans: ${s}, ${2 * s}, ${3 * s}, … Stop before you pass ${T}.`],
      solution: [`\`${T} = ${s} \\cdot ${q} + ${m}\`.`, `Full trips: ${q}. Boxes in the last trip: ${m}. Trips in total: ${q + 1}.`, 'The calculation is the same for all three questions. The situation decides what to do with the remainder.'],
    }
  }),

  family('gap.identity', 8, ['generalisation'], () => ({
    context: 'Division with a remainder', params: {}, domain: 'Whole numbers with `d ≥ 1` and `0 ≤ r < d`.',
    prompt: 'You divide `N` objects into groups of `d`. You get `q` complete groups, and `r` objects remain.',
    parts: [
      expr('Write `N` with the other three letters', 'd*q+r', { like: { d: 5, q: 4, r: 3 }, mistakes: [{ when: 'd*(q+r)', error: 'symbols', say: 'The objects that remain do not form complete groups. Do not multiply `r`.' }, { when: 'd+q+r', error: 'relationships', say: '`q` groups of `d` objects are a product.' }] }),
      explain('Why must `r` be smaller than `d`?', ['I say what happens if `r` is equal to `d` or larger.', 'I connect this to the word “complete”.'], 'If r were d or more, I could take d of the remaining objects and make another complete group. Then q would not be the number of complete groups that I can make. So the process stops only when fewer than d objects remain.', ['group|groups']),
    ],
    hints: ['Try `N = 23` and `d = 5` first.', 'Every object is in a complete group, or it remains.', 'Draw `q` equal units and a shorter extra piece.', 'The complete groups contain `d \\cdot q` objects.', 'Add the objects that remain.'],
    hintVisual: bars([['N', unit('d', 2), unit('d', 2), ghost(1.5, '…'), unit('d', 2), extra(1, 'r')]], 'N'),
    solution: ['`N = dq + r`.', 'If `r ≥ d`, one more group is possible. So `r < d` at the end.', 'This statement is the base of divisibility in module 10.'],
  }), { follow: 'gap.remainder' }),
]
