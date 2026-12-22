# Architecture

A static React application with a small accounts server. Progress always lives in `localStorage` first. With an account, a copy also goes to the server. The application works without an account and without a connection.

```
src/math      exact numbers, parser, algebra    knows nothing about learning
src/content   curriculum, lessons, exercises    data and generators
src/engine    grading, mastery, planning        pure functions of (state, time)
src/ui        pages and components              no rules about learning
server        accounts and saved progress       Node only, no dependencies
```

Each layer uses only the layers above it in this list. There is one exception: `content/registry.ts` calls the grader to remove listed mistakes that equal the right answer for some numbers.

## Decisions

- **Exact arithmetic.** Numbers are fractions of `BigInt`. Two expressions are equal when their canonical polynomials are equal. The grader never compares text or decimals.
- **Same model, not same solution.** `x + 2 = 22` and `x + 3x = 80` have the same solution. Only equations with the same relationship count as the same model.
- **One log.** The list of attempts is the only evidence. Mastery, reviews and statistics are calculated from it. A change of a threshold applies to the complete history.
- **Stable identifiers.** `family#seed` recreates an exercise. If you change the structure of a family, give it a new name, because old attempts refer to it.

## Accounts

`server/api.mjs` stores usernames, password hashes (scrypt) and one progress document for each account in SQLite. Nobody can register from the website. The owner runs:

```sh
deploy/account.sh add <username>      # prints a link that works once, for 14 days
deploy/account.sh reset <username>    # a new link, for a forgotten password
deploy/account.sh list
deploy/account.sh remove <username>   # deletes the account and its progress
```

The person opens the link and chooses a password. No email address is necessary.

Each saved document has a revision. If another device saved first, the browser joins both logs of attempts and saves again (`src/engine/sync.ts`). A deletion raises the `epoch`, so that an old copy on another device does not come back.

To test accounts in development, start the server with your own database, then run `npm run dev`:

```sh
MATHLAB_ORIGIN=http://localhost:5173 MATHLAB_DATABASE=/tmp/lab.sqlite node server/api.mjs serve
```

## Intuition

The intuition skills are module 0 in `curriculum.ts`. They have no lessons, no criteria and no prerequisites. Their families are in `exercises/intuition.ts`. A family can have an experiment (`after`) that appears when the learner finishes. The daily warm-up and the mixed round choose the skill that the learner used least. `LOOKS` in `engine/plan.ts` gives the seven intuition questions of the diagnostic.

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

`./deploy/deploy.sh` builds the current commit and copies it to the server as a new release. It then changes one link, checks the live site, and goes back if the check fails. The working tree must be clean. If `server/api.mjs` changed, the script also replaces it and restarts the service. The nginx site is in `deploy/nginx.conf`, and the service is in `deploy/mathlab-api.service`. The database is `/var/lib/mathlab/progress.sqlite` on the server.
