<img src="assets/icon.svg" width="64" height="64" alt="">

# Mathematical Thinking Lab

A web application that teaches adults to think mathematically. The learner starts from concrete situations, builds a visual model, and then writes the mathematics.

![A wrong model gets a comment about its error](docs/practice.png)

## Status

This is a pilot. The complete curriculum is designed (18 modules, 125 micro-skills). Modules 1 to 4 are built, with a diagnostic, 12 lessons, generated exercises, a laboratory, reviews and module assessments. The next step is a test with the learner, not more content. See the [pilot plan](docs/pilot-plan.md).

Open it at <https://mathlab.musel.dev>.

## Run

You need Node 22.

```sh
npm install
npm run dev
```

Your progress stays in your browser. Use **Settings** to save it to a file.

## Check

```sh
npx playwright install chromium   # once
npm run check
```

## Documents

- [Pedagogical design](docs/pedagogy.md)
- [Curriculum matrix](docs/curriculum-matrix.md): micro-skills, prerequisites, books
- [Architecture](docs/architecture.md): how to add families and modules
- [Pilot plan](docs/pilot-plan.md)
- [Design](DESIGN.md)

## Content

All exercises and texts are original. The books supply only the order of topics and the section references.
