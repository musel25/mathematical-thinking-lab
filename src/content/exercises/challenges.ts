import type { Template } from '../types'
import { bars, explain, expr, extra, family, num, unit, units, WHOLE } from './kit'

export const challenges: Template[] = [
  family('mix.three', 9, ['independent', 'heuristic', 'transfer', 'formulation'], (r) => {
    const s = r.int(12, 40), k = r.pick([2, 3]), c = r.int(2, 12) * 2, T = 2 * (k + 1) * s + c
    return {
      context: 'Three shares', params: { s, k, c, T }, domain: 'Amounts of money, zero or greater.', prompt: `Three people share $${T}. The second person has ${k === 2 ? 'twice' : 'three times'} as much as the first. The third person has $${c} more than the first two together. How much does each person have?`,
      parts: [
        { kind: 'system', label: 'State the relationships. Write one equation on each line. You can use one, two or three letters.', unknowns: { a: 'first person', b: 'second person', c: 'third person' }, equations: [`b=${k}a`, `c=a+b+${c}`, `a+b+c=${T}`] },
        num('First person, in dollars', s, { check: { expr: `x+${k}*x+x+${k}*x+${c}`, equals: String(T), say: `If the first person has {v}, the three amounts add to {r}. The text says ${T}.` } }), num('Second person, in dollars', k * s), num('Third person, in dollars', (k + 1) * s + c)],
      hints: ['Which person can describe the other two?', `The first two together are ${k + 1} equal units.`, 'Draw the third bar below the first two, joined together.', `Third person: ${k + 1} units and $${c}.`, `All together: ${2 * (k + 1)} units and $${c} are $${T}.`],
      hintVisual: bars([['first', unit('a')], ['second', ...units(k, 'a')], ['third', ...units(k + 1, 'a'), extra(0.6, String(c))]], `$${T}`),
      solution: [`Let \`a\` be the amount of the first person, in dollars. The second has \`${k}a\`. The third has \`${k + 1}a + ${c}\`.`, `\`${2 * (k + 1)}a + ${c} = ${T}\`, so \`a = ${s}\`.`, `The amounts are $${s}, $${k * s} and $${(k + 1) * s + c}. Their sum is $${T}.`],
    }
  }, { challenge: true, heuristics: ['Express everything with one unit'] }),

  family('avm.suppose', 9, ['heuristic', 'independent', 'transfer'], (r) => {
    const big = r.int(4, 14), small = r.int(5, 16), n = big + small, T = 24 * big + 6 * small
    return {
      context: 'Two kinds of plates', params: { big, small, n, T }, domain: WHOLE, prompt: `A laboratory uses plates with 6 wells and plates with 24 wells. There are ${n} plates on the bench, with ${T} wells in total. How many plates of each kind are there?`,
      parts: [
        num('Plates with 24 wells', big, { mistakes: [{ when: String(small), error: 'understanding', say: 'This is the number of plates with 6 wells.' }], check: { expr: `24*x+6*(${n}-x)`, equals: String(T), say: `With {v} large plates and the rest small, there are {r} wells. The text says ${T}.` } }),
        num('Plates with 6 wells', small, { check: { expr: `6*x+24*(${n}-x)`, equals: String(T), say: `With {v} small plates and the rest large, there are {r} wells. The text says ${T}.` } })],
      hints: ['What would the total be if all the plates were of the same kind?', 'If you exchange one small plate for a large plate, the number of plates does not change.', 'Start a table: 0 large plates, 1 large plate, 2 large plates.', `If all ${n} plates are small, there are \`${6 * n}\` wells.`, `\`${T} - ${6 * n} = ${T - 6 * n}\` wells are missing. Each exchange adds 18.`],
      hintVisual: { kind: 'table', head: ['large', 'small', 'wells'], rows: [0, 1, 2].map((i) => [String(i), String(n - i), String(24 * i + 6 * (n - i))]) },
      solution: [`Suppose that all plates are small: \`6 \\cdot ${n} = ${6 * n}\` wells.`, `The difference to the real number is \`${T - 6 * n}\`.`, `Each exchange adds \`24 - 6 = 18\` wells. So \`${T - 6 * n} \\div 18 = ${big}\` plates are large.`, `The other ${small} plates are small. A false supposition is a useful tool when you can measure its error.`],
    }
  }, { challenge: true, heuristics: ['Make a supposition', 'Construct a table'] }),

  family('tot.replace', 9, ['heuristic', 'independent', 'visual'], (r) => {
    const p = r.int(3, 9), k = r.pick([2, 3, 4]), a = r.int(2, 4), b = r.int(2, 5), T = a * k * p + b * p
    return {
      context: 'Folders and pens', params: { p, k, a, b, T }, domain: 'Prices greater than zero.', prompt: `${a} folders and ${b} pens cost $${T}. One folder costs as much as ${k} pens. Find the price of one pen and of one folder.`,
      parts: [
        num('Pen, in dollars', p, { mistakes: [{ when: `${T}/${a + b}`, error: 'relationships', say: 'You divided by the number of objects. But the objects do not all cost the same.' }], check: { expr: `${a}*${k}*x+${b}*x`, equals: String(T), say: `If a pen costs {v}, the purchase costs {r}. The text says ${T}.` } }),
        num('Folder, in dollars', k * p)],
      hints: ['Can you change the purchase so that it contains only one kind of object?', `Each folder can be replaced by ${k} pens of the same total price.`, `Draw each folder as ${k} equal units.`, `${a} folders are worth ${a * k} pens.`, `The purchase is worth ${a * k + b} pens.`],
      solution: [`Replace the folders: \`${a} \\cdot ${k} = ${a * k}\` pens.`, `\`${a * k} + ${b} = ${a * k + b}\` pens cost $${T}. One pen costs $${p}.`, `One folder costs $${k * p}. Check: \`${a} \\cdot ${k * p} + ${b} \\cdot ${p} = ${T}\`.`],
    }
  }, { challenge: true, heuristics: ['Replace one object with another'] }),

  family('inv.gates', 9, ['heuristic', 'independent'], (r) => {
    const e = r.int(1, 9), g = r.pick([3, 4])
    let s = e
    for (let i = 0; i < g; i++) s = 2 * (s + 1)
    const chain = Array.from({ length: g }, (_, i) => { let v = e; for (let j = 0; j <= i; j++) v = 2 * (v + 1); return v })
    return {
      context: 'The checkpoints', params: { e, g, s }, domain: WHOLE, prompt: `A courier carries samples through ${g} checkpoints. At each checkpoint, half of the samples stay there for tests. Then one more sample is lost. After the last checkpoint, the courier has ${e} ${e === 1 ? 'sample' : 'samples'}. How many samples were there at the start?`,
      parts: [num('Samples at the start', s, { mistakes: [{ when: String((e + 1) * 2), error: 'understanding', say: 'You went back through one checkpoint. Continue.' }, { when: `${e}*2^${g}+${g}`, error: 'relationships', say: 'The lost samples are also doubled when you go back through earlier checkpoints.' }] })],
      hints: ['Which number in the story do you know for certain?', 'Two things happen at each checkpoint. In which order?', 'Draw the checkpoints from left to right. Fill the values from the right.', `Before the last loss there were \`${e} + 1\`.`, `Before the last checkpoint there were \`2 \\cdot (${e} + 1) = ${2 * (e + 1)}\`.`],
      solution: [`Go back: add 1, then double.`, `The values are ${[e, ...chain].join(' → ')}.`, `At the start there were ${s} samples. Go forward once to verify.`],
    }
  }, { challenge: true, heuristics: ['Work backward'] }),

  family('gen.odd', 9, ['generalisation', 'heuristic', 'visual'], (r) => {
    const m = r.int(15, 40)
    return {
      context: 'Sums of odd numbers', params: { m }, domain: '`n ≥ 1`, a whole number.', prompt: `Calculate \`1\`, \`1 + 3\`, \`1 + 3 + 5\` and \`1 + 3 + 5 + 7\`. What do you notice?`,
      parts: [
        expr('Sum of the first `n` odd numbers', 'n^2', { mistakes: [{ when: '2n-1', error: 'understanding', say: 'This is the last odd number that you add. The question asks for the sum.' }, { when: '2n', error: 'generalisation', say: 'This works for `n = 2` only. Test it with `n = 3`.' }] }),
        num(`Sum of the first ${m} odd numbers`, m * m),
        explain('A pattern in four cases is not a proof. Use a picture of squares to explain why it continues.', ['I describe how to go from one square to the next larger square.', 'I say how many small squares the new border has.', 'I connect the border with the next odd number.'], 'Take a square with side n, made of small tiles. To make a square with side n + 1, I add a border along two sides: n tiles on the right, n tiles on top and 1 in the corner. That is 2n + 1 tiles, which is exactly the next odd number. So each odd number turns one square into the next one. We start with 1, a square with side 1, so the sum of the first n odd numbers is always n².', ['border|side|corner|row|layer'])],
      hints: ['Write the four results in a row. Do you know these numbers?', 'Each result is a number times itself.', 'Draw 1 tile. Add 3 tiles around it to make a square. Then add 5.', 'The square with side `n` has `n` rows. How many tiles does each row have?', 'The border from side `n` to side `n + 1` has `2n + 1` tiles.'],
      hintVisual: { kind: 'table', head: ['n', '1', '2', '3', '4'], rows: [['sum', '1', '4', '9', '16']] },
      solution: ['The sums are 1, 4, 9, 16: the squares.', 'A square with side `n` becomes a square with side `n + 1` when you add `n + n + 1 = 2n + 1` tiles. This is the next odd number.', `So the sum is \`n^2\`. For ${m}: ${m * m}.`],
    }
  }, { challenge: true, heuristics: ['Look for a pattern', 'Draw a diagram', 'Prove the pattern'] }),

  family('ord.board', 9, ['heuristic', 'generalisation', 'independent'], (r) => {
    const n = r.int(6, 12), d = r.pick([1, 2]), S = (n * (n + 1)) / 2
    return {
      context: 'The numbers on the board', params: { n, d }, domain: 'Integers.', prompt: `The numbers 1 to ${n} are on a board. In one move, you erase two numbers \`a\` and \`b\`, and you write \`a + b - ${d}\`. You repeat this until one number remains. Which number is it?`,
      parts: [
        num('Last number', S - d * (n - 1), { mistakes: [{ when: String(S), error: 'relationships', say: `This is the sum at the start. Each move makes the sum smaller by ${d}.` }, { when: String(S - d * n), error: 'quantities', say: `How many moves are necessary to go from ${n} numbers to 1 number?` }] }),
        explain('Why does the result not depend on your choices?', ['I name a quantity that changes in the same way in each move.', 'I say how many moves there are.'], `Look at the sum of all the numbers on the board. A move removes a and b and writes a + b − ${d}, so the sum always becomes smaller by exactly ${d}, whichever numbers I choose. Each move also removes one number, so there are exactly ${n - 1} moves. The last number is the final sum, so it is always the same.`, ['sum|total'])],
      hints: ['Try it with the numbers 1, 2 and 3. Choose different orders.', 'What happens to the sum of all the numbers in one move?', 'Make a table: move, numbers on the board, sum.', `Each move makes the sum smaller by ${d}.`, `There are \`${n} - 1\` moves.`],
      solution: [`The sum at the start is ${S}.`, `Each move changes the sum by \`-${d}\` and removes one number. There are ${n - 1} moves.`, `The last number is \`${S} - ${d} \\cdot ${n - 1} = ${S - d * (n - 1)}\`.`, 'A quantity that you can predict in every move is called an invariant argument. It is stronger than a list of cases.'],
    }
  }, { challenge: true, heuristics: ['Find an invariant', 'Test a small case'] }),

  family('gap.ring', 9, ['transfer', 'visual', 'independent'], (r) => {
    const g = r.int(3, 8), n = r.int(8, 16), k = r.int(3, 6)
    return {
      context: 'Sensors around a tank', params: { g, n, k }, domain: WHOLE, prompt: `Sensors stand around a circular tank with equal distances between neighbors. If you walk along the edge from the first sensor to sensor number ${k + 1}, you walk ${g * k} m. A complete round is ${g * n} m. How many sensors are there?`,
      parts: [
        num('Distance between neighbors, in m', g, { unit: 'm', mistakes: [{ when: `${g * k}/${k + 1}`, error: 'relationships', say: `From sensor 1 to sensor ${k + 1} there are fewer gaps than sensors. Draw them.` }] }),
        num('Number of sensors', n, { mistakes: [{ when: String(n + 1), error: 'relationships', say: 'You used the rule for a straight line. On a ring, the last gap leads back to the first sensor.' }] })],
      hints: [`How many gaps are there between sensor 1 and sensor ${k + 1}?`, 'A straight line and a ring count gaps in different ways.', 'Draw a ring with 3 points. Count the points and the gaps.', `${k} gaps are ${g * k} m.`, `Calculate the length of one gap. How many such gaps fit in ${g * n} m?`],
      solution: [`From sensor 1 to sensor ${k + 1} there are ${k} gaps, so one gap is \`${g * k} \\div ${k} = ${g}\` m.`, `The ring has \`${g * n} \\div ${g} = ${n}\` gaps.`, `On a ring, each gap belongs to one sensor. So there are ${n} sensors.`],
    }
  }, { challenge: true, heuristics: ['Draw a diagram', 'Test a small case'] }),

  family('mod.age', 9, ['formulation', 'independent', 'transfer'], (r) => {
    const x = r.int(4, 12), t = r.int(3, 9), k2 = 2, k1 = r.pick([3, 4])
    const child = t * (k2 - 1) / (k1 - k2)
    const c = Number.isInteger(child) ? child : t, parent = k1 * c
    const tt = (parent - k2 * c) / (k2 - 1)
    return {
      context: 'Two machines', params: { x, k1, c, tt }, domain: WHOLE, prompt: `Today, an old microscope is ${k1 === 3 ? 'three' : 'four'} times as old as a new one. In ${tt} years, it will be exactly twice as old. How old is each one today?`,
      parts: [
        num('New microscope, in years', c, { unit: 'years', mistakes: [{ when: String(c + tt), error: 'understanding', say: `This is its age in ${tt} years. The question asks for today.` }], check: { expr: `${k1}*x+${tt}-2*(x+${tt})`, equals: '0', say: `Try your value {v}: in ${tt} years, compare the old age with twice the new age. The gap is {r} years. It must be 0.` } }),
        num('Old microscope, in years', parent, { unit: 'years' })],
      hints: ['What does not change when time passes?', 'Both ages grow by the same amount. Their difference stays constant.', 'Draw the two ages today. Then add an equal piece to both bars.', `Today: \`x\` and \`${k1}x\`. Later: \`x + ${tt}\` and \`${k1}x + ${tt}\`.`, `\`${k1}x + ${tt} = 2(x + ${tt})\``],
      hintVisual: bars([['new', unit('x'), extra(1, String(tt))], ['old', ...units(k1), extra(1, String(tt))]]),
      solution: [`Let \`x\` be the age of the new microscope today. Then \`${k1}x + ${tt} = 2(x + ${tt})\`.`, `\`${k1}x + ${tt} = 2x + ${2 * tt}\`, so \`${k1 - 2 === 1 ? '' : k1 - 2}x = ${tt}\` and \`x = ${c}\`.`, `The old one is ${parent}. In ${tt} years: ${parent + tt} is twice ${c + tt}.`],
    }
  }, { challenge: true, heuristics: ['Find what stays constant'] }),
]
