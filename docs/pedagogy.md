# Pedagogical design

This document defines the method. The data in `src/content` and the rules in `src/engine` implement it. The [curriculum matrix](curriculum-matrix.md) lists all micro-skills, prerequisites, book sections and exercise families.

## Goal

The learner models and solves an unfamiliar problem without help. A finished lesson, a high number of exercises or a long visit is not evidence of this.

## Path through an idea

Every lesson has 13 parts in a fixed order: situation, exploration, picture, symbols, definition, worked example, varied practice, symbols only, a flawed solution, transfer, challenge, generalization, and an assessment without help.

- The learner writes an idea before the platform shows one. After the comparison, the idea stays visible in a short form.
- The picture comes before the letter. The letter comes before the rule.
- The practice changes one feature at a time. For example, “3 more than” becomes “3 times as many”.
- The worked example starts empty and asks for the first step. Then it shows one step at a time. The next problems remove the support.
- Each lesson has one or two skills. If a lesson needs more, divide it.
- The last part gives no hints and no feedback until the learner finishes it.

## Intuition

An equation describes a structure that the learner already sees. The intuition strand trains this first look. It runs beside the modules from the first day.

| Skill | The learner |
| --- | --- |
| Estimate an amount | finds a good size with groups, easy numbers and chains of facts |
| Feel how large a number is | places numbers on a line, and follows doubling |
| See shapes and how they change | separates length, area and volume |
| See how a pattern grows | predicts a far figure from the structure of the first three |
| Predict how things change together | connects a situation with the form of a graph |
| Judge chance | separates chance from memory, share from number, and small from large samples |
| Find what stays the same | solves with an invariant instead of a long search |

- The learner decides first and calculates later. The question asks for a judgment, a place on a line or a size.
- An estimate has a range of good answers. The feedback gives the direction, not the value.
- After the answer, many problems have an experiment: repeat a chance event, or fill the glass.
- Feedback and hints follow the same rules as everywhere else.

## Diagnostic

The diagnostic has 15 to 23 problems. Seven of them are one look at each intuition skill, between the questions about models. Each module asks two questions. It asks two more only when both are solved. One problem for each skill is a first look and not a measurement, and the result page says so.

## Exercise families

An exercise belongs to a family (`skill.name`). A family has one mathematical structure, one level, and a generator for numbers and contexts. The identifier `avm.pair#12` always gives the same problem.

The answer has parts, and each part gets its own verdict. A learner can have a correct model and a wrong calculation. The kinds of parts are: number, expression, model (meaning of x plus equation), system, set of all solutions, bar model, choice, place on a line, estimate with a range, find the error, counterexample, and explanation.

All exercises are original. The books supply the order of ideas and the section references. No exercise comes from a book.

## Nine levels

| Level | Name | The learner |
| --- | --- | --- |
| 1 | Concrete intuition | works with real quantities |
| 2 | Visual modeling | builds or reads a bar model |
| 3 | Symbolic translation | changes between words and symbols |
| 4 | Mathematical manipulation | transforms expressions and solves equations |
| 5 | Structural variation | sees what a small change does |
| 6 | Multiple relationships | connects several conditions |
| 7 | Inverse problems | goes from the result to the situation |
| 8 | Generalization and justification | explains why a statement is always true |
| 9 | Nonroutine transfer | finds a strategy without a suggestion |

The platform goes up one family after an unaided success. After two failures in a row, it goes one family down and then returns.

## Help

1. A wrong answer gets a comment about the error. It never gets the solution.
2. Five hints go from general to specific: orienting question, relationship, partial picture, start of the model, first step.
3. The full reasoning becomes available after five hints or three checks with an error.
4. After the full reasoning, the platform gives a new problem with the same structure.
5. An answer that the platform cannot read is not an error. The learner corrects the notation without a penalty.
6. Unfinished work is saved with its errors and hints. A reload does not remove them.

A problem with help counts as practice. It does not count as evidence of mastery.

## Nine types of error

Understanding, quantities, relationships, variables, equation, symbols, calculation, verification, generalization. Each family lists likely wrong answers with the reason. If no listed mistake fits, the grader uses the structure of the answer. The error notebook groups corrections by type and offers a new problem of the same family.

## Evidence and mastery

Only the first attempt at a new problem is evidence. A few problems have only one version. They can return and count again after 3 days, if the learner did not solve them without help. A module is mastered when all six criteria are met:

1. At least 85% without help in **every** micro-skill, in the last 8 new problems, with 4 or more problems from 2 or more families.
2. An explanation of why a procedure works.
3. A solved problem without a suggested strategy.
4. An error found in a line of reasoning.
5. Success after 3 days or more, in every micro-skill.
6. Transfer to a different context.

The learner can change the thresholds in Settings. The number 85% is a starting value, not a scientific constant.

The learner assesses explanations with a list of criteria. An example appears when the other parts of the problem are complete. The platform cannot judge a proof. It says so on the page.

The eleven competencies have separate values. The platform shows a value only after 4 problems. It makes no claim about olympiad ability.

## Daily session and review

A session of 60 minutes has six phases: a look (5), review (10), discovery (15), deliberate practice (15), mixed problems (10), reflection (5). The learner can change the length. Reviews return after 1, 3, 7, 14 and 30 days. A failed review goes one interval back and returns the next day. Practice prefers the weakest competency.

## Limits

- The wrong answers in the families come from known patterns in teaching practice. They do not come from data about this learner.
- The hints are fixed for each family. They do not read the learner's text.
- The effect on learning is not proven. See the [pilot plan](pilot-plan.md).
