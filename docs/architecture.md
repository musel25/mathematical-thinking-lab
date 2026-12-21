# Architecture

A static React application. There is no server and no account. Progress stays in `localStorage`. The learner can save it to a file and restore it.

```
src/math      exact numbers, parser, algebra    knows nothing about learning
src/content   curriculum, lessons, exercises    data and generators
src/engine    grading, mastery, planning        pure functions of (state, time)
src/ui        pages and components              no rules about learning
```

Each layer uses only the layers above it in this list. There is one exception: `content/registry.ts` calls the grader to remove listed mistakes that equal the right answer for some numbers.

## Decisions

- **Exact arithmetic.** Numbers are fractions of `BigInt`. Two expressions are equal when their canonical polynomials are equal. The grader never compares text or decimals.
- **Same model, not same solution.** `x + 2 = 22` and `x + 3x = 80` have the same solution. Only equations with the same relationship count as the same model.
- **One log.** The list of attempts is the only evidence. Mastery, reviews and statistics are calculated from it. A change of a threshold applies to the complete history.
- **Stable identifiers.** `family#seed` recreates an exercise. If you change the structure of a family, give it a new name, because old attempts refer to it.

## Add a family

1. Add `family('skill.name', level, competencies, (r) => ({ ... }))` in the file of the module.
2. Choose values that give valid answers for each seed. Write the domain.
3. Add likely mistakes, five hints and the full solution.
4. Run `npm test`. For many seeds, the tests check that the ideal answer passes, that listed mistakes fail, and that the text is complete.

## Add a module

1. The micro-skills exist in `curriculum.ts`. Add the module number to `PILOT`.
2. Add families for each micro-skill, and lessons with the 13 parts.
3. Add a group to `DIAGNOSTIC` in `engine/plan.ts`.
4. Run `npm run docs:matrix`, then `npm run check`.

## Tests

- `npm test`: algebra, grading, all families, curriculum graph, mastery and planning.
- `npm run test:e2e`: learning flows in Chromium, accessibility rules (axe) and page widths from 320 to 1920 pixels. It needs `npm run build` first.
- `npm run check`: everything. CI runs the same command.

## Deployment

`./deploy/deploy.sh` builds the current commit and copies it to the server as a new release. It then changes one link, checks the live site, and goes back if the check fails. The working tree must be clean. The nginx site is in `deploy/nginx.conf`.
