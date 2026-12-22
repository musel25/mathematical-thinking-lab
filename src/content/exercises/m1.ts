import type { Template } from '../types'
import { bars, explain, expr, extra, family, ghost, known, model, MONEY, num, unit, WHOLE } from './kit'

export const module1: Template[] = [
  family('pw.missing', 1, ['numerical', 'translation'], (r) => {
    const c = r.pick([
      { ctx: 'Blood samples', whole: 'A freezer rack holds {w} blood samples.', a: '{a} of them are already analyzed', q: 'How many samples still wait for analysis?', la: 'analyzed', lb: 'waiting', u: 'samples' },
      { ctx: 'Disk space', whole: 'A disk stores {w} GB of data.', a: '{a} GB are images and the rest are text files', q: 'How many gigabytes are text files?', la: 'images', lb: 'text', u: 'GB' },
      { ctx: 'Evening shift', whole: 'A clinic saw {w} patients today.', a: '{a} came in the morning and the others came in the afternoon', q: 'How many patients came in the afternoon?', la: 'morning', lb: 'afternoon', u: 'patients' },
      { ctx: 'Train journey', whole: 'A train route is {w} km long.', a: 'The train has already covered {a} km', q: 'How many kilometers remain?', la: 'covered', lb: 'remaining', u: 'km' },
    ])
    const a = r.int(23, 88), b = r.int(17, 79), w = a + b
    const f = (s: string) => s.replace('{w}', String(w)).replace('{a}', String(a))
    return {
      context: c.ctx, params: { a, b, w }, domain: WHOLE,
      prompt: `${f(c.whole)} ${f(c.a)}. ${c.q}`,
      parts: [num(c.q, b, {
        unit: c.u,
        mistakes: [{ when: String(w + a), error: 'relationships', say: `You added the whole and one part. The ${c.la} amount is already inside the ${w}.` }],
        check: { expr: `x+${a}`, equals: String(w), say: `If this part is {v}, then the two parts make {r}. The whole is ${w}.` },
      })],
      hints: [
        `Which number describes everything together? Which number describes only a piece of it?`,
        `The whole is made of two parts: ${c.la} and ${c.lb}.`,
        `Draw one long bar for ${w}. Mark a piece of ${a} inside it.`,
        `Part plus part equals whole: \`${a} + ? = ${w}\`.`,
        `Start at ${w} and remove the part that you know: \`${w} - ${a}\`.`,
      ],
      hintVisual: bars([['whole', known(a, `${a} ${c.la}`), ghost(b, `? ${c.lb}`)]], String(w)),
      solution: [
        `The whole is ${w}. One part is ${a}. The other part is unknown.`,
        `Because \`${a} + ? = ${w}\`, the missing part is what remains: \`${w} - ${a} = ${b}\`.`,
        `Look back: \`${a} + ${b} = ${w}\`. The parts rebuild the whole.`,
      ],
    }
  }),

  family('pw.letters', 3, ['translation', 'generalisation'], (r) => {
    // One known part is sometimes a number, so that the learner reads each text again.
    const n = r.int(2, 9), [A, z] = [r.pick(['a', 'a', String(n)]), r.int(3, 7)], [x, y] = [A === 'a' ? r.int(3, 6) : n, r.int(2, 5)], a = `\`${A}\``
    const c = r.pick([
      { ctx: 'A dose in three portions', s: `A patient receives \`w\` mL of fluid in three portions. The first is ${a} mL and the second is \`b\` mL.`, q: 'the third portion, in mL' },
      { ctx: 'A working week', s: `A working week has \`w\` hours. Meetings take ${a} hours and email takes \`b\` hours. The rest is for research.`, q: 'the hours for research' },
      { ctx: 'A split file', s: `A file of \`w\` MB is split into three pieces. The first two have ${a} MB and \`b\` MB.`, q: 'the size of the third piece, in MB' },
      { ctx: 'A cable in three pieces', s: `A cable of \`w\` m is cut into three pieces. Two of them measure ${a} m and \`b\` m.`, q: 'the length of the last piece, in m' },
    ])
    return {
      context: c.ctx, params: { x, y, z }, domain: `\`w ≥ ${A} + b\`, because a part cannot be negative.`,
      prompt: `${c.s} Write an expression for ${c.q}.`,
      parts: [expr(`Expression for ${c.q}`, `w-${A}-b`, {
        like: { w: x + y + z, a: x, b: y },
        mistakes: [
          { when: `w-${A}+b`, error: 'symbols', say: `Your expression removes ${a} but adds \`b\` back. Both known parts must leave the whole. If you use parentheses, the minus sign applies to everything inside.` },
          { when: `${A}+b-w`, error: 'relationships', say: 'The order is reversed. Start from the whole and remove the known parts.' },
          { when: `w+${A}+b`, error: 'relationships', say: `The parts ${a} and \`b\` are already inside \`w\`. Do not add them again.` },
        ],
      })],
      hints: [
        'What does each letter measure? Which letter is the whole?',
        'Three parts together make `w`.',
        `Draw one bar of length \`w\`. Mark ${a} and \`b\` inside it. Look at what is left.`,
        `You can write \`${A} + b + ? = w\`.`,
        `Remove the first part from the whole: \`w - ${A}\`. One more part must go.`,
      ],
      hintVisual: bars([['whole', known(x, A), known(y, 'b'), ghost(z, '?')]], 'w'),
      solution: [
        `The whole is \`w\`, and \`${A} + b + \\text{third} = w\`.`,
        `Remove both known parts: \`w - ${A} - b\`. The form \`w - (${A} + b)\` says the same thing.`,
        `Test with numbers: if the parts are ${x}, ${y} and ${z}, the whole is ${x + y + z}, and \`${x + y + z} - ${x} - ${y} = ${z}\`.`,
      ],
    }
  }),

  family('pw.why', 8, ['generalisation'], () => ({
    context: 'One picture, three equations', params: {}, domain: 'Any three amounts where two parts make one whole.',
    prompt: 'A whole `w` is made of two parts, `a` and `b`, so `a + b = w`. Someone says: “Addition and subtraction are two separate topics.” Use the picture to argue against this.',
    visual: bars([['whole', known(5, 'a'), known(3, 'b')]], 'w'),
    parts: [
      expr('Write `a` with the other two letters', 'w-b', { mistakes: [{ when: 'b-w', error: 'relationships', say: 'This gives a negative amount when the whole is larger than the part. Start from the whole.' }] }),
      explain('Explain why one picture justifies both an addition and two subtractions.', [
        'I say what `w`, `a` and `b` mean in the picture.',
        'I say why removing one part leaves the other part.',
        'My argument does not depend on particular numbers.',
      ], 'The whole bar w is the two parts a and b joined end to end, which is the statement a + b = w. If I cut b off the end, only a remains, so w − b = a. If I cut a off, b remains, so w − a = b. All three equations describe the same bar. I did not use any particular lengths, so this holds for every pair of parts.', ['whole|w', 'part|parts']),
    ],
    hints: ['What do you see when you cover part `b` with your hand?', 'Joining two parts and removing one part are opposite actions on the same bar.', 'Look at the bar and point to each letter in turn.', 'Begin with: “The bar `w` is made of…”', 'Removing `b` from `w` leaves exactly `a`.'],
    solution: ['Joining gives `a + b = w`.', 'Removing one part leaves the other: `w - b = a` and `w - a = b`.', 'The three equations are one relationship, seen from three positions of the unknown.'],
  }), { follow: 'pw.letters' }),

  family('cmp.language', 2, ['numerical', 'translation'], (r) => {
    const c = r.pick([
      { ctx: 'Two savings accounts', A: 'Ana', B: 'Bruno', has: 'has', q: 'How much does Bruno have?', pre: '$', u: 'dollars', short: 'dollar' },
      { ctx: 'Two heart rates', A: 'After the run, Ana', B: 'Bruno', has: 'has a pulse of', q: 'What is Bruno’s pulse?', pre: '', u: 'beats per minute', short: 'bpm' },
      { ctx: 'Two reaction times', A: 'Ana', B: 'Bruno', has: 'reacts in', q: 'How many milliseconds does Bruno need?', pre: '', u: 'milliseconds', short: 'ms' },
    ])
    const more = r.pick([true, false])
    const d = r.int(12, 38), b = r.int(85, 160), a = more ? b + d : b - d
    const word = more ? 'more' : c.ctx === 'Two savings accounts' ? 'less' : 'fewer'
    return {
      context: c.ctx, params: { a, b, d }, domain: WHOLE,
      prompt: `${c.A} ${c.has} ${c.pre}${a}${c.pre ? '' : ` ${c.u}`}. That is ${c.pre}${d} ${word} than Bruno. ${c.q}`,
      parts: [num(c.q, b, {
        unit: c.u, units: [c.short],
        mistakes: [{ when: String(more ? a + d : a - d), error: 'relationships', say: `The word “${word}” describes Ana, not Bruno. Read the sentence again: who has the larger amount?` }],
        check: { expr: more ? `x+${d}` : `x-${d}`, equals: String(a), say: `If Bruno has {v}, then ${d} ${word} than that is {r}. Ana has ${a}.` },
      })],
      hints: [
        'Before you calculate, decide: who has the larger amount?',
        `“${d} ${word} than Bruno” compares Ana with Bruno. Bruno is the reference.`,
        'Draw one bar for each person. Decide which bar is longer, and mark the difference.',
        more ? `Bruno’s amount plus ${d} equals Ana’s amount.` : `Bruno’s amount minus ${d} equals Ana’s amount.`,
        more ? `Remove the difference from Ana’s amount: \`${a} - ${d}\`.` : `Add the difference to Ana’s amount: \`${a} + ${d}\`.`,
      ],
      hintVisual: more ? bars([['Ana', unit('same as Bruno', 6), extra(2, String(d))], ['Bruno', unit('?', 6)]], undefined, `Ana’s complete bar is ${a}.`) : bars([['Ana', known(6, String(a))], ['Bruno', known(6, 'same as Ana'), extra(2, String(d))]]),
      solution: [
        `Ana has ${d} ${word} than Bruno, so ${more ? 'Ana' : 'Bruno'} has the larger amount.`,
        more ? `Bruno has \`${a} - ${d} = ${b}\`.` : `Bruno has \`${a} + ${d} = ${b}\`.`,
        `Look back: ${d} ${word} than ${b} is ${a}. The word “${word}” does not decide the operation. The relationship decides it.`,
      ],
    }
  }),

  family('cmp.bars', 2, ['visual'], (r) => {
    const d = r.int(3, 9)
    const c = r.pick([
      { ctx: 'Two shelves', A: 'Upper shelf', B: 'Lower shelf', s: `The lower shelf has ${d} more boxes than the upper shelf.` },
      { ctx: 'Two teams', A: 'Night team', B: 'Day team', s: `The day team has ${d} more nurses than the night team.` },
    ])
    return {
      context: c.ctx, params: { d }, domain: WHOLE,
      prompt: `${c.s} You do not know either amount. Build a bar model. Let one unit be the smaller amount.`,
      parts: [{ kind: 'bars', label: 'Build the two bars', rows: [
        { label: c.A, units: 1, extra: 0, why: 'This is the smaller amount. Use it as one unit, with nothing extra.' },
        { label: c.B, units: 1, extra: d, why: `This amount equals the smaller amount plus ${d}. Repeat the same unit once, then add the extra. Two units would say “twice as many”.` },
      ] }],
      hints: ['Which amount is smaller?', 'The larger amount contains the smaller amount, and something extra.', 'Give the first bar one unit. The second bar starts with an equal unit.', `The extra piece is worth ${d}.`, 'First bar: 1 unit and 0 extra.'],
      solution: [`The smaller amount is one unit.`, `The larger amount is one equal unit and an extra piece of ${d}.`, 'The picture shows the difference as an extra piece. Its length does not depend on the unit.'],
    }
  }),

  family('cmp.flaw', 5, ['independent', 'translation'], (r) => {
    const a = r.int(35, 80), d = r.int(8, 25)
    const w = r.pick([
      { ctx: 'A confident calculation', A: 'Lab A', B: 'Lab B', v: 'processed', o: 'samples' },
      { ctx: 'Two reading lists', A: 'Course A', B: 'Course B', v: 'uses', o: 'articles' },
      { ctx: 'Two night shifts', A: 'Clinic A', B: 'Clinic B', v: 'treated', o: 'patients' },
    ])
    return {
    context: w.ctx, params: { a, d }, domain: WHOLE,
    prompt: `Problem: “${w.A} ${w.v} ${a} ${w.o}. This is ${d} fewer than ${w.B}. What is the total for both?” Read this solution. Select the first incorrect step.`,
    parts: [
      { kind: 'find-error', label: 'First incorrect step', wrong: 1, error: 'relationships', why: `Right. “${d} fewer than ${w.B}” makes ${w.B} the larger amount. The solver reacted to the word “fewer” and subtracted.`, steps: [
        `The amount for ${w.A} is ${a}.`, `The word “fewer” means subtraction, so the amount for ${w.B} is \`${a} - ${d} = ${a - d}\`.`, `Together they have \`${a} + ${a - d}\`.`, `The total is \`${2 * a - d}\` ${w.o}.`] },
      num('Correct total', 2 * a + d, { unit: w.o, mistakes: [{ when: String(2 * a - d), error: 'relationships', say: `This is the total from the flawed solution. ${w.B} must have the larger amount.` }, { when: String(a + d), error: 'understanding', say: `This is the amount for ${w.B} alone. The question asks for both together.` }] }),
    ],
    hints: [`Which amount is larger: ${w.A} or ${w.B}?`, 'Compare each step with the sentence, not with a keyword.', `Draw the bar for ${w.A} shorter than the bar for ${w.B} by ${d}.`, `The amount for ${w.B} is \`${a} + ${d}\`.`, `Calculate \`${a} + ${d}\`. Then add the amount for ${w.A}.`],
    hintVisual: bars([[w.A, known(a, String(a))], [w.B, known(a, String(a)), extra(d, String(d))]]),
    solution: [`${w.A} has fewer ${w.o}, so the amount for ${w.B} is \`${a} + ${d} = ${a + d}\`.`, `Together: \`${a} + ${a + d} = ${2 * a + d}\`.`, 'Keywords describe one side of a comparison. A picture shows both sides.'],
    }
  }),

  family('sd.solve', 6, ['independent', 'visual'], (r) => {
    const s = r.int(14, 60), d = r.int(4, 22), T = 2 * s + d
    const c = r.pick([
      { ctx: 'Two shifts', p: `Two shifts treated ${T} patients in total. The day shift treated ${d} more patients than the night shift.`, S: 'Night shift', L: 'Day shift', u: 'patients' },
      { ctx: 'A cut cable', p: `A cable of ${T} cm is cut into two pieces. One piece is ${d} cm longer than the other.`, S: 'Shorter piece', L: 'Longer piece', u: 'cm' },
      { ctx: 'Two reagents', p: `Two reagents together cost $${T}. The enzyme costs $${d} more than the buffer.`, S: 'Buffer', L: 'Enzyme', u: 'dollars' },
    ])
    return {
      context: c.ctx, params: { s, d, T }, domain: WHOLE, prompt: `${c.p} Find both amounts.`,
      parts: [
        num(c.S, s, { unit: c.u, mistakes: [
          ...(s !== d ? [{ when: String(T - d), error: 'relationships' as const, say: `If one amount is ${T - d}, the other is ${d}. Then the difference is not ${d}. The difference is the gap between the amounts. It is not one of the amounts.` }] : []),
          { when: `${T}/2-${d}`, error: 'relationships', say: `You split the total equally and then moved the whole difference from one side. That creates a gap of ${2 * d}, because the other side also changes.` },
          { when: `${T}/2`, error: 'relationships', say: 'This would make the two amounts equal. The problem says that they differ.' },
        ], check: { expr: `x+x+${d}`, equals: String(T), say: `If the smaller amount is {v}, the larger is ${d} more, and together they make {r}. The problem says ${T}.` } }),
        num(c.L, s + d, { unit: c.u, check: { expr: `x+x-${d}`, equals: String(T), say: `If the larger amount is {v}, the smaller is ${d} less, and together they make {r}. The problem says ${T}.` } }),
      ],
      hints: [
        'What do you know about the two amounts together? What do you know about them compared?',
        `If the amounts were equal, the problem would be easy. What prevents that?`,
        'Draw two bars. Make them equal except for one extra piece.',
        `Without the extra ${d}, the two equal bars would total \`${T} - ${d}\`.`,
        `\`${T} - ${d} = ${T - d}\`. This is two equal amounts.`,
      ],
      hintVisual: bars([[c.S, unit('?', 4)], [c.L, unit('?', 4), extra(1.5, String(d))]], String(T)),
      solution: [
        `Remove the extra ${d} from the total: \`${T} - ${d} = ${T - d}\`. Now both amounts are equal.`,
        `Each equal amount is \`${T - d} \\div 2 = ${s}\`. This is the smaller amount.`,
        `The larger amount is \`${s} + ${d} = ${s + d}\`.`,
        `Look back: \`${s} + ${s + d} = ${T}\`, and the difference is ${d}.`,
      ],
    }
  }, { heuristics: ['Make the parts equal', 'Draw a diagram'] }),

  family('sd.model', 3, ['formulation', 'translation'], (r) => {
    const s = r.int(11, 45), d = r.int(5, 24), T = 2 * s + d
    const c = r.pick([
      { ctx: 'Two code files', p: `Two files have ${T} lines in total. The second file has ${d} lines more than the first.`, a: 'the number of lines in the first file', b: 'the number of lines in the second file', bad: 'the first file' },
      { ctx: 'Two muscles', p: `Two muscle samples weigh ${T} g together. The second weighs ${d} g more than the first.`, a: 'the mass of the first sample, in grams', b: 'the mass of the second sample, in grams', bad: 'the first sample' },
    ])
    return {
      context: c.ctx, params: { s, d, T }, domain: WHOLE, prompt: `${c.p} Write an equation that you could solve to find the amounts. Do not solve it yet.`,
      parts: [model([
        { define: c.bad, say: `${c.bad[0]!.toUpperCase()}${c.bad.slice(1)} is a thing, not a number. What do you measure about it, and in which unit?` },
        { define: c.a, equation: `x+(x+${d})=${T}` },
        { define: c.b, equation: `x+(x-${d})=${T}` },
      ], [
        { when: `x+${d}=${T}`, error: 'quantities', say: `This adds one amount and the difference. The total contains both amounts. Where is the second one?` },
        { when: `x+${d}x=${T}`, error: 'relationships', say: `\`${d}x\` means ${d} times as much. The text says ${d} more.` },
      ])],
      hints: ['Which quantities are unknown?', 'Two relationships are given: a total and a difference.', 'Draw two bars. Write `x` in the bar that you choose as the unit.', 'If `x` is the first amount, describe the second amount with `x`.', `The second amount is \`x + ${d}\`. Now use the total.`],
      hintVisual: bars([['first', unit('x', 4)], ['second', unit('x', 4), extra(1.5, String(d))]], String(T)),
      solution: [`Let \`x\` be ${c.a}. Then the second amount is \`x + ${d}\`.`, `Both together are ${T}: \`x + (x + ${d}) = ${T}\`.`, `If you let \`x\` be the second amount, the equation is \`x + (x - ${d}) = ${T}\`. Both models are valid. The definition of \`x\` decides.`],
    }
  }),

  family('sd.symbols', 4, ['symbolic'], (r) => {
    const x = r.int(4, 40), d = r.int(3, 25), T = 2 * x + d
    return {
      context: 'Symbols only', params: { x, d, T }, domain: 'Any number.', prompt: `Solve without a story.\n\n\`x + (x + ${d}) = ${T}\``,
      parts: [
        expr('Write the left side with one term in `x`', `2x+${d}`, { form: 'simplified', mistakes: [{ when: `2x+${2 * d}`, error: 'symbols', say: `The block \`x + ${d}\` appears once. So ${d} appears once.` }, { when: `x^2+${d}`, error: 'symbols', say: '`x + x` is two copies of `x`. The expression `x^2` is `x` times `x`.' }] }),
        num('`x =`', x, { mistakes: [{ when: `${T}/2`, error: 'symbols', say: `Remove ${d} from both sides before you divide by 2.` }, { when: `(${T}+${d})/2`, error: 'symbols', say: `You added ${d}. To undo “+ ${d}”, subtract it from both sides.` }, { when: String(T - d), error: 'understanding', say: 'This is the value of two `x`.' }], check: { expr: `x+x+${d}`, equals: String(T), say: `With {v}, the left side is {r}. The right side is ${T}.` } })],
      hints: ['How many times does `x` appear on the left side?', 'The parentheses only group an addition here. You can remove them.', 'Draw two equal bars, and one extra piece on the second bar.', `The extra piece is ${d}. Remove it from both sides.`, 'Two equal bars remain. Divide both sides by 2.'],
      hintVisual: bars([['x', unit('x', 4)], [`x + ${d}`, unit('x', 4), extra(1.5, String(d))]], String(T)),
      solution: [`\`2x + ${d} = ${T}\``, `Subtract ${d} from both sides: \`2x = ${T - d}\`.`, `Divide both sides by 2: \`x = ${x}\`.`, `Check: \`${x} + ${x + d} = ${T}\`.`],
    }
  }),

  family('sd.general', 8, ['generalisation', 'symbolic'], () => ({
    context: 'Every sum and difference', params: {}, domain: '`S ≥ D ≥ 0`.',
    prompt: 'Two amounts have the sum `S` and the difference `D`. Find an expression for the smaller amount that works for every `S` and `D`. Then find the larger amount.',
    parts: [
      expr('Smaller amount', '(S-D)/2', { like: { S: 50, D: 10 }, mistakes: [
        { when: 'S/2-D', error: 'generalisation', say: 'Test it with `S = 10` and `D = 2`. Your expression gives 3 and the other amount is then 7. The difference is 4, not 2.' },
        { when: 'S-D/2', error: 'symbols', say: 'Only `D` is divided by 2 here. The whole difference `S - D` must be divided. Use parentheses.' },
        { when: '(S+D)/2', error: 'relationships', say: 'This is the larger amount. Which one do you get after you remove the extra piece?' }] }),
      expr('Larger amount', '(S+D)/2', { like: { S: 50, D: 10 }, mistakes: [{ when: 'S/2+D', error: 'generalisation', say: 'Test it with `S = 10` and `D = 2`. The larger amount would be 7 and the smaller 3. The difference is 4, not 2.' }] }),
      explain('Explain why your first expression divides by 2.', ['I say what `S - D` represents.', 'I say why two equal amounts remain.', 'I tested the expression with at least one pair of numbers.'], 'S − D is the total after the extra piece is removed. What remains is two amounts that are both equal to the smaller one. Dividing by 2 gives one of them. For S = 10 and D = 2, this gives 4 and 6, whose sum is 10 and whose difference is 2.', ['equal|same', 'extra|difference|s - d|s − d']),
    ],
    hints: ['How did you solve this with numbers?', 'Remove the difference from the sum. What do you have?', 'Draw two bars with an extra piece `D`, and the total `S`.', 'Two times the smaller amount equals `S - D`.', 'Divide all of `S - D` by 2.'],
    hintVisual: bars([['smaller', unit('?', 4)], ['larger', unit('?', 4), extra(2, 'D')]], 'S'),
    solution: ['Without the extra piece, the total is `S - D`. It holds two equal amounts.', 'Smaller: `(S - D) \\div 2`. Larger: `(S - D) \\div 2 + D = (S + D) \\div 2`.', 'Check: the sum is `S` and the difference is `D`.'],
  }), { follow: 'sd.model', heuristics: ['Generalize a solved case'] }),

  family('sd.batball', 5, ['independent', 'heuristic'], () => ({
    context: 'A famous trap', params: { T: 110, d: 100 }, domain: MONEY,
    prompt: 'A bat and a ball cost $110 together. The bat costs **$100 more** than the ball. Read this solution and select the first incorrect step.',
    parts: [
      { kind: 'find-error', label: 'First incorrect step', wrong: 1, error: 'relationships', why: 'Right. If the bat costs $100 and the ball costs $10, the bat costs only $90 more. The solver used the difference as the price.', steps: [
        'The two prices add to `110`.', 'The bat costs `100`.', 'The ball costs `110 - 100 = 10`.', 'Check: `100 + 10 = 110`. The answer is confirmed.'] },
      num('Correct price of the ball, in dollars', 5, { unit: 'dollars', mistakes: [{ when: '10', error: 'verification', say: 'With $10, the bat would cost $110 and the total would be $120. The check in the solution used only one of the two conditions.' }] }),
    ],
    hints: ['How many conditions does the problem state?', 'A correct answer must satisfy the total and the difference.', 'Draw the ball as one unit. Draw the bat as one equal unit and an extra 100.', 'Two equal units and 100 make 110.', 'Two units are `110 - 100 = 10`.'],
    hintVisual: bars([['ball', unit('?', 1)], ['bat', unit('?', 1), extra(6, '100')]], '110'),
    solution: ['“$100 more” is a difference. It is not the price of the bat.', 'Two equal units: `110 - 100 = 10`. The ball costs $5 and the bat costs $105.', 'Look back at **both** conditions: `105 + 5 = 110` and `105 - 5 = 100`.'],
  }), { follow: 'sd.solve' }),

  family('chg.start', 4, ['numerical', 'symbolic'], (r) => {
    const s = r.int(30, 90), a = r.int(12, 45), b = r.int(8, 29), e = s + a - b
    const c = r.pick([
      { ctx: 'A pharmacy shelf', p: `A pharmacy received ${a} boxes and then sold ${b} boxes. Now it has ${e} boxes. How many boxes did it have at the start?`, u: 'boxes' },
      { ctx: 'A cell culture', p: `A researcher added ${a} mL of medium to a flask and later removed ${b} mL. The flask now holds ${e} mL. What was the volume at the start?`, u: 'mL' },
      { ctx: 'An elevator', p: `At one floor, ${a} kg of equipment enters an elevator. At the next floor, ${b} kg leaves. The load is now ${e} kg. What was the load before?`, u: 'kg' },
    ])
    return {
      context: c.ctx, params: { s, a, b, e }, domain: WHOLE, prompt: c.p,
      parts: [num('Amount at the start', s, { unit: c.u, mistakes: [
        { when: String(e + a - b), error: 'understanding', say: `You repeated the changes from ${e}. But ${e} is the end of the story. The question asks for the beginning.` },
        { when: String(e - a - b), error: 'relationships', say: `One change increased the amount and one decreased it. Undo each change with its own opposite.` },
        { when: String(e + a + b), error: 'relationships', say: `One change increased the amount and one decreased it. Undo each change with its own opposite.` },
      ], check: { expr: `x+${a}-${b}`, equals: String(e), say: `If the start is {v}, the end is {r}. The end is ${e}.` } })],
      hints: ['Where in the story is the unknown: at the start, in the middle, or at the end?', `The amount went up by ${a}, and then down by ${b}.`, 'Draw the story from left to right with arrows. Leave the first box empty.', `\`? + ${a} - ${b} = ${e}\``, `Undo the last change first: \`${e} + ${b}\`.`],
      hintVisual: { kind: 'table', head: ['start', 'first change', 'second change', 'end'], rows: [['?', `+ ${a}`, `− ${b}`, String(e)]] },
      solution: [`The story is \`? + ${a} - ${b} = ${e}\`.`, `Go back from the end. Undo “− ${b}”: \`${e} + ${b} = ${e + b}\`.`, `Undo “+ ${a}”: \`${e + b} - ${a} = ${s}\`.`, `Look back: \`${s} + ${a} - ${b} = ${e}\`.`],
    }
  }, { heuristics: ['Work backward'] }),

  family('chg.symbols', 4, ['symbolic', 'generalisation'], (r) => {
    const x = r.int(10, 60), a = r.int(5, 30), b = r.int(3, 25), e = x + a - b
    return {
      context: 'Symbols only', params: { x, a, b, e }, domain: 'Any number.', prompt: `First solve \`x + ${a} - ${b} = ${e}\`. Then solve the same chain with letters: \`x + a - b = e\`.`,
      parts: [
        num('Value of `x`', x, { mistakes: [{ when: String(e + a - b), error: 'understanding', say: 'You repeated the changes. Undo them from the end.' }, { when: String(e - a - b), error: 'symbols', say: `The opposite of “− ${b}” is “+ ${b}”.` }], check: { expr: `x+${a}-${b}`, equals: String(e), say: `With {v}, the left side is {r}. It must be ${e}.` } }),
        expr('`x` in terms of `a`, `b` and `e`', 'e+b-a', { mistakes: [{ when: 'e+a-b', error: 'understanding', say: 'This repeats the changes. Undo each one with its opposite.' }, { when: 'e-a-b', error: 'symbols', say: 'The amount `b` was removed. To undo this, add it.' }] })],
      hints: ['Which change happened last?', 'Each change has an opposite change.', 'Write the chain with arrows from left to right. Then draw the arrows back.', `First undo “− ${b}”.`, 'After that, undo the addition. Do exactly the same steps with the letters.'],
      solution: [`Undo the subtraction: \`${e} + ${b} = ${e + b}\`. Undo the addition: \`${e + b} - ${a} = ${x}\`.`, 'With letters: `x = e + b - a`.', 'The letters keep the steps visible. The numbers hide them in a result.'],
    }
  }),

  family('chg.transfer', 6, ['independent', 'visual', 'transfer'], (r) => {
    const t = r.int(6, 25), b = r.int(20, 60), a = b + 2 * t
    const c = r.pick([
      { ctx: 'Two water tanks', p: `Tank A holds ${a} L and tank B holds ${b} L. How many liters must you pump from A to B so that both tanks hold the same amount?`, u: 'L' },
      { ctx: 'Two servers', p: `Server A runs ${a} jobs and server B runs ${b} jobs. How many jobs must move from A to B so that both servers run the same number?`, u: 'jobs' },
      { ctx: 'Two wards', p: `Ward A has ${a} patients and ward B has ${b}. How many patients must move from A to B so that both wards have the same number?`, u: 'patients' },
    ])
    return {
      context: c.ctx, params: { a, b, t }, domain: WHOLE, prompt: c.p,
      parts: [num('Amount to move', t, { unit: c.u, mistakes: [
        { when: String(2 * t), error: 'relationships', say: `If you move the whole difference of ${2 * t}, then A has ${b} and B has ${a}. The amounts only change places. Each transfer changes both sides.` },
        { when: String(b + t), error: 'understanding', say: 'This is the final amount on each side. The question asks how much moves.' },
      ], check: { expr: `${a}-x-(${b}+x)`, equals: '0', say: `After you move {v}, the difference between the two sides is {r}. It must be 0.` } })],
      hints: ['What changes when one unit moves? Look at both sides.', 'One unit leaves A and enters B. The gap closes by 2.', 'Draw two bars. Mark the part of A that is longer than B. Cut that part.', `The gap is \`${a} - ${b}\`.`, `The gap is ${2 * t}. Each unit that moves closes 2 of it.`],
      hintVisual: bars([['A', known(5, String(b)), extra(3, 'gap')], ['B', known(5, String(b))]]),
      solution: [`The gap is \`${a} - ${b} = ${2 * t}\`.`, `Each unit that moves makes A smaller by 1 and B larger by 1. The gap closes by 2.`, `So \`${2 * t} \\div 2 = ${t}\` must move.`, `Look back: \`${a} - ${t} = ${a - t}\` and \`${b} + ${t} = ${b + t}\`.`],
    }
  }, { heuristics: ['Draw a diagram', 'Test a small case'] }),

  family('rel.noise', 5, ['independent', 'translation'], (r) => {
    const n = r.int(12, 28), m = r.int(4, 9), h = r.int(7, 9), f = m + r.pick([-2, -1, 1, 2, 3]), left = r.int(15, 60), T = n * m + left
    const c = r.pick([
      { ctx: 'A vaccination day', p: `A clinic opens at ${h}:00 with ${T} doses. ${n} nurses work in ${f} rooms. Each nurse gives ${m} doses before noon. How many doses remain at noon?`, w: 'nurses', u: 'doses', extra: 'rooms', red: `${h}:00 and the number of rooms` },
      { ctx: 'A print job', p: `At ${h}:00 a printer has ${T} sheets. An office with ${f} floors sends ${n} documents. Each document uses ${m} sheets. How many sheets remain?`, w: 'documents', u: 'sheets', extra: 'floors', red: `${h}:00 and the number of floors` },
    ])
    return {
      context: c.ctx, params: { n, m, h, f, left, T }, domain: WHOLE, prompt: c.p,
      parts: [num('Amount that remains', left, { units: [c.u], mistakes: [
        { when: String(n * m), error: 'understanding', say: 'This is the amount that was used. The question asks what remains.' },
        { when: String(T - n - m), error: 'relationships', say: `The ${n} ${c.w} each use ${m}. That makes groups, not two separate subtractions.` },
        { when: String(T - n), error: 'quantities', say: `You subtracted the number of ${c.w}. Each one uses ${m}, not 1.` },
        { when: String(T - n * f), error: 'quantities', say: `You used the number of ${c.extra}. Ask what each of the ${n} ${c.w} uses.` },
      ], check: { expr: `x+${n * m}`, equals: String(T), say: `If {v} remain, then the start and the use do not match: {r} instead of ${T}.` } }),
        { kind: 'choice', label: `Suppose that there are ${f + 4} ${c.extra} and not ${f}. Every other fact stays the same. Does your answer change?`, options: [
          { text: 'Yes, because the text gives this number.', error: 'quantities', say: 'A text can give numbers that do nothing. Calculate again with the new number. Where would you use it?' },
          { text: `No. The number of ${c.extra} is not relevant.`, correct: true, say: 'Correct. This is the test for relevance: change the fact and look at the answer.' }] }],
      hints: ['Say the question again in your own words. What would the answer count?', `Which numbers does the answer depend on? Cross out the others.`, `Make a list: start, use, remainder.`, `The use is ${n} groups of ${m}.`, `The use is \`${n} \\times ${m} = ${n * m}\`.`],
      solution: [`Not needed: ${c.red}. The answer would not change without them.`, `Used: \`${n} \\times ${m} = ${n * m}\`.`, `Remaining: \`${T} - ${n * m} = ${left}\`.`],
    }
  }),

  family('rel.missing', 5, ['independent', 'heuristic'], (r) => {
    const T = r.int(8, 20) * 10
    const c = r.pick([
      { ctx: 'Two suppliers', p: `Two suppliers deliver ${T} kits in total. The first supplier is older than the second.`, u: ['kits'], q: 'the number of kits from each supplier', fact: 'The first supplier delivered 20 kits more than the second.' },
      { ctx: 'Two rooms', p: `Two rooms have a total area of ${T} m². The first room has a higher ceiling.`, u: ['m²', 'm2'], q: 'the area of each room', fact: 'The first room is 20 m² larger than the second.' },
    ])
    const same = T / 2
    const options = [
      { text: `Each one is ${same}.`, error: 'understanding' as const, say: `Nothing in the text says that the two amounts are equal. ${same} and ${same} is one possibility among many.` },
      { text: `You cannot decide. For example, the fact “${c.fact}” would be enough.`, correct: true, say: `Correct. Many pairs have the sum ${T}. A second independent relationship fixes one pair.` },
      { text: `You cannot decide. For example, the fact “Half of the total is ${same}” would be enough.`, error: 'relationships' as const, say: `That fact already follows from the total ${T}. It adds no new information.` },
    ]
    return {
      context: c.ctx, params: { T }, domain: WHOLE, prompt: `${c.p} You must find ${c.q}. What can you conclude?`,
      parts: [
        { kind: 'choice', label: 'Your conclusion', options },
        num('Suppose that the useful fact is true. What is the larger amount?', T / 2 + 10, { units: c.u, mistakes: [{ when: String(T / 2 - 10), error: 'understanding', say: 'This is the smaller amount.' }, { when: String(T / 2 + 20), error: 'relationships', say: 'Then the smaller amount is 20 below the half, and the gap is 40.' }] }),
      ],
      hints: ['Try to invent two different answers that both agree with the text.', 'How many independent relationships do you have for two unknown amounts?', `Write a table of pairs with the sum ${T}.`, 'A useful fact must exclude most of the pairs.', `With a difference of 20: remove 20 from ${T} and split the rest.`],
      hintVisual: { kind: 'table', head: ['first', 'second', 'sum'], rows: [[String(same), String(same), String(T)], [String(same + 30), String(same - 30), String(T)], ['…', '…', String(T)]] },
      solution: ['One relationship between two unknown amounts leaves many possibilities.', 'A new and independent relationship is necessary. A fact that follows from the total does not help.', `With the difference 20: \`(${T} - 20) \\div 2 = ${T / 2 - 10}\` and \`${T / 2 - 10} + 20 = ${T / 2 + 10}\`.`],
    }
  }, { heuristics: ['Test possibilities'] }),

  family('list.boxes', 5, ['heuristic', 'independent'], (r) => {
    const [p, q] = r.pick([[3, 5], [4, 7], [3, 7], [5, 6], [4, 9]] as const)
    const T = p * r.int(q, q + 4) + q * r.int(1, 3)
    const answer = Array.from({ length: Math.floor(T / q) + 1 }, (_, i) => i).filter((i) => (T - i * q) % p === 0)
    const c = r.pick([
      { ctx: 'Packing vials', s: `Vials come in boxes of ${p} and boxes of ${q}. You need exactly ${T} vials.`, q: `boxes of ${q}` },
      { ctx: 'Filling time', s: `You must fill exactly ${T} minutes with tasks of ${p} minutes and tasks of ${q} minutes.`, q: `tasks of ${q} minutes` },
    ])
    return {
      context: c.ctx, params: { p, q, T }, domain: 'Whole numbers, zero included.',
      prompt: `${c.s} Find every possible number of ${c.q}.`,
      parts: [{ kind: 'set', label: `All possible numbers of ${c.q}. Separate them with commas.`, answer, rule: `the rest of ${T} must be a multiple of ${p}.` }],
      hints: ['What does one complete solution look like?', `Once you choose the number of ${c.q}, the rest is decided.`, 'Make a table. Use one row for each choice: 0, 1, 2, …', `For each choice \`n\`, calculate \`${T} - ${q}n\` and ask if ${p} divides it.`, `Start with 0: is ${T} a multiple of ${p}?`],
      hintVisual: { kind: 'table', head: [`${c.q}`, 'rest', `multiple of ${p}?`], rows: [0, 1, 2].map((i) => [String(i), String(T - q * i), (T - q * i) % p ? 'no' : 'yes']) },
      solution: [`Search on the larger size, because it has fewer cases: 0 to ${Math.floor(T / q)}.`, `For each case, the rest \`${T} - ${q}n\` must be a multiple of ${p}.`, `The cases that work are ${answer.join(', ')}.`, answer.length > 1 ? `Notice the step of ${p} between solutions. If you add ${p} of the size ${q}, you can remove ${q} of the size ${p}.` : 'The ordered search proves that no other case exists.'],
    }
  }, { heuristics: ['List systematically', 'Look for a pattern'] }),

  family('list.symbols', 5, ['heuristic', 'symbolic'], (r) => {
    const [p, q] = r.pick([[2, 5], [3, 5], [2, 7], [3, 7], [4, 7], [3, 4], [5, 6]] as const)
    const T = p * r.int(1, 5) + q * r.int(1, 4)
    const all = Array.from({ length: Math.floor(T / q) + 1 }, (_, b) => b).filter((b) => (T - b * q) % p === 0)
    return {
      context: 'Symbols only', params: { p, q, T }, domain: 'Whole numbers, zero included.',
      prompt: `The letters \`a\` and \`b\` are whole numbers, and zero is allowed. Find every pair with\n\n\`${p}a + ${q}b = ${T}\``,
      parts: [
        { kind: 'set', label: 'All possible values of `b`. Separate them with commas.', answer: all, rule: `\`${T} - ${q}b\` must be a multiple of ${p}, and it must not be negative.` },
        num('Value of `a` for the smallest `b`', (T - all[0]! * q) / p, { check: { expr: `${p}*x`, equals: String(T - all[0]! * q), say: `With {v}, \`${p}a\` is {r}. What must \`${q}b\` be, so that the sum is ${T}? Is this possible with a whole \`b\`, and is there a pair with a smaller \`b\`?` } })],
      hints: ['Choose one letter. When you know its value, is the other letter still free?', `Change \`b\`, because its coefficient ${q} is larger. This gives fewer cases.`, 'Make a table with the columns `b`, rest and `a`.', `For each \`b\`, the rest is \`${T} - ${q}b\`. Divide it by ${p}.`, 'Stop only when the rest is negative. A case that fails does not end the list.'],
      hintVisual: { kind: 'table', head: ['b', 'rest', 'a'], rows: [0, 1].map((b) => [String(b), String(T - q * b), '?']) },
      solution: [`The rest \`${T} - ${q}b\` is not negative for \`b\` from 0 to ${Math.floor(T / q)}.`, `It is a multiple of ${p} for \`b\` = ${all.join(', ')}.`, `The pairs are ${all.map((b) => `\`a = ${(T - b * q) / p}, b = ${b}\``).join(' and ')}.`, 'The ordered list proves that no other pair exists.'],
    }
  }, { heuristics: ['List systematically'] }),

  family('list.pairs', 4, ['heuristic', 'numerical'], (r) => {
    const n = r.int(5, 9)
    const c = r.pick([
      { ctx: 'Drug interactions', s: `A study tests ${n} drugs. It must test every pair of drugs once.`, q: 'How many pairs are there?' },
      { ctx: 'Handshakes', s: `${n} people meet. Each person shakes hands once with every other person.`, q: 'How many handshakes happen?' },
      { ctx: 'Network links', s: `${n} computers are connected. Each pair has one direct cable.`, q: 'How many cables are there?' },
    ])
    const ans = (n * (n - 1)) / 2
    return {
      context: c.ctx, params: { n }, domain: WHOLE, prompt: `${c.s} ${c.q}`,
      parts: [num(c.q, ans, { mistakes: [
        { when: String(n * (n - 1)), error: 'relationships', say: 'You counted every pair twice: A with B, and B with A.' },
        { when: String(n * n), error: 'relationships', say: 'This includes each one with itself, and it counts every pair twice.' },
        { when: String(ans + n), error: 'quantities', say: 'The first one has fewer partners than the full number, because nobody is paired with themselves.' },
      ] })],
      hints: ['Give each one a letter. What does one pair look like?', 'How can you list pairs so that you never write the same pair twice?', 'List all pairs with A. Then list the new pairs with B. Continue.', `A has ${n - 1} partners. B has ${n - 2} new partners.`, `The total starts \`${n - 1} + ${n - 2} + …\``],
      solution: [`A has ${n - 1} partners. B has ${n - 2} partners that are not yet listed. Continue down to 1.`, `\`${Array.from({ length: n - 1 }, (_, i) => n - 1 - i).join(' + ')} = ${ans}\`.`, `Second way: ${n} times ${n - 1} counts each pair twice, so \`${n} \\cdot ${n - 1} \\div 2 = ${ans}\`. Two methods agree.`],
    }
  }, { heuristics: ['List systematically', 'Compare two strategies'] }),
]
