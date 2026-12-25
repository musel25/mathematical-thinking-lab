import type { Template } from '../types'
import { explain, family } from './kit'

/** Open modeling tasks. They follow the modeling cycle that the COMAP and SIAM GAIMME report describes. */
export const projects: Template[] = [
  family('rel.project', 9, ['independent', 'transfer', 'generalisation'], (r) => {
    const c = r.pick([
      { ctx: 'Open modeling: gloves for a clinic', p: 'A small clinic asks you: “How many boxes of gloves must we order for next month?” You receive no other information.', e: 'I assume that the clinic works 22 days and sees 30 patients per day. Let p be the pairs of gloves per patient. I estimate p = 2. The clinic needs 22 · 30 · 2 = 1,320 pairs, or 2,640 gloves. With 100 gloves in a box, that is 26.4, so I order 27 boxes. The number of patients matters most: 20% more patients need 20% more gloves, about 32 boxes. I did not include gloves that tear. I would check the use of one normal week and compare.' },
      { ctx: 'Open modeling: water for an event', p: 'You organize an outdoor day for a group. You must decide how much water to buy. You receive no other information.', e: 'I assume 80 people, 6 hours, and 0.4 L per person per hour on a warm day. Water = people · hours · rate = 80 · 6 · 0.4 = 192 L. With bottles of 1.5 L, this is 128 bottles. On a hot day I would use 0.7 L, which gives 336 L. The rate matters most and it is my least certain number, so I would look for a medical recommendation. The model ignores water that people bring.' },
      { ctx: 'Open modeling: own or rent', p: 'A friend asks: “Do I need to buy a bicycle, or is it better to rent one for each trip?” You receive no other information.', e: 'I assume a price of $400, repairs of $60 per year and a rental price of $5 per trip. Let n be the number of trips in 3 years. Buying costs 400 + 180 = 580 dollars. Renting costs 5n. Equal costs: 5n = 580, so n = 116 trips, about 39 per year. With fewer trips, renting is cheaper. The rental price matters most. I ignored the resale value, which makes buying better. My friend should count the trips of one month.' },
    ])
    return {
      context: c.ctx, params: {}, domain: 'You choose and state the assumptions.', prompt: `${c.p}\n\nThere is no single correct answer. Construct a model that another person can check.`,
      parts: [explain('Your model', [
        'I state the question as a quantity with a unit.', 'I list my assumptions, and I say which of them are estimates.', 'I define variables and write a relationship between them.', 'I calculate a result and interpret it in the situation.', 'I say which assumption changes the result most.', 'I name a limit of the model, and how I would check it.'], c.e, ['assume|assumption|suppose|estimate'])],
      hints: ['Which number, in which unit, would answer the question?', 'Which quantities make the answer larger? Which make it smaller?', 'Draw a box for the answer. Draw arrows from each quantity that influences it.', 'Give each quantity a letter, and connect the letters with operations.', 'Begin with a rough estimate for one day or one person.'],
      solution: ['Question → assumptions → relationship → result → interpretation → criticism. Then improve the model.', 'A model with clear assumptions and a wrong estimate is easy to repair. A result without assumptions is not.'],
    }
  }, { challenge: true, heuristics: ['State assumptions', 'Estimate', 'Test the influence of each quantity'] }),
]
