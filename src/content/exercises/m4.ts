import type { Template } from '../types'
import { bars, explain, expr, extra, family, known, model, num, times, unit, units, WHOLE } from './kit'

const ANY = 'Any number.'
const c1 = (n: number) => (n === 1 ? '' : String(n))

export const module4: Template[] = [
  family('var.define', 3, ['translation', 'formulation'], (r) => {
    const k = r.int(3, 9), n = r.int(6, 14), T = (k + 1) * n
    const w = r.pick([
      { ctx: 'Patients and nurses', p: `A clinic has ${k} patients for each nurse. There are ${T} people in total.`, good: 'the number of nurses in the clinic', bad1: 'the nurses', bad2: 'the number of patients for each nurse' },
      { ctx: 'Coffee and tea', p: `A cafeteria sells ${k} coffees for each tea. It sold ${T} drinks today.`, good: 'the number of teas sold today', bad1: 'tea', bad2: 'the number of coffees for each tea' },
      { ctx: 'Books and journals', p: `A library has ${k} books for each journal. It has ${T} items in total.`, good: 'the number of journals in the library', bad1: 'the journals', bad2: 'the number of books for each journal' },
    ])
    return {
      context: w.ctx, params: { k, n, T }, domain: WHOLE, prompt: `${w.p} You want to write an equation.`,
      parts: [
        { kind: 'choice', label: 'Which definition of `x` is useful?', options: [
          { text: `\`x\` is ${w.bad1}.`, error: 'variables', say: 'This names people or things. A variable stands for a number. Say “the number of…”.' },
          { text: `\`x\` is ${w.bad2}.`, error: 'quantities', say: `This is a number, but you already know it: ${k}. A variable is useful for a quantity that you do not know.` },
          { text: `\`x\` is ${w.good}.`, correct: true, say: 'Correct. It is a number, it is unknown, and you can describe the other quantity with it.' }] },
        expr('With this definition, write an expression for the larger group.', `${k}x`, { mistakes: [{ when: `x/${k}`, error: 'relationships', say: `This makes the larger group smaller. For each one in the small group there are ${k} in the large group.` }, { when: `x+${k}`, error: 'relationships', say: `This says “${k} more”. The text gives ${k} for each one.` }] })],
      hints: ['Which quantities does the situation contain? Which of them are unknown?', 'A good variable is a number, it is unknown, and it helps to describe the rest.', `Draw one unit for the small group and ${k} units for the large group.`, 'Choose the size of the small group as `x`.', `The large group has ${k} for each one of \`x\`.`],
      hintVisual: bars([['small group', unit('x')], ['large group', ...units(k)]], String(T)),
      solution: [`Let \`x\` be ${w.good}. The larger group is \`${k}x\`.`, `Then \`x + ${k}x = ${T}\`, so \`x = ${n}\`.`, 'A letter is not an abbreviation of a word. It is a number with a definition.'],
    }
  }, { follow: 'tot.model' }),

  family('var.two', 5, ['formulation', 'transfer'], (r) => {
    const s = r.int(9, 30), d = r.int(4, 15), T = 2 * s + d
    return {
      context: 'One situation, two definitions', params: { s, d, T }, domain: WHOLE, prompt: `Two rooms have ${T} seats together. The large room has ${d} seats more than the small room. Two students write different equations. Both are correct.`,
      parts: [
        expr('Student 1: `x` is the number of seats in the **small** room. Write the large room with `x`.', `x+${d}`, { mistakes: [{ when: `x-${d}`, error: 'relationships', say: 'This makes the large room smaller than the small one.' }] }),
        expr('Student 2: `x` is the number of seats in the **large** room. Write the small room with `x`.', `x-${d}`, { mistakes: [{ when: `x+${d}`, error: 'variables', say: 'Now `x` is the large room. The small room has fewer seats.' }] }),
        num('What value does student 2 find for `x`?', s + d, { units: ['seats'], mistakes: [{ when: String(s), error: 'variables', say: 'This is the small room. For student 2, `x` is the large room.' }], check: { expr: `x+x-${d}`, equals: String(T), say: `If the large room has {v} seats, both have {r}. The text says ${T}.` } })],
      hints: ['What does `x` count for each student?', 'The relationship between the rooms does not change. The point of view changes.', 'Draw the rooms once. Write `x` in a different bar for each student.', `Student 1: \`x + (x + ${d}) = ${T}\`. Student 2: \`x + (x - ${d}) = ${T}\`.`, `Student 2: \`2x = ${T + d}\`.`],
      hintVisual: bars([['small', unit('', 4)], ['large', unit('', 4), extra(1.4, String(d))]], String(T)),
      solution: [`Student 1: \`x = ${s}\`. Student 2: \`x = ${s + d}\`.`, `Both find the same rooms: ${s} and ${s + d} seats.`, 'So the definition of the variable is part of the answer.'],
    }
  }),

  family('trn.phrases', 3, ['translation'], (r) => {
    const a = r.int(2, 6), b = r.int(3, 12)
    return {
      context: 'From words to symbols', params: { a, b }, domain: 'Any number `x`. The divisor is not zero.', prompt: 'Let `x` be a number. Write each phrase as an expression.',
      parts: [
        expr(`${b} less than ${times(a)} the number`, `${a}x-${b}`, { mistakes: [{ when: `${b}-${a}x`, error: 'relationships', say: `“${b} less than an amount” starts from the amount. The order in the sentence is not the order in the expression.` }, { when: `${a}(x-${b})`, error: 'relationships', say: `Here you subtract before you multiply. The phrase takes ${times(a)} the number first.` }] }),
        expr(`${times(a)[0]!.toUpperCase()}${times(a).slice(1)} the sum of the number and ${b}`, `${a}(x+${b})`, { mistakes: [{ when: `${a}x+${b}`, error: 'relationships', say: 'The sum is one block, and you take several times the whole block. Use parentheses.' }] }),
        expr(`Half of the number, increased by ${b}`, `x/2+${b}`, { mistakes: [{ when: `(x+${b})/2`, error: 'relationships', say: 'This increases first and divides second. The comma in the phrase tells you that the half comes first.' }] }),
        expr(`The difference between ${b} and the number (${b} is first)`, `${b}-x`, { mistakes: [{ when: `x-${b}`, error: 'relationships', say: 'The order matters in a difference. The text says which one is first.' }] })],
      hints: ['Suppose that the number is 10. What is the value of each phrase?', 'Find the last operation in each phrase. It connects two blocks.', 'Put a box around each block that is one amount.', `First phrase: the amount is \`${a}x\`. Then make it ${b} less.`, `When the number is 10, the first phrase gives ${10 * a - b}. Test each of your expressions with 10.`],
      solution: [`\`${a}x - ${b}\``, `\`${a}(x + ${b})\``, `\`\\frac{x}{2} + ${b}\``, `\`${b} - x\``, 'Verify a translation with a number: calculate the phrase in words, then the expression.'],
    }
  }),

  family('trn.reversal', 5, ['translation', 'independent'], (r) => {
    const k = r.int(3, 9)
    const w = r.pick([
      { ctx: 'Students and professors', p: `At a university there are ${k} times as many students as professors. \`s\` is the number of students and \`p\` is the number of professors.`, big: 's', small: 'p', eg: '10 professors' },
      { ctx: 'Red and white blood cells', p: `In a sample, a machine counts ${k} times as many red cells as white cells. \`r\` is the number of red cells and \`w\` is the number of white cells.`, big: 'r', small: 'w', eg: '10 white cells' },
    ])
    return {
      context: w.ctx, params: { k }, domain: WHOLE, prompt: w.p,
      parts: [
        expr(`Write \`${w.big}\` with \`${w.small}\`. \`${w.big} =\``, `${k}${w.small}`, { mistakes: [{ when: `${w.small}/${k}`, error: 'relationships', say: `Test it with ${w.eg}. Which group must be larger?` }] }),
        { kind: 'choice', label: `Someone writes \`${k}${w.big} = ${w.small}\`. What went wrong?`, options: [
          { text: 'The person copied the order of the words into the equation.', correct: true, say: 'Correct. An equation states that two numbers are equal. It is not a shorter form of the sentence.' },
          { text: 'Nothing. It is the same relationship.', error: 'verification', say: `Test it with ${w.eg}. Then the smaller group would be larger.` },
          { text: 'The person must use an addition.', error: 'relationships', say: 'The text compares with a factor. An addition does not describe it.' }] }],
      hints: [`Suppose that there are ${w.eg}. How large is the other group?`, 'Which side needs the factor so that both sides are equal numbers?', `Draw \`${w.small}\` as one unit and \`${w.big}\` as ${k} units.`, `One \`${w.big}\` amount equals ${k} of the \`${w.small}\` amounts.`, `Multiply the smaller number by ${k}.`],
      hintVisual: bars([[w.small, unit('')], [w.big, ...units(k, '')]]),
      solution: [`\`${w.big} = ${k}${w.small}\`. With ${w.eg}: \`${w.big} = ${10 * k}\`.`, `In \`${k}${w.big} = ${w.small}\` the letters act as labels, not as numbers.`, 'A quick test with numbers finds this error every time.'],
    }
  }),

  family('evl.substitute', 4, ['symbolic', 'numerical'], (r) => {
    const a = r.int(2, 6), b = r.int(2, 9), x = r.int(3, 8)
    return {
      context: 'Symbols only', params: { a, b, x }, domain: ANY, prompt: `Calculate each value for \`x = ${x}\`.`,
      parts: [
        num(`\`${a}x + ${b}\``, a * x + b, { mistakes: [{ when: String(a * (x + b)), error: 'symbols', say: 'You added first. Without parentheses, the multiplication comes first.' }, { when: String(a * 10 + x + b), error: 'symbols', say: `\`${a}x\` means ${a} times ${x}. It does not mean the number ${a}${x}.` }] }),
        num(`\`${a}(x + ${b})\``, a * (x + b), { mistakes: [{ when: String(a * x + b), error: 'symbols', say: `The parentheses make one block. Multiply the whole block by ${a}.` }] }),
        num(`\`${a}x^2\``, a * x * x, { mistakes: [{ when: String((a * x) ** 2), error: 'symbols', say: `The exponent belongs only to \`x\`. Square first, then multiply by ${a}.` }, { when: String(a * x * 2), error: 'symbols', say: '`x^2` is `x \\cdot x`. It is not `2x`.' }] })],
      hints: [`What does \`${a}x\` mean when \`x\` is ${x}?`, 'Replace each `x` with the number in parentheses. Then follow the order of operations.', 'Circle the block that you must calculate first.', `\`${a} \\cdot (${x}) + ${b}\``, `\`${a} \\cdot ${x} = ${a * x}\``],
      solution: [`\`${a} \\cdot ${x} + ${b} = ${a * x + b}\``, `\`${a} \\cdot ${x + b} = ${a * (x + b)}\``, `\`${a} \\cdot ${x * x} = ${a * x * x}\``],
    }
  }),

  family('evl.meaning', 5, ['translation', 'transfer'], (r) => {
    const f = r.int(15, 40), h = r.int(8, 20)
    const w = r.pick([
      { ctx: 'A repair invoice', u: 'dollars', p: `A technician charges \`${f} + ${h}t\` dollars for a visit of \`t\` hours.`, fixed: 'a fixed charge for the visit, in dollars', rate: 'the charge for each hour', bad: 'the number of hours' },
      { ctx: 'A warm incubator', u: 'degrees', p: `An incubator has a temperature of \`${f} + ${h}t\` degrees after \`t\` minutes.`, fixed: 'the temperature at the start', rate: 'the increase of temperature in each minute', bad: 'the number of minutes' },
    ])
    return {
      context: w.ctx, params: { f, h }, domain: '`t ≥ 0`.', prompt: w.p,
      parts: [
        { kind: 'choice', label: `What does ${h} mean?`, options: [
          { text: w.fixed[0]!.toUpperCase() + w.fixed.slice(1), error: 'understanding', say: `That is ${f}: the value when \`t = 0\`.` },
          { text: w.rate[0]!.toUpperCase() + w.rate.slice(1), correct: true, say: `Correct. When \`t\` grows by 1, the value grows by ${h}.` },
          { text: w.bad[0]!.toUpperCase() + w.bad.slice(1), error: 'variables', say: 'That is `t`. The number in front of `t` tells what each unit of `t` contributes.' }] },
        num('Value for `t = 3`', f + 3 * h, { units: [w.u], mistakes: [{ when: String((f + h) * 3), error: 'symbols', say: `Only ${h} is multiplied by \`t\`. The ${f} appears once.` }] }),
        num('How much does the value grow when `t` changes from 5 to 7?', 2 * h, { units: [w.u], mistakes: [{ when: String(f + 2 * h), error: 'relationships', say: `The ${f} is present at both moments. It does not contribute to the change.` }, { when: String(h), error: 'quantities', say: 'This is the change for one unit. From 5 to 7 there are two.' }] })],
      hints: ['What is the value when `t = 0`? And when `t = 1`?', 'One number appears once. The other appears again for every unit of `t`.', 'Make a table for `t = 0, 1, 2, 3`.', `\`t = 0\` gives ${f}. \`t = 1\` gives ${f + h}.`, `Each step adds ${h}.`],
      hintVisual: { kind: 'table', head: ['t', '0', '1', '2', '3'], rows: [['value', String(f), String(f + h), '?', '?']] },
      solution: [`${f} is the value at the start. ${h} is the change for each unit of \`t\`.`, `\`${f} + ${h} \\cdot 3 = ${f + 3 * h}\``, `From 5 to 7 there are two steps: \`2 \\cdot ${h} = ${2 * h}\`. The start value cancels.`, 'Module 9 calls this rate the slope.'],
    }
  }),

  family('lik.combine', 4, ['symbolic'], (r) => {
    const a = r.int(3, 9), b = r.int(2, 9), c = r.int(1, a - 1), d = r.int(1, 9)
    return {
      context: 'Symbols only', params: { a, b, c, d }, domain: ANY, prompt: `Simplify.\n\n\`${a}x + ${b} - ${c1(c)}x + ${d}\``,
      parts: [expr('Simplified form', `${a - c}x+${b + d}`, { form: 'simplified', mistakes: [
        { when: `${a + c}x+${b + d}`, error: 'symbols', say: `The term \`${c1(c)}x\` is subtracted. The sign in front belongs to the term.` },
        { when: `${a - c + b + d}x`, error: 'symbols', say: 'You joined numbers with and without `x`. For example, 3 boxes and 5 loose screws are not 8 boxes.' }] })],
      hints: ['Which terms count the same thing?', 'Some terms count `x`. Others are plain numbers.', 'Underline the `x` terms. Circle the numbers. Include the sign in front.', `\`(${a}x - ${c1(c)}x) + (${b} + ${d})\``, `\`${a}x - ${c1(c)}x = ${c1(a - c)}x\``],
      solution: [`Collect: \`(${a}x - ${c1(c)}x) + (${b} + ${d}) = ${c1(a - c)}x + ${b + d}\`.`, `The reason is the distributive law: \`${a}x - ${c1(c)}x = (${a} - ${c})x\`.`, `Test with \`x = 2\`: both forms give ${2 * (a - c) + b + d}.`],
    }
  }),

  family('lik.minus', 4, ['symbolic'], (r) => {
    const a = r.int(5, 9), b = r.int(2, 4), c = r.int(2, 8), d = r.int(1, 9)
    return {
      context: 'Symbols only', params: { a, b, c, d }, domain: ANY, prompt: `Simplify.\n\n\`${a}x + ${d} - ${b}(x - ${c})\``,
      parts: [expr('Simplified form', `${a - b}x+${d + b * c}`, { form: 'simplified', mistakes: [
        { when: `${a - b}x+${d}-${b * c}`, error: 'symbols', say: `You subtract the whole block \`${b}(x - ${c})\`. Inside the block, ${c} is already subtracted. If you remove a smaller amount, more remains.` },
        { when: `${a - b}x+${d}-${c}`, error: 'symbols', say: `The factor ${b} must reach both terms in the parentheses, and so must the minus sign.` },
        { when: `${a - b}x+${d}+${c}`, error: 'symbols', say: `The sign is right. The factor ${b} must also multiply the ${c}.` }] })],
      hints: ['What exactly do you subtract?', `You remove ${b} copies of \`x - ${c}\`.`, 'First write the block without parentheses, but keep it in a box.', `\`${b}(x - ${c}) = ${b}x - ${b * c}\``, `\`${a}x + ${d} - ${b}x + ${b * c}\``],
      solution: [`\`${b}(x - ${c}) = ${b}x - ${b * c}\``, `To subtract this, remove \`${b}x\` and give back ${b * c}: \`${a}x + ${d} - ${b}x + ${b * c}\`.`, `\`= ${c1(a - b)}x + ${d + b * c}\``],
    }
  }),

  family('lik.flaw', 5, ['independent', 'symbolic'], (r) => {
    const a = r.int(5, 9), b = r.int(2, 4), c = r.int(2, 6), k = b * c + r.int(2, 9), x = r.int(2, 8), T = (a - b) * x + k + b * c
    return {
      context: 'Check this reasoning', params: { a, b, c, k, x, T }, domain: ANY, prompt: `Someone solves \`${a}x + ${k} - ${b}(x - ${c}) = ${T}\`. Select the first incorrect step.`,
      parts: [
        { kind: 'find-error', label: 'First incorrect step', wrong: 1, error: 'symbols', why: `Right. Subtracting \`-${b * c}\` gives \`+${b * c}\`. The minus sign applies to the whole block.`, steps: [`\`${a}x + ${k} - (${b}x - ${b * c}) = ${T}\``, `\`${a}x + ${k} - ${b}x - ${b * c} = ${T}\``, `\`${a - b}x + ${k - b * c} = ${T}\``, `\`${a - b}x = ${T - k + b * c}\``] },
        num('Correct value of `x`', x, { check: { expr: `${a}*x+${k}-${b}*(x-${c})`, equals: String(T), say: `Substitute: the left side becomes {r}. It must be ${T}.` } })],
      hints: ['Test each line with a value, for example `x = 1`. When does the value of the left side change?', 'What happens to a negative term inside a block that you subtract?', 'Put a box around the block.', `\`- (${b}x - ${b * c}) = -${b}x + ${b * c}\``, `\`${a - b}x + ${k + b * c} = ${T}\``],
      solution: [`Correct second line: \`${a}x + ${k} - ${b}x + ${b * c} = ${T}\`.`, `\`${a - b}x + ${k + b * c} = ${T}\`, so \`x = ${x}\`.`],
    }
  }),

  family('mod.linear', 6, ['formulation', 'independent'], (r) => {
    const n = r.int(4, 18), a = r.int(6, 25), f = a + r.int(3, 40), T = a * n + f
    const w = r.pick([
      { ctx: 'A cloud server', p: `A server costs $${f} for setup and $${a} for each hour. The invoice is $${T}. For how many hours did the server run?`, d: 'the number of hours', bad: 'hour', nb: `$${a}`, u: 'hours' },
      { ctx: 'An IV pump', p: `A pump gives a first dose of ${f} mL and then ${a} mL each hour. The patient has received ${T} mL. How many hours did the pump run after the first dose?`, d: 'the number of hours after the first dose', bad: 'the pump', nb: `${a} mL`, u: 'hours' },
      { ctx: 'A gym contract', p: `A gym charges $${f} once and $${a} for each month. You have paid $${T}. How many months did you pay?`, d: 'the number of months', bad: 'the gym', nb: `$${a}`, u: 'months' },
    ])
    return {
      context: w.ctx, params: { n, a, f, T }, domain: WHOLE, prompt: `${w.p} Write an equation, then solve it.`,
      parts: [
        model([{ define: w.d, equation: `${a}x+${f}=${T}` }, { define: w.bad, say: 'Say which number you mean. For example: “the number of…”.' }], [
          { when: `${f}x+${a}=${T}`, error: 'relationships', say: `You exchanged the two numbers. Which one happens once, and which one repeats?` },
          { when: `(${a}+${f})x=${T}`, error: 'relationships', say: `This repeats the ${f} too. It happens only once.` },
          { when: `${a}x=${T}`, error: 'quantities', say: `The first amount of ${f} is missing.` },
          { when: `${a}+x+${f}=${T}`, error: 'relationships', say: `${w.nb} repeats for each one of \`x\`. A repeated amount is a multiplication.` }]),
        num(`Number of ${w.u}`, n, { unit: w.u, mistakes: [{ when: `${T}/${a}`, error: 'relationships', say: `You divided the whole amount. The ${f} does not belong to the repeated part. Remove it first.` }], check: { expr: `${a}*x+${f}`, equals: String(T), say: `With {v} ${w.u}, the total is {r}. The text says ${T}.` } })],
      hints: ['Which amount appears once? Which amount repeats?', `Total equals the single amount plus the repeated amount.`, `Draw a piece of ${f}, and then equal pieces of ${a}.`, `After \`x\` ${w.u}, the repeated part is \`${a}x\`.`, `The repeated part plus ${f} is ${T}. To solve, remove ${f} from both sides first.`],
      hintVisual: bars([['total', extra(2, String(f)), known(1, String(a)), known(1, String(a)), known(1, '…'), known(1, String(a))]], String(T)),
      solution: [`Let \`x\` be ${w.d}. Then \`${a}x + ${f} = ${T}\`.`, `\`${a}x = ${T - f}\`, so \`x = ${n}\`.`, `Look back: \`${a} \\cdot ${n} + ${f} = ${T}\`.`],
    }
  }),

  family('mod.compare', 6, ['formulation', 'independent', 'transfer'], (r) => {
    const n = r.int(4, 15), c = r.int(4, 10), a = c + r.int(2, 6), b = r.int(5, 20), d = (a - c) * n + b
    return {
      context: 'Two contracts', params: { a, b, c, d, n }, domain: WHOLE, prompt: `Contract A costs $${b} once and $${a} per month. Contract B costs $${d} once and $${c} per month. After how many months do both contracts cost the same in total?`,
      parts: [
        expr('Cost of A after `x` months', `${a}x+${b}`, { mistakes: [{ when: `${b}x+${a}`, error: 'relationships', say: 'You exchanged the single amount and the monthly amount.' }] }),
        expr('Cost of B after `x` months', `${c}x+${d}`, { mistakes: [{ when: `${d}x+${c}`, error: 'relationships', say: 'You exchanged the single amount and the monthly amount.' }] }),
        num('Months until the costs are equal', n, { unit: 'months', mistakes: [{ when: `(${d}+${b})/${a - c}`, error: 'relationships', say: `At the start, B is more expensive by \`${d} - ${b}\`. You used the sum.` }, { when: `(${d}-${b})/${a}`, error: 'relationships', say: `B also grows each month. The gap closes by \`${a} - ${c}\` dollars per month, not by ${a}.` }] })],
      hints: ['Which contract is cheaper at the start? Which one grows faster?', 'The gap at the start becomes smaller by the same amount each month.', 'Make a table with the cost of A, the cost of B and the gap.', 'Each cost has the same form: the monthly amount for each of the `x` months, plus the single amount.', `The gap at the start is \`${d} - ${b} = ${d - b}\`. It closes by ${a - c} each month.`],
      hintVisual: { kind: 'table', head: ['months', 'A', 'B', 'gap'], rows: [0, 1, 2].map((i) => [String(i), String(a * i + b), String(c * i + d), String(c * i + d - a * i - b)]) },
      solution: [`Equal costs: \`${a}x + ${b} = ${c}x + ${d}\`.`, `\`${a - c}x = ${d - b}\`, so \`x = ${n}\`.`, `Check: A costs \`${a * n + b}\` and B costs \`${c * n + d}\`.`, 'The gap method and the equation do the same thing: gap divided by closing speed.'],
    }
  }, { heuristics: ['Construct a table', 'Compare two strategies'] }),

  family('mod.symbols', 4, ['symbolic'], (r) => {
    const x = r.int(2, 12), a = r.int(2, 6), b = r.int(2, 9), c = r.int(1, 5), T = a * (x + b) + c * x
    return {
      context: 'Symbols only', params: { a, b, c, x, T }, domain: ANY, prompt: `Solve the equation.\n\n\`${a}(x + ${b}) + ${c1(c)}x = ${T}\``,
      parts: [
        expr('Simplify the left side', `${a + c}x+${a * b}`, { form: 'simplified', mistakes: [{ when: `${a + c}x+${b}`, error: 'symbols', say: `The factor ${a} must also multiply the ${b}.` }] }),
        num('`x =`', x, { mistakes: [{ when: `(${T}-${b})/${a + c}`, error: 'symbols', say: `Go back to the expansion: ${a} times ${b} is ${a * b}.` }, { when: String(T - a * b - (a + c)), error: 'symbols', say: 'Undo the multiplication with a division.' }], check: { expr: `${a}*(x+${b})+${c}*x`, equals: String(T), say: `Substitute: the left side becomes {r}. It must be ${T}.` } })],
      hints: ['Which part can you write in a simpler form?', 'First expand. Then combine like terms. Then undo the operations.', `Draw the rectangle ${a} by \`x + ${b}\`.`, `\`${a}x + ${a * b} + ${c1(c)}x = ${T}\``, `\`${a + c}x = ${T} - ${a * b}\``],
      solution: [`\`${a}x + ${a * b} + ${c1(c)}x = ${a + c}x + ${a * b}\``, `\`${a + c}x = ${T - a * b}\``, `\`x = ${x}\``],
    }
  }),

  family('sto.invent', 7, ['translation', 'generalisation'], (r) => {
    const x = r.int(5, 14), a = r.int(2, 6), b = r.int(3, 12), T = a * x + b
    return {
      context: 'From an equation to a story', params: { a, b, x, T }, domain: 'The value must make sense in your situation.', prompt: `Invent a realistic situation for this equation:\n\n\`${a}x + ${b} = ${T}\`\n\nEnd with a question whose answer is \`x\`.`,
      parts: [
        explain('Your situation', [
          `I say what \`x\` measures, with a unit.`, `In my situation, ${a} equal amounts of \`x\` occur.`, `The ${b} happens once and has the same unit as the total ${T}.`, 'My question asks for `x`, and the answer is not in the text.'],
          `A taxi charges a fixed fee of $${b} and $${a} for each kilometer. A ride costs $${T}. How many kilometers long is the ride? Here x is the distance in kilometers, ${a}x is the cost of the distance in dollars, and ${b} is the fee in dollars.`,
          [String(a), String(b), String(T)]),
        num('Solve the equation. Does the value fit your story?', x, { check: { expr: `${a}*x+${b}`, equals: String(T), say: `Substitute: the left side becomes {r}. It must be ${T}.` } })],
      hints: [`Which number happens once, and which one repeats?`, `Think of situations with a fixed part and a part that repeats.`, `Draw one piece of ${b} and ${a} equal unknown pieces.`, `“… costs ${b} once, and … for each …”`, `For example, ${a} equal items of unknown price and one item of $${b}.`],
      hintVisual: bars([['total', extra(1.4, String(b)), ...units(a, 'x')]], String(T)),
      solution: [`A valid story needs three things: ${a} equal amounts, one single amount of ${b}, and the total ${T}.`, 'All three terms must have the same unit. You cannot add dollars and kilometers.', `The solution is \`x = ${x}\`. If your story counts people, a value such as 3.5 is a warning.`],
    }
  }),

  family('sto.match', 7, ['translation', 'independent'], (r) => {
    const a = r.int(3, 6), b = r.int(2, 9), x = r.int(4, 12), T = a * (x + b)
    return {
      context: 'Which story fits?', params: { a, b, x, T }, domain: WHOLE, prompt: `Look at this equation:\n\n\`${a}(x + ${b}) = ${T}\``,
      parts: [
        { kind: 'choice', label: 'Which situation does it describe?', options: [
          { text: `You buy ${a} equal books and one pen of $${b}. You pay $${T}.`, error: 'relationships', say: `Here the pen appears once: \`${a}x + ${b} = ${T}\`. In the equation, the ${b} is inside the repeated block.` },
          { text: `You prepare ${a} equal kits. Each kit has one book and one pen of $${b}. You pay $${T}.`, correct: true, say: 'Correct. The block “book and pen” repeats.' },
          { text: `A book costs ${a} times as much as a pen of $${b}. Together they cost $${T}.`, error: 'relationships', say: 'Here the book has a known price. Nothing in this story repeats a sum.' }] },
        num('Price of one book, in dollars', x, { unit: 'dollars', mistakes: [{ when: `(${T}-${b})/${a}`, error: 'symbols', say: `This solves the story with one single pen.` }], check: { expr: `${a}*(x+${b})`, equals: String(T), say: `With a book of {v}, the total is {r}. It must be ${T}.` } })],
      hints: ['What does the block in the parentheses describe?', `The block \`x + ${b}\` occurs ${a} times.`, `Draw ${a} equal groups. Each group has an \`x\` and a ${b}.`, `One group costs \`${T} \\div ${a}\`.`, `\`x + ${b} = ${T / a}\``],
      hintVisual: bars(Array.from({ length: a }, (_, i) => [`kit ${i + 1}`, unit('x', 3), extra(1, String(b))])),
      solution: [`The parentheses describe one kit. There are ${a} kits.`, `One kit costs \`${T} \\div ${a} = ${T / a}\`.`, `One book costs \`${T / a} - ${b} = ${x}\`.`],
    }
  }),

  family('gen.share', 8, ['generalisation', 'symbolic'], (r) => {
    // One of the quantities is sometimes a number. The structure stays the same.
    const kk = r.int(2, 6), cc = r.int(3, 9), known = r.pick(['none', 'k', 'c'] as const)
    const K = known === 'k' ? String(kk) : 'k', C = known === 'c' ? String(cc) : 'c', K1 = known === 'k' ? String(kk + 1) : 'k + 1'
    const w = r.pick([
      { ctx: 'Two amounts, any numbers', two: 'Two amounts have the total `T`.' }, { ctx: 'Two groups, any numbers', two: 'Two groups have `T` members together.' }, { ctx: 'Two invoices, any numbers', two: 'Two invoices have the total `T`.' },
    ])
    const more = r.pick([true, false]), s = more ? '+' : '-', o = more ? '-' : '+', T = 20 * (kk + 1) + (more ? cc : -cc)
    const v = {
      ctx: w.ctx, p: `${w.two} The larger one is \`${K}\` times the smaller one, ${more ? 'plus' : 'minus'} \`${C}\`.`, ans: `(T${o}${C})/(${K1})`, e: `T/(${K1})${o}${C}`, eq: `x + ${K}x ${s} ${C} = T`, rest: `T ${o} ${C}`, dir: more ? 'Remove' : 'Add',
      test: `With \`T = ${T}\`${known === 'k' ? '' : `, \`k = ${kk}\``}${known === 'c' ? '' : `, \`c = ${cc}\``}, the smaller amount is 20.`,
    }
    return {
      context: v.ctx, params: { kk, cc }, domain: '`k > 0`, and all amounts are zero or greater.', prompt: `${v.p} Find a formula for the smaller amount.`,
      parts: [expr('Smaller amount', v.ans, { like: { T, k: kk, c: cc }, mistakes: [
        { when: v.e, error: 'symbols', say: `You divided before you corrected the total for \`${C}\`. Only one of the amounts contains it.` },
        { when: `T/(${K1})`, error: 'relationships', say: `The \`${C}\` is missing from your formula.` },
        { when: `(T${o}${C})/${K}`, error: 'quantities', say: 'The total contains the units of the larger amount and one more unit: the smaller amount itself.' }] })],
      hints: ['Choose a number for each letter. Solve that problem first.', 'Which steps did you use? Do the same steps with letters.', `Draw 1 unit, \`${K}\` units and the piece \`${C}\`.`, `\`${v.eq}\``, `${v.dir} \`${C}\` on both sides. Then divide both sides by the number of units.`],
      solution: [`Let \`x\` be the smaller amount: \`${v.eq}\`.`, `\`${known === 'k' ? K1 : '(k + 1)'}x = ${v.rest}\``, `\`x = \\frac{${v.rest}}{${K1}}\``, v.test, 'If the extra piece is 0, you get the formula for two amounts with a factor. The new formula contains the old one.'],
    }
  }, { heuristics: ['Test a small case', 'Generalize a solved case'] }),

  family('gen.solve', 4, ['symbolic', 'generalisation'], (r) => {
    const [a, b, c] = r.pick([['a', 'b', 'c'], ['m', 'n', 'p'], ['k', 'd', 'T'], ['r', 's', 't']] as const)
    const plus = r.pick([true, false]), plus2 = r.pick([true, false])
    const s = plus ? '+' : '-', o = plus ? '-' : '+', s2 = plus2 ? '+' : '-', o2 = plus2 ? '-' : '+'
    const like = { [a]: 3, [b]: 6, [c]: 30 }
    return {
      context: 'Letters for the numbers', params: {}, domain: `\`${a} ≠ 0\`.`, prompt: `Solve each equation for \`x\`. The other letters are fixed numbers.\n\n**First:** \`${a}x ${s} ${b} = ${c}\`\n\n**Second:** \`${a}(x ${s2} ${b}) = ${c}\``,
      parts: [
        expr('First: `x =`', `(${c}${o}${b})/${a}`, { like, mistakes: [{ when: `${c}/${a}${o}${b}`, error: 'symbols', say: `You divided only \`${c}\`. After the first step, the complete side \`${c} ${o} ${b}\` must be divided.` }, { when: `(${c}${s}${b})/${a}`, error: 'symbols', say: `Undo “${plus ? '+' : '−'} ${b}” with the opposite operation.` }] }),
        expr('Second: `x =`', `${c}/${a}${o2}${b}`, { like, mistakes: [{ when: `(${c}${o2}${b})/${a}`, error: 'symbols', say: `This undoes \`${b}\` first. But the last operation in the second equation is the multiplication by \`${a}\`.` }, { when: `${c}/${a}${s2}${b}`, error: 'symbols', say: `Undo “${plus2 ? '+' : '−'} ${b}” with the opposite operation.` }] })],
      hints: ['Put easy numbers in place of the letters, and solve that equation.', 'In which order is the left side calculated? You undo the last operation first.', 'Write the two chains of operations with arrows. Compare their order.', `In the first equation, begin with \`${b}\`. In the second, begin with \`${a}\`.`, 'Do each step on both complete sides. Use parentheses to keep a side together.'],
      solution: [`First: \`${a}x = ${c} ${o} ${b}\`, so \`x = \\frac{${c} ${o} ${b}}{${a}}\`.`, `Second: \`x ${s2} ${b} = \\frac{${c}}{${a}}\`, so \`x = \\frac{${c}}{${a}} ${o2} ${b}\`.`, `Both need \`${a} \\neq 0\`. The order of the operations decides the order of the steps.`],
    }
  }, { heuristics: ['Work backward'] }),

  family('gen.pattern', 8, ['generalisation', 'heuristic'], (r) => {
    const s = r.int(2, 6), f = r.int(1, 5), m = r.int(20, 40)
    const w = r.pick([
      { ctx: 'A growing molecule', p: 'A model of a chain molecule grows by one ring at a time.', o: 'atoms', o1: 'rings' },
      { ctx: 'A row of tables', p: 'A conference room adds one table at a time to a row.', o: 'seats', o1: 'tables' },
    ])
    const at = (n: number) => s * n + f
    return {
      context: w.ctx, params: { s, f, m }, domain: '`n ≥ 1`, a whole number.', prompt: `${w.p} The table shows the number of ${w.o}. The pattern continues in the same way.`,
      visual: { kind: 'table', head: [w.o1, '1', '2', '3', '4'], rows: [[w.o, ...[1, 2, 3, 4].map((n) => String(at(n)))]] },
      parts: [
        expr(`Number of ${w.o} for \`n\` ${w.o1}`, `${s}n+${f}`, { mistakes: [
          { when: `n+${s}`, error: 'generalisation', say: `This says that \`n\` ${w.o1} have only ${s} more ${w.o} than ${w.o1}. Each step adds ${s}. After \`n\` steps the ${s} has been added many times.` },
          { when: `${s}n`, error: 'generalisation', say: `The steps are right. But for \`n = 1\` you get ${s}, and the table says ${at(1)}.` },
          { when: `${s}n+${at(1)}`, error: 'generalisation', say: `You started with the value for \`n = 1\` and then counted that step again. Test your rule with \`n = 1\`.` }] }),
        num(`Number of ${w.o} for ${m} ${w.o1}`, at(m), { units: [w.o] }),
        explain('Why does the rule work for every `n`?', ['I explain where the repeated amount comes from.', 'I explain where the constant comes from.', 'I use the way in which the pattern grows, not only the numbers in the table.'], `Each new step adds ${s}, so n steps contribute ${s} times n. The first value is ${at(1)}, which is ${f} more than ${s}. This ${f} is present from the beginning and never repeats. So the rule is ${s}n + ${f}. It depends on the way the pattern grows, and that does not change.`, [String(s)])],
      hints: ['What changes from one column to the next? What stays the same?', `Each step adds the same amount.`, `Extend the table to the left: what would the value be for 0?`, `For 0 the value would be ${f}.`, `Each of the \`n\` steps adds ${s}.`],
      hintVisual: { kind: 'table', head: [w.o1, '0', '1', '2', '3', '4'], rows: [[w.o, String(f), ...[1, 2, 3, 4].map((n) => String(at(n)))]] },
      solution: [`Each step adds ${s}. So the rule contains \`${s}n\`.`, `For \`n = 1\`, \`${s}n\` gives ${s}, but the value is ${at(1)}. The constant ${f} is missing.`, `Rule: \`${s}n + ${f}\`. For ${m}: ${at(m)}.`],
    }
  }, { heuristics: ['Look for a pattern', 'Construct a table'] }),
]
