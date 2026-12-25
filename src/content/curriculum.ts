export interface Skill {
  id: string
  module: number
  name: string
  needs: string[]
  refs: string[]
}
export interface Module {
  n: number
  stage: number
  title: string
  aim: string
  modelling: string
  skills: Skill[]
}

export const STAGES = [
  'Foundations of mathematical thinking',
  'Elementary mathematical modeling',
  'Deep algebraic thinking',
  'Extended mathematical reasoning',
  'Advanced integration',
] as const

/** Modules that have lessons and exercises. The other modules are designed and mapped only. */
export const PILOT = [1, 2, 3, 4]

const mod = (stage: number, n: number, title: string, aim: string, modelling: string, rows: string): Module => ({
  stage, n, title, aim, modelling,
  skills: rows.trim().split('\n').map((r) => {
    const [id, name, needs, refs] = r.split('|').map((s) => s.trim())
    const words = (s?: string) => (s ? s.split(' ').filter(Boolean) : [])
    return { id: id!, module: n, name: name!, needs: words(needs), refs: words(refs) }
  }),
})

export const MODULES: Module[] = [
  mod(1, 1, 'Quantities, parts and comparisons', 'See a situation as quantities with relationships between them.', 'Audit a budget with missing entries', `
pw | Relate parts and a whole | | F3 G2 A1.2
cmp | Compare by difference | pw | F1 A1.5
sd | Find two quantities from a sum and a difference | cmp | F1 F4 A5.4
chg | Follow a quantity through changes | pw | F3 A15.4
rel | Separate useful, useless and missing information | pw | F7 O3.1
list | List possibilities systematically | pw | F5 A15.2`),
  mod(1, 2, 'Groups and multiplicative relationships', 'Distinguish “more than” from “times as much”.', 'Plan supplies for a small laboratory', `
grp | Give division its two meanings | pw | F2 A1.7 G5
tim | Compare by a factor | grp cmp | F2 A1.3
tot | Split a total into equal units | tim | F2 F4 A5.4
avm | Tell additive from multiplicative structure | tot sd | F1 F2 F4
mix | Combine a factor and a difference | avm | F4 A5.4
gap | Count groups, gaps and remainders | grp | F8 G6 A15.3`),
  mod(1, 3, 'Why arithmetic rules work', 'Use structure to transform calculations and to justify each transformation.', 'Check a colleague’s spreadsheet formulas', `
ord | Reorder and regroup sums and products | pw grp | G2 G3 G8 A1.2 A1.3
dis | Distribute and factor | ord | G11 A1.3 O1.9
inv | Undo operations | chg grp | A1.5 A1.7 A15.4
bal | Keep an equality balanced | inv | A5.2 G46 O2.1 O2.2
eqv | Control order with parentheses | ord | G10 A1.1 O1.2
ctr | Refute a false rule with a counterexample | dis eqv | G8 G11 G62`),
  mod(1, 4, 'Unknowns and mathematical language', 'Name an unknown quantity and state relationships with symbols.', 'Compare two service contracts', `
var | Choose and define a variable | tot | G12 A5.1 O1.2
trn | Translate relationships into expressions | var avm | A5.1 O1.2 G12
evl | Evaluate and interpret an expression | trn eqv | A5.1 G31
lik | Expand and combine like terms | dis var | A5.1 G11 G12
mod | Construct and solve an equation | trn bal lik mix | A5.2 A5.4 O2.4 O3.1
sto | Turn an equation into a situation | mod | A5.4
gen | Generalize with letters | mod | G12 F6 A15.1`),
  mod(2, 5, 'Negative numbers, fractions and decimals', 'Extend the number system when a situation demands it.', 'Track fluid balance through a day', `
neg.line | Locate and order negative numbers | bal | A1.4 G13 O1.3
neg.add | Add and subtract negative numbers | neg.line | A1.5 G13 O1.3
neg.mul | Justify the sign rules for products | neg.add dis | G14 A1.4 O1.4
fr.mean | Read a fraction as a part, a quotient and an operator | grp | A4.1 G15 O1.5
fr.eq | Compare and simplify fractions | fr.mean | A4.5 A4.6 G15
fr.add | Add and subtract fractions | fr.eq | A4.7 A4.8 G15 O1.6
fr.mul | Multiply and divide by fractions | fr.eq inv | A4.2 A4.3 A1.6 G15
dec | Connect decimals, fractions and rounding | fr.eq | A6.1 A6.2 A6.3 A6.4 O1.7`),
  mod(2, 6, 'Linear equations', 'Model one unknown and solve with a justified method.', 'Find the break-even point of a clinic', `
lin.one | Solve with inverse operations | mod neg.add | A5.2 O2.1 O2.2
lin.both | Solve with the unknown on both sides | lin.one | A5.3 O2.3 O2.4
lin.frac | Solve with fractional coefficients | lin.both fr.mul | O2.5 A5.3
lin.case | Recognize no solution and infinitely many solutions | lin.both | G46 G47
lin.model | Model a multi-step situation | lin.both | A5.4 O3.1
lin.form | Rearrange a formula | lin.both gen | O2.6`),
  mod(2, 7, 'Ratios, rates and percentages', 'Reason about quantities that change together.', 'Calculate dilutions and doses', `
rat.mean | Represent a ratio with units | tot fr.mean | A7.1 F2
rat.many | Share in a multi-way ratio | rat.mean | A7.2
rat.prop | Decide if a relationship is proportional | rat.mean | A7.3 O8.7
rat.conv | Convert units | rat.prop | A7.4 O1.10
rat.speed | Reason with speed | rat.prop | A7.5 O3.5
rat.other | Reason with density, price and work rates | rat.speed | A7.6 O8.8
pct.mean | Read a percentage as an operator | rat.prop dec | A8.1 A8.2 O3.2
pct.chg | Chain and reverse percentage changes | pct.mean | A8.3
mixt | Model mixtures and concentrations | pct.mean lin.model | O3.3`),
  mod(2, 8, 'Systems, inequalities and constraints', 'Use several relationships at the same time.', 'Plan a diet within limits', `
sup | Solve by supposition | avm | F9
rep | Solve by replacement | tot | F10
sys.mean | Read a system as simultaneous conditions | lin.model | O5.1
sys.sub | Solve by substitution | sys.mean rep | O5.2
sys.elim | Solve by elimination | sys.sub sup | O5.3
sys.app | Model with several unknowns | sys.elim | O5.4 O5.5
ineq | Solve and represent an inequality | lin.both | A5.5 O2.7
ineq.app | Model limits and feasible choices | ineq | O3.6 O5.6`),
  mod(2, 9, 'Functions and graphs', 'Describe how one quantity depends on another.', 'Model a cooling curve from data', `
fun.dep | Describe dependence with words, tables and rules | gen evl | O4.1
fun.graph | Read and construct graphs | fun.dep | O4.1 A13.3
fun.line | Graph a linear relationship | fun.graph lin.form | O4.2 O4.3
fun.slope | Read slope as a rate of change | fun.line rat.other | O4.4 O4.5
fun.fit | Find a line from conditions | fun.slope sys.sub | O4.6
fun.meet | Connect intersections with systems | fun.fit | O5.1
fun.var | Compare direct and inverse variation | fun.slope | O8.9`),
  mod(3, 10, 'Divisibility and number systems', 'Look inside the integers.', 'Design gears and repeating schedules', `
num.mult | Reason with multiples and remainders | gap | A3.1 G6
num.test | Justify divisibility tests | num.mult dis | A3.2 G4
num.prime | Factor into primes | num.mult | A3.3 A3.4
num.div | Count divisors | num.prime list | A3.6
num.gcd | Use common divisors and multiples | num.prime | A3.5 A3.7
num.base | Write numbers in other bases | num.mult | G4 G7`),
  mod(3, 11, 'Powers and roots', 'Extend repeated multiplication until it breaks, and repair it.', 'Compare sizes from cells to planets', `
pow.mean | Read and compare powers | ord | A2.1 A2.2 A4.4 G16 G17
pow.law | Derive the laws of exponents | pow.mean gen | G20 G21 O6.2
pow.neg | Justify zero and negative exponents | pow.law neg.add | A2.3 A2.4 G18 G19 O6.7
pow.sci | Use scientific notation | pow.neg dec | O6.7 G17 G19
root.sq | Define and estimate square roots | pow.mean | A9.1 A9.2 G49 O9.1
root.op | Operate with square roots | root.sq | A9.3 G50 O9.2 O9.4
root.gen | Extend to higher roots and rational exponents | root.op pow.neg | G63 G64 O9.7 O9.8`),
  mod(3, 12, 'Polynomials and factoring', 'Treat expressions as objects with their own arithmetic.', 'Optimize a sheet-metal box', `
pol.op | Add and multiply polynomials | lik pow.law | G28 G30 O6.1 O6.3
pol.id | Prove and use the square and difference identities | pol.op | G22 G23 G24 O6.4
pol.cube | Expand higher powers of a sum | pol.id | G25 G26 G27
pol.fac | Factor by structure | pol.id dis | G32 O7.1 O7.4
pol.tri | Factor trinomials | pol.fac | G53 O7.2 O7.3
pol.rat | Simplify rational expressions and state the domain | pol.fac fr.add | G33 G35 O8.1 O8.2
pol.div | Divide polynomials and interpret the remainder | pol.op | G36 G37 O6.6
pol.eq | Decide when polynomials are equal | pol.op | G29 G31 G38`),
  mod(3, 13, 'Patterns and progressions', 'Move from a pattern to a rule and then to a proof.', 'Model loan and dose accumulation', `
seq.rule | Find explicit and recursive rules | gen | F6 A15.1
seq.ar | Work with arithmetic progressions | seq.rule | G39
seq.arsum | Derive arithmetic sums | seq.ar ord | G40 F7
seq.geo | Work with geometric progressions | seq.rule pow.law | G41 G44
seq.geosum | Derive geometric sums | seq.geo pol.fac | G42 G45
seq.mix | Solve mixed progression problems | seq.arsum seq.geosum | G43`),
  mod(3, 14, 'Quadratic equations', 'Connect roots, coefficients and graphs.', 'Predict the path of a projectile', `
quad.zero | Solve by factoring | pol.tri | O7.6 G51
quad.sq | Complete the square | quad.zero pol.id root.op | G49 G51 O10.1 O10.2
quad.form | Derive and use the general formula | quad.sq | G54 G55 O10.3
quad.vieta | Relate roots and coefficients | quad.zero | G52
quad.graph | Interpret the graph of a quadratic | quad.sq fun.graph | G57 O10.5
quad.app | Model with quadratics | quad.form | O10.4
quad.red | Reduce other equations to quadratics | quad.form | G60 G61`),
  mod(3, 15, 'Inequalities, means and proof', 'Prove statements that hold for every value.', 'Choose the best container shape', `
prf.ineq | Prove an inequality | pol.id ineq | G65
prf.quad | Solve quadratic inequalities | quad.graph ineq | G58
prf.mean | Compare the arithmetic and geometric means | prf.ineq root.sq | G66 G67 G69
prf.opt | Optimize with an inequality | prf.mean quad.graph | G66 G70
prf.other | Use quadratic and harmonic means | prf.mean rat.speed | G71 G72`),
  mod(4, 16, 'Geometry and spatial reasoning', 'Use diagrams as arguments.', 'Estimate surface area for heat loss', `
geo.ang | Reason with angles and parallel lines | mod | A10.1 A10.2
geo.poly | Find angles in polygons | geo.ang gen | A10.3
geo.per | Measure length and perimeter | mod | A11.1 O3.4
geo.area | Derive area by decomposition | geo.per dis | A11.2 F11
geo.circ | Measure circles | geo.area rat.prop | A11.3
geo.pyth | Prove and use the Pythagorean theorem | geo.area root.sq | A12.1 O3.4
geo.tri | Use special triangles and similarity | geo.pyth rat.prop | A12.2 O8.7
geo.quad | Classify quadrilaterals | geo.ang | A12.3
geo.vis | Visualize solids and sections | geo.area | F11`),
  mod(4, 17, 'Data, counting and probability', 'Quantify variation and uncertainty.', 'Interpret a diagnostic test', `
dat.mean | Choose and calculate a summary of data | mod | A13.1
dat.lim | Criticize a summary of data | dat.mean | A13.2 A13.3
cnt.add | Count with sums, differences and overlaps | list | A14.1
cnt.mul | Count with products | cnt.add grp | A14.2
cnt.case | Count by cases | cnt.mul | A14.3
cnt.pair | Count pairs and selections | cnt.mul seq.arsum | A14.4
prb.eq | Calculate probability from equal outcomes | cnt.pair fr.mean | A14.5
prb.cond | Update a probability with information | prb.eq pct.mean | A14.5`),
  mod(5, 18, 'Integration and open modeling', 'Work without knowing the method in advance.', 'Complete a modeling report with stated assumptions', `
int.pick | Select and combine heuristics | sup rep gen | F5 F6 F7 F8 F9 F10 A15.1 A15.2 A15.3 A15.4
int.inv | Find invariants | num.mult gen | G62
int.ext | Use extremes and symmetry | prf.ineq | G61 G69
int.prove | Write a complete argument | prf.ineq | G62 G65
int.gen | Extend a solved problem | int.pick | G43
int.model | Complete a full modeling cycle | fun.fit sys.app ineq.app | O3.1`),
]

/** Runs beside the modules from the first day. It has no lessons: the learner looks, predicts and then tries. */
export const INTUITION: Module = mod(0, 0, 'Mathematical intuition', 'See, estimate and predict before you calculate.', '', `
est | Estimate an amount | | F5
mag | Feel how large a number is | | G17
shp | See shapes and how they change | | F11 A11.2
pat | See how a pattern grows | | F6 A15.1
cha | Predict how things change together | | O4.1 A13.3
luk | Judge chance | | A14.5
sta | Find what stays the same | | F7 A15.3`)
export const INTUITION_TEXT: Record<string, string> = {
  est: 'How many are there? About how much is it? You look for a good size, not for an exact result.',
  mag: 'Is a million close to a billion? You place numbers and follow things that double.',
  shp: 'You cut, stretch and compare shapes. Which one is larger, and what happens to its edge?',
  pat: 'You see three figures, and you predict the hundredth one.',
  cha: 'Water rises, a person rides home, more people share the work. You predict the picture before you have a formula.',
  luk: 'Which wheel is better? Is a tail “due” after six heads? You judge, and then you run the experiment.',
  sta: 'Everything moves, but one thing does not change. When you find it, a hard question becomes easy.',
}

export const SKILLS = Object.fromEntries([...MODULES, INTUITION].flatMap((m) => m.skills.map((s) => [s.id, s]))) as Record<string, Skill>
export const PILOT_SKILLS = MODULES.filter((m) => PILOT.includes(m.n)).flatMap((m) => m.skills)
export const INTUITION_SKILLS = INTUITION.skills
export const moduleOf = (skill: string) => MODULES[SKILLS[skill]!.module - 1] ?? INTUITION
