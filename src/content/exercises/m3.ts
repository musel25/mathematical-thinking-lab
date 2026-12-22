import type { Template } from '../types'
import { bars, ghost, explain, expr, family, known, num, unit } from './kit'

const ANY = 'Any number.'

export const module3: Template[] = [
  family('ord.smart', 4, ['numerical', 'symbolic'], (r) => {
    const add = r.pick([true, false])
    if (add) {
      const a = r.int(21, 79), b = r.int(110, 290), c = 100 - a
      return {
        context: 'Calculate without a calculator', params: { a, b, c } as Record<string, number>, domain: ANY, prompt: `Find a comfortable order, then calculate.\n\n\`${a} + ${b} + ${c}\``,
        parts: [num('Sum', a + b + c, { mistakes: [{ when: String(b + 90), error: 'calculation', say: `Check \`${a} + ${c}\`. Do not forget the ten that you carry.` }] }), { kind: 'choice', label: 'Why can you change the order?', options: [
          { text: 'Because the numbers are positive.', error: 'generalisation', say: 'The sum of negative numbers does not depend on the order either. Find a reason that covers all cases.' },
          { text: 'Because joining the same quantities gives the same total in any order.', correct: true, say: 'Correct. This is the commutative and associative property of addition.' }] }],
        hints: ['Do you have to work from left to right?', 'Look for two numbers that make a round number.', `Imagine three piles. Move the pile of ${c} next to the pile of ${a}.`, `\`(${a} + ${c}) + ${b}\``, `\`${a} + ${c} = 100\``],
        solution: [`Exchange terms: \`${a} + ${b} + ${c} = (${a} + ${c}) + ${b}\`.`, `\`100 + ${b} = ${100 + b}\`.`, 'The rule allows the change of order. The numbers make it useful.'],
      }
    }
    const [p, q] = r.pick([[25, 4], [5, 20], [125, 8], [50, 2]] as const), b = r.int(12, 48)
    return {
      context: 'Calculate without a calculator', params: { p, q, b } as Record<string, number>, domain: ANY, prompt: `Find a comfortable order, then calculate.\n\n\`${p} \\cdot ${b} \\cdot ${q}\``,
      parts: [num('Product', p * q * b, { mistakes: [{ when: `${p}*${q}+${b}`, error: 'symbols', say: `All the operations are multiplications. Multiply by ${b}.` }] }), { kind: 'choice', label: 'Which rule did you use?', options: [
        { text: 'A product does not depend on the order or on the grouping of its factors.', correct: true, say: 'Correct. This is the commutative and associative property of multiplication.' },
        { text: 'A product can always be split into a sum.', error: 'symbols', say: 'That is the distributive property. It is true, but this calculation does not need it.' }] }],
      hints: ['Which two factors give a round number?', 'You can regroup the factors of a product.', `A box with sides ${p}, ${b} and ${q} has the same volume in every position.`, `\`(${p} \\cdot ${q}) \\cdot ${b}\``, `\`${p} \\cdot ${q} = ${p * q}\``],
      solution: [`Exchange factors: \`(${p} \\cdot ${q}) \\cdot ${b}\`.`, `\`${p * q} \\cdot ${b} = ${p * q * b}\`.`],
    }
  }, { heuristics: ['Use structure before calculation'] }),

  family('ord.pairs', 6, ['heuristic', 'numerical'], (r) => {
    const n = 2 * r.int(5, 24), T = (n * (n + 1)) / 2
    return {
      context: 'A long sum', params: { n }, domain: 'Whole numbers.', prompt: `Calculate \`1 + 2 + 3 + … + ${n}\` without adding the numbers one by one.`,
      parts: [
        num('Number of pairs, if you join the first with the last', n / 2, { mistakes: [{ when: String(n), error: 'quantities', say: 'This is the number of terms. Each pair uses two of them.' }] }),
        num('Sum', T, { mistakes: [{ when: String(n * (n + 1)), error: 'relationships', say: 'You used every number twice.' }, { when: String((n * n) / 2), error: 'calculation', say: `Check the sum of one pair: the first number is 1, not 0.` }] }),
      ],
      hints: ['What do the first and the last number add to? And the second with the second last?', 'You can change the order of a sum. Choose an order that makes equal sums.', 'Fold the row of numbers in the middle, so that the ends meet.', `Every pair adds to \`1 + ${n} = ${n + 1}\`.`, `There are \`${n} \\div 2\` pairs.`],
      solution: [`Pairs: \`1 + ${n}\`, \`2 + ${n - 1}\`, … Each one is ${n + 1}.`, `There are ${n / 2} pairs, so the sum is \`${n / 2} \\cdot ${n + 1} = ${T}\`.`, 'Module 13 turns this into a formula.'],
    }
  }, { heuristics: ['Simplify the problem', 'Use symmetry'] }),

  family('ord.why', 8, ['generalisation'], () => ({
    context: 'Order of factors', params: {}, domain: 'Whole numbers `a` and `b`.', prompt: 'Three rows of five plants, or five rows of three plants. Use a picture of rows to explain why `a \\cdot b = b \\cdot a` for all whole numbers `a` and `b`.',
    parts: [explain('Your explanation', ['I describe one arrangement of objects that shows both products.', 'I say why the number of objects does not change.', 'I say why the argument works for every `a` and `b`, not only for 3 and 5.'], 'Put the plants in a rectangle with a rows of b plants. There are a · b plants. Now walk to the side of the rectangle, or turn it by 90 degrees. The same plants now form b rows of a plants, so there are b · a. No plant appeared or disappeared, so both products count the same set. I can make this rectangle for every pair of whole numbers.', ['rows|row|rectangle|grid'])],
    hints: ['Draw 3 rows of 5 dots. Look at it from the side. What do you see?', 'One set of objects can be counted in two ways.', 'Turn the rectangle by 90 degrees.', 'Begin: “Place the objects in `a` rows of `b`.”', 'After the turn there are `b` rows of `a`.'],
    solution: ['One rectangle, two ways to count it: by rows or by columns.', 'The objects stay the same, so `a \\cdot b = b \\cdot a`.'],
  }), { follow: 'ord.smart' }),

  family('dis.split', 2, ['visual', 'numerical'], (r) => {
    const k = r.int(4, 9), t = r.pick([20, 30, 40, 50]), u = r.int(2, 8)
    return {
      context: 'The area of a wall', params: { k, t, u }, domain: 'Lengths greater than zero.', prompt: `A wall is ${k} m high and ${t + u} m long. A vertical line cuts it into a part of ${t} m and a part of ${u} m. Find each area.`,
      visual: { kind: 'area', side: `${k}`, ratio: (t + u) / k, widths: [{ label: String(t), w: t, product: '?' }, { label: String(u), w: u, product: '?' }] },
      parts: [num('Left area, in m²', k * t, { units: ['m²', 'm2', 'm^2'] }), num('Right area, in m²', k * u, { units: ['m²', 'm2', 'm^2'], mistakes: [{ when: String(u), error: 'relationships', say: `The right part also has the full height of ${k} m.` }] }), num('Total area, in m²', k * (t + u), { units: ['m²', 'm2', 'm^2'], mistakes: [{ when: String(k * t + u), error: 'relationships', say: `You multiplied only one part by the height. Both parts are ${k} m high.` }] })],
      hints: ['What do the two parts have in common?', 'Area is height times length. The height is the same for both parts.', `Write ${k} on the side of each part.`, `\`${k} \\cdot ${t}\` and \`${k} \\cdot ${u}\``, 'Calculate the two products. Then add them for the whole wall.'],
      solution: [`Left: \`${k} \\cdot ${t} = ${k * t}\`. Right: \`${k} \\cdot ${u} = ${k * u}\`.`, `Total: \`${k * t} + ${k * u} = ${k * (t + u)}\`.`, `So \`${k}(${t} + ${u}) = ${k} \\cdot ${t} + ${k} \\cdot ${u}\`. The factor reaches **every** part.`],
    }
  }),

  family('dis.expand', 4, ['symbolic'], (r) => {
    const a = r.int(2, 9), b = r.int(2, 9), c = r.int(2, 5), minus = r.pick([true, false]), s = minus ? '-' : '+'
    return {
      context: 'Symbols only', params: { a, b, c }, domain: ANY, prompt: `Write without parentheses.\n\n\`${a}(${c}x ${s} ${b})\``,
      parts: [expr('Expanded form', `${a * c}x${s}${a * b}`, { form: 'simplified', mistakes: [
        { when: `${a * c}x${s}${b}`, error: 'symbols', say: `The factor ${a} multiplied only the first term. Imagine ${a} copies of the parentheses: how many times does ${b} appear?` },
        { when: `${a + c}x${s}${a * b}`, error: 'symbols', say: `\`${a} \\cdot ${c}x\` is ${a} groups of \`${c}x\`. Multiply the numbers.` },
        ...(minus ? [{ when: `${a * c}x+${a * b}`, error: 'symbols' as const, say: 'The second term is subtracted. Keep its sign.' }] : [])] })],
      hints: [`What does the ${a} in front of the parentheses mean?`, `There are ${a} copies of everything inside.`, `Draw a rectangle with side ${a}, cut into two parts.`, `\`${a} \\cdot ${c}x\` and \`${a} \\cdot ${b}\``, `\`${a} \\cdot ${c}x = ${a * c}x\``],
      hintVisual: minus
        ? { kind: 'area', side: String(a), widths: [{ label: '', w: 4, tone: 'unit', product: '?' }, { label: String(b), w: 2, tone: 'ghost', product: 'cut off' }], caption: `The complete length is \`${c}x\`. A strip of length ${b} is cut off. Which area remains?` }
        : { kind: 'area', side: String(a), widths: [{ label: `${c}x`, w: 4, tone: 'unit', product: '?' }, { label: String(b), w: 2, product: '?' }] },
      solution: [`Multiply each term by ${a}: \`${a} \\cdot ${c}x = ${a * c}x\` and \`${a} \\cdot ${b} = ${a * b}\`.`, `\`${a}(${c}x ${s} ${b}) = ${a * c}x ${s} ${a * b}\``, `Test with \`x = 10\`: both sides give ${a * (10 * c + (minus ? -b : b))}.`],
    }
  }),

  family('dis.factor', 4, ['symbolic'], (r) => {
    const g = r.int(3, 9), [p, q] = r.pick([[2, 3], [3, 4], [1, 5], [5, 2], [4, 7], [3, 5]] as const)
    return {
      context: 'Symbols only', params: { g, p, q }, domain: ANY, prompt: `Write as a product with the largest possible whole number in front of the parentheses.\n\n\`${g * p}x + ${g * q}\``,
      parts: [
        num('Largest common factor', g, { mistakes: [{ when: String(g * Math.min(p, q)), error: 'symbols', say: 'This number must divide both coefficients.' }] }),
        expr('Factored form', `${g}(${p}x+${q})`, { form: 'factored', mistakes: [{ when: `${g}(${p}x+${g * q})`, error: 'symbols', say: `You took ${g} out of the first term only. Expand your answer and compare.` }] })],
      hints: ['Which numbers divide both coefficients?', 'This is the distributive law, read from right to left.', `Imagine two rectangles with areas \`${g * p}x\` and ${g * q}. Which side can they share?`, 'Write each term as a product. Both products must start with the same whole number.', `Test 2, 3, 4, … Keep the largest number that divides ${g * p} and ${g * q}.`],
      hintVisual: { kind: 'area', side: '?', widths: [{ label: '?', w: 4, tone: 'unit', product: `${g * p}x` }, { label: '?', w: 2, product: String(g * q) }] },
      solution: [`Both terms contain the factor ${g}.`, `\`${g * p}x + ${g * q} = ${g}(${p === 1 ? '' : p}x + ${q})\`.`, 'Verify: expand the product and compare with the start.'],
    }
  }),

  family('dis.flaw', 5, ['independent', 'symbolic'], (r) => {
    const a = r.int(3, 6), b = r.int(2, 7), x = r.int(3, 9), T = a * (x + b)
    return {
      context: 'Check this reasoning', params: { a, b, x, T }, domain: ANY, prompt: `Someone solves \`${a}(x + ${b}) = ${T}\`. Select the first incorrect step.`,
      parts: [
        { kind: 'find-error', label: 'First incorrect step', wrong: 0, error: 'symbols', why: `Right. The factor ${a} must multiply the ${b} too: \`${a}x + ${a * b}\`.`, steps: [`\`${a}x + ${b} = ${T}\``, `\`${a}x = ${T - b}\``, `\`x = ${T - b} \\div ${a}\``] },
        num('Correct value of `x`', x, { check: { expr: `${a}*(x+${b})`, equals: String(T), say: `Substitute: the left side becomes {r}. It must be ${T}.` } })],
      hints: ['Choose a value for `x` and compare each line with the start.', 'What does the factor multiply?', `Draw a rectangle with side ${a} and two parts, \`x\` and ${b}.`, `\`${a}(x + ${b}) = ${a}x + ${a * b}\``, `\`${a}x + ${a * b} = ${T}\``],
      solution: [`Correct: \`${a}x + ${a * b} = ${T}\`, so \`x = ${x}\`.`, `A shorter way: divide both sides by ${a} first. Then \`x + ${b} = ${x + b}\`.`],
    }
  }),

  family('inv.number', 4, ['symbolic', 'heuristic'], (r) => {
    const x = r.int(3, 14), a = r.int(2, 7), b = r.int(3, 20), m = r.pick([2, 3]), T = (a * x + b) * m
    return {
      context: 'A secret number', params: { x, a, b, m, T }, domain: ANY, prompt: `I choose a number. I multiply it by ${a}, add ${b}, and multiply the result by ${m}. I get ${T}. Which number did I choose?`,
      parts: [
        num(`Value before the last multiplication`, T / m, { mistakes: [{ when: String(T - m), error: 'relationships', say: `The opposite of “multiply by ${m}” is “divide by ${m}”.` }] }),
        num('The number', x, { mistakes: [{ when: `(${T}/${m})/${a}-${b}`, error: 'relationships', say: `You undid the steps in the wrong order. The addition came after the multiplication by ${a}, so undo it first.` }], check: { expr: `(${a}*x+${b})*${m}`, equals: String(T), say: `Start with {v} and follow the steps. You get {r}, not ${T}.` } })],
      hints: ['What was the last thing that happened?', 'Each step has an opposite step. The order also reverses.', 'Write the chain with arrows. Then draw arrows from right to left.', `Undo “× ${m}” first.`, `Calculate \`${T} \\div ${m}\`. Then undo “+ ${b}”.`],
      hintVisual: { kind: 'table', head: ['number', `× ${a}`, `+ ${b}`, `× ${m}`], rows: [['?', '?', '?', String(T)]] },
      solution: [`Undo × ${m}: \`${T} \\div ${m} = ${T / m}\`.`, `Undo + ${b}: \`${T / m} - ${b} = ${a * x}\`.`, `Undo × ${a}: \`${a * x} \\div ${a} = ${x}\`.`, 'You remove your shoes before your socks: the last action is the first to undo.'],
    }
  }, { heuristics: ['Work backward'] }),

  family('inv.half', 6, ['independent', 'heuristic', 'transfer'], (r) => {
    const e = r.int(5, 20), c = r.int(3, 12), start = 2 * (e + c)
    const w = r.pick([
      { ctx: 'A battery', u: ['units'], p: `A sensor uses half of its charge during the night. Then it uses ${c} more units in the morning. Now ${e} units remain. How many units did it have at the start?` },
      { ctx: 'A research budget', u: ['thousand', 'thousand dollars'], p: `A group spends half of its budget on equipment. Then it spends $${c} thousand on travel. Now $${e} thousand remain. How many thousand dollars did it have at the start?` },
    ])
    return {
      context: w.ctx, params: { e, c, start }, domain: 'Amounts greater than zero.', prompt: w.p,
      parts: [num('Amount at the start', start, { units: w.u, mistakes: [
        { when: String(2 * e + c), error: 'relationships', say: `You undid the steps in the wrong order. Just before the use of ${c}, how much was there?` },
        { when: String(e + c), error: 'understanding', say: 'This is the amount after the first use. It is half of the start.' }],
        check: { expr: `x/2-${c}`, equals: String(e), say: `If the start is {v}, then {r} remain at the end. The text says ${e}.` } })],
      hints: ['What do you know for certain: the start or the end?', 'Go back through the story, one step at a time.', 'Draw the whole as two equal halves. One half is gone.', `Before the last use there were \`${e} + ${c}\`.`, `\`${e + c}\` is half of the start.`],
      hintVisual: bars([['start', ghost(c + e, 'used first'), known(c, String(c)), known(e, String(e))]], '?'),
      solution: [`Undo the last use: \`${e} + ${c} = ${e + c}\`.`, `This is one half, so the start was \`2 \\cdot ${e + c} = ${start}\`.`, `Forward again: \`${start} \\div 2 - ${c} = ${e}\`.`],
    }
  }, { heuristics: ['Work backward'] }),

  family('bal.scale', 2, ['visual', 'symbolic'], (r) => {
    const a = r.int(2, 5), x = r.int(3, 12), b = r.int(2, 15), T = a * x + b
    return {
      context: 'A balance in equilibrium', params: { a, x, b, T }, domain: 'Masses greater than zero.', prompt: `The balance is level. All the boxes have the same mass. The loose mass on the left is ${b} g and the mass on the right is ${T} g. Find the mass of one box.`,
      visual: { kind: 'balance', left: [...Array<string>(a).fill('x'), String(b)], right: [String(T)] },
      parts: [
        num(`You remove ${b} g from both sides. What remains on the right, in grams?`, T - b, { unit: 'g', mistakes: [{ when: String(T), error: 'relationships', say: 'If you change only the left side, the balance tips. Remove the same mass on the right.' }] }),
        num('Mass of one box, in grams', x, { unit: 'g', mistakes: [{ when: String(T - b), error: 'understanding', say: `This is the mass of all ${a} boxes together.` }], check: { expr: `${a}*x+${b}`, equals: String(T), say: `With boxes of {v} g, the left side has {r} g. The right side has ${T} g.` } })],
      hints: ['What does “level” tell you?', 'If you do the same to both sides, the balance stays level.', 'Cover the loose mass on the left with your hand. What must you change on the right?', `\`${a}x + ${b} = ${T}\``, `Remove ${b} from both sides. Then ${a} equal boxes share the mass that remains.`],
      solution: [`The picture says \`${a}x + ${b} = ${T}\`.`, `Remove ${b} from both sides: \`${a}x = ${T - b}\`.`, `Take one of ${a} equal parts on both sides: \`x = ${x}\`.`, 'The equals sign says “the same amount”. It does not say “now calculate”.'],
    }
  }),

  family('bal.blank', 5, ['numerical', 'translation'], (r) => {
    const a = r.int(12, 48), b = r.int(11, 39), c = r.int(5, 10)
    return {
      context: 'What does = mean?', params: { a, b, c }, domain: ANY, prompt: `Find the number for the blank.\n\n\`${a} + ${b} = \\square + ${c}\``,
      parts: [num('Blank', a + b - c, { mistakes: [
        { when: String(a + b), error: 'understanding', say: `Then the right side is ${a + b + c}. The equals sign does not mean “write the result here”. It says that both sides are the same amount.` },
        { when: String(a + b + c), error: 'understanding', say: 'You added all the numbers. The two sides must be equal.' }], check: { expr: `x+${c}`, equals: String(a + b), say: `With {v}, the right side is {r}. The left side is ${a + b}.` } })],
      hints: ['What must be true about the left side and the right side?', 'The equals sign connects two names of the same amount.', 'Draw two bars of equal length, one below the other.', `The left side is \`${a + b}\`. So \`\\square + ${c} = ${a + b}\`.`, `\`${a + b} - ${c}\``],
      hintVisual: bars([['left', known(4, String(a)), known(3, String(b))], ['right', unit('?', 5.5), known(1.5, String(c))]]),
      solution: [`Both sides are ${a + b}.`, `\`${a + b} - ${c} = ${a + b - c}\`.`, `Without the total: ${b} is ${b - c} more than ${c}, so the blank is ${b - c} more than ${a}. The structure gives the answer too.`],
    }
  }),

  family('bal.both', 6, ['symbolic'], (r) => {
    const x = r.int(2, 11), c = r.int(1, 4), a = c + r.int(1, 5), b = r.int(1, 15), d = (a - c) * x + b, cx = c === 1 ? 'x' : `${c}x`
    return {
      context: 'Symbols only', params: { a, b, c, d, x }, domain: ANY, prompt: `Solve the equation.\n\n\`${a}x + ${b} = ${cx} + ${d}\``,
      parts: [num('`x =`', x, { mistakes: [
        { when: `(${d}-${b})/${a + c}`, error: 'symbols', say: `You added the \`x\` terms from the two sides. To remove \`${cx}\` on the right, subtract it from **both** sides.` },
        { when: `(${d}+${b})/${a - c}`, error: 'symbols', say: `Remove ${b} from both sides. On the right you added it.` }],
        check: { expr: `${a}*x+${b}-${c}*x`, equals: String(d), say: `With {v}, the two sides are not equal. Substitute the value in each side and compare.` } })],
      hints: ['Imagine a balance with boxes on both sides. What can you remove from both sides?', `Both sides contain at least ${c} \`x\`.`, `Draw the balance. Cross out ${c} ${c === 1 ? 'box' : 'boxes'} on each side.`, `\`${a - c === 1 ? '' : a - c}x + ${b} = ${d}\``, `Remove ${b} from both sides: \`${a - c === 1 ? '' : a - c}x = ${d - b}\`.`],
      hintVisual: { kind: 'balance', left: [...Array<string>(a).fill('x'), String(b)], right: [...Array<string>(c).fill('x'), String(d)] },
      solution: [`Subtract \`${cx}\` from both sides: \`${a - c === 1 ? '' : a - c}x + ${b} = ${d}\`.`, `Subtract ${b} from both sides: \`${a - c === 1 ? '' : a - c}x = ${d - b}\`.`, `\`x = ${x}\`. Check: the left side is ${a * x + b} and the right side is ${c * x + d}.`],
    }
  }),

  family('eqv.order', 4, ['symbolic', 'numerical'], (r) => {
    const c = r.int(2, 5), b = c + r.int(1, 4), a = b * c + r.int(3, 18)
    return {
      context: 'The same symbols, different values', params: { a, b, c }, domain: ANY, prompt: 'Look at the two pairs. In each pair, only the parentheses are different. Calculate each value.',
      parts: [
        num(`\`${a} - ${b} \\cdot ${c}\``, a - b * c, { mistakes: [{ when: String((a - b) * c), error: 'symbols', say: 'Without parentheses, the multiplication comes first. The product is one block.' }] }),
        num(`\`(${a} - ${b}) \\cdot ${c}\``, (a - b) * c, { mistakes: [{ when: String(a - b * c), error: 'symbols', say: 'The parentheses say: calculate this difference first.' }] }),
        num(`\`${a} - ${b} - ${c}\``, a - b - c, { mistakes: [{ when: String(a - b + c), error: 'symbols', say: 'Without parentheses, you calculate from left to right. Both numbers are removed.' }] }),
        num(`\`${a} - (${b} - ${c})\``, a - b + c, { mistakes: [{ when: String(a - b - c), error: 'symbols', say: `You removed both numbers. But you must remove only the difference \`${b} - ${c}\`. This is less than ${b}.` }] })],
      hints: ['What does each pair of parentheses collect into one number?', 'A multiplication binds more strongly than a subtraction.', 'Circle the part that you must calculate first in each line.', `First line: \`${a} - ${b * c}\`.`, `Second line: \`${a - b} \\cdot ${c}\`.`],
      solution: [`\`${a} - ${b * c} = ${a - b * c}\``, `\`${a - b} \\cdot ${c} = ${(a - b) * c}\``, `\`${a - b} - ${c} = ${a - b - c}\``, `\`${a} - (${b - c}) = ${a - b + c}\``],
    }
  }),

  family('eqv.story', 5, ['translation'], (r) => {
    const n = r.int(3, 8), p = r.int(6, 15), d = r.int(2, 5)
    return {
      context: 'Parentheses with a meaning', params: { n, p, d }, domain: 'Prices in dollars, `p` is not less than the discount.', prompt: `A ticket costs \`p\` dollars. You buy ${n} tickets. Write the total cost for each offer.`,
      parts: [
        expr(`$${d} discount on **each** ticket`, `${n}(p-${d})`, { mistakes: [{ when: `${n}p-${d}`, error: 'relationships', say: `This gives the discount once. Here every ticket is cheaper.` }] }),
        expr(`$${d} discount on **the whole purchase**`, `${n}p-${d}`, { mistakes: [{ when: `${n}(p-${d})`, error: 'relationships', say: `This gives the discount ${n} times. Here it applies once.` }] }),
        num('How many dollars cheaper is the first offer?', (n - 1) * d, { unit: 'dollars', mistakes: [{ when: String(n * d), error: 'relationships', say: 'This is the full discount of the first offer. The second offer also has a discount.' }] })],
      hints: ['How many times do you receive the discount in each offer?', 'In the first offer, the price of one ticket changes.', `Imagine ${n} tickets, each with its own label.`, `First offer: one ticket costs \`p - ${d}\`.`, `Multiply the whole new price by ${n}. Use parentheses.`],
      solution: [`First: \`${n}(p - ${d}) = ${n}p - ${n * d}\`.`, `Second: \`${n}p - ${d}\`.`, `The difference is \`${n * d} - ${d} = ${(n - 1) * d}\`. It does not depend on \`p\`.`],
    }
  }),

  family('ctr.claim', 8, ['generalisation', 'heuristic'], (r) => {
    const k = r.int(2, 6)
    const c = r.pick([
      { l: `${k}(a+b)`, R: `${k}a+b`, tl: `${k}(a + b)`, tr: `${k}a + b`, right: `${k}a+${k}b`, why: `The factor ${k} must reach both terms.` },
      { l: `${k + 8}-(a-b)`, R: `${k + 8}-a-b`, tl: `${k + 8} - (a - b)`, tr: `${k + 8} - a - b`, right: `${k + 8}-a+b`, why: 'To remove a difference, you remove `a` and give back `b`.' },
      { l: '(a+b)^2', R: 'a^2+b^2', tl: '(a + b)^2', tr: 'a^2 + b^2', right: 'a^2+2a*b+b^2', why: 'A square with side `a + b` contains two squares and two rectangles.' },
      { l: `a-${k}*b`, R: `(a-${k})*b`, tl: `a - ${k} \\cdot b`, tr: `(a - ${k}) \\cdot b`, right: `a-${k}b`, why: 'The product is one block. The parentheses change which operation is first.' },
    ])
    return {
      context: 'True or only plausible?', params: { k }, domain: 'Any numbers `a` and `b`.', prompt: `Someone claims that this is true for **all** numbers:\n\n\`${c.tl} = ${c.tr}\`\n\nShow that the claim is false. Then repair the right side.`,
      parts: [
        { kind: 'counterexample', label: 'Choose values that make the two sides different', left: c.l, right: c.R },
        expr('A correct expanded form of the left side', c.right, { form: 'simplified', mistakes: [{ when: c.R, error: 'generalisation', say: 'This is the claim that you just refuted.' }] })],
      hints: ['How many examples do you need to refute the word “all”?', 'Zeros and ones often hide a difference. Use less special values.', 'Try `a = 2` and `b = 3` on both sides.', 'Calculate the left side with the correct order of operations.', c.why],
      solution: ['One counterexample refutes the claim. For example, try `a = 2` and `b = 3`.', c.why, 'A thousand agreements do not prove a general claim. One disagreement refutes it.'],
    }
  }, { heuristics: ['Find a counterexample'] }),

  family('ctr.single', 4, ['generalisation', 'heuristic'], (r) => {
    const k = r.int(2, 6), v = r.int(2, 9), c = (k - 1) * v
    return {
      context: 'One successful test', params: { k, v, c }, domain: ANY, prompt: `A colleague says that \`${k}x = x + ${c}\` is true for all numbers. The test with \`x = ${v}\` worked.`,
      parts: [
        num(`Value of the left side when \`x = ${v}\``, k * v),
        num(`Value of the right side when \`x = ${v}\``, v + c),
        { kind: 'counterexample', label: 'Now find a value that refutes the word “all”', left: `${k}x`, right: `x+${c}` },
        { kind: 'choice', label: 'What did the test of the colleague prove?', options: [
          { text: 'The two expressions are equivalent.', error: 'generalisation', say: 'Equivalent expressions agree for every value. You just found a value where these two disagree.' },
          { text: `\`x = ${v}\` is a solution of the equation. It proves nothing about other numbers.`, correct: true, say: 'Correct. An equation asks for which values the sides agree. An identity claims that they always agree.' },
          { text: 'Nothing at all.', error: 'verification', say: `The test does prove something: the two sides agree for the value ${v}.` }] }],
      hints: ['How many values did the colleague test? How many values does “all” include?', 'The two sides can meet at one value and separate everywhere else.', 'Make a table with three values of `x` and both sides.', 'Try `x = 0` or `x = 1`.', 'Compare the two sides for your value. If they differ, the claim is false.'],
      solution: [`For \`x = ${v}\` both sides are ${k * v}.`, `For \`x = 0\` the left side is 0 and the right side is ${c}. The claim is false.`, 'One agreement gives a solution. It does not give a law.'],
    }
  }, { heuristics: ['Find a counterexample'] }),

  family('ctr.sort', 5, ['generalisation', 'symbolic'], () => ({
    context: 'Division and sums', params: {}, domain: 'Denominators that are not zero.', prompt: 'One of these two rules is true for all allowed numbers. The other is false.\n\n**Rule 1:** `\\frac{a + b}{c} = \\frac{a}{c} + \\frac{b}{c}`\n\n**Rule 2:** `\\frac{c}{a + b} = \\frac{c}{a} + \\frac{c}{b}`',
    parts: [
      { kind: 'counterexample', label: 'Refute the false rule with values', left: 'c/(a+b)', right: 'c/a+c/b' },
      explain('Explain why the other rule is true. Use a situation with sharing.', ['I say what is shared and between how many.', 'I say why you can share the two amounts separately.'], 'Two boxes contain a apples and b apples, and c people share everything equally. They can put all the apples together and then divide, or they can share the first box and then the second box. Each person receives the same amount in both cases, so (a + b)/c = a/c + b/c. In the second rule the number of people changes, so the argument does not work.', ['share|shared|sharing|divide|divided|split'])],
    hints: ['In which rule does the total change? In which rule does the number of people change?', 'Rule 1 shares two amounts between the same people.', 'Try 12 apples: `c = 12`, `a = 2`, `b = 4`.', '`\\frac{12}{2 + 4} = 2`', 'Compare it with `\\frac{12}{2} + \\frac{12}{4}`.'],
    solution: ['Rule 2 is false: `\\frac{12}{6} = 2`, but `6 + 3 = 9`.', 'Rule 1 is true. It is the distributive law with the factor `\\frac{1}{c}`.'],
  }), { follow: 'ctr.claim', heuristics: ['Find a counterexample'] }),
]
