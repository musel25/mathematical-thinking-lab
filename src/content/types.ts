/**
 * Learning objects. This file holds the contract between content, adaptive logic and interface.
 * Text fields accept `latex` between backticks and **bold**.
 */
export const COMPETENCIES = {
  intuition: 'Mathematical intuition',
  numerical: 'Numerical intuition',
  visual: 'Visual representation',
  translation: 'Mathematical translation',
  formulation: 'Equation formulation',
  symbolic: 'Symbolic manipulation',
  independent: 'Independent problem-solving',
  heuristic: 'Heuristic reasoning',
  generalisation: 'Generalization',
  transfer: 'Transfer to new contexts',
  retention: 'Long-term retention',
} as const
export type Competency = keyof typeof COMPETENCIES

export const ERRORS = {
  understanding: 'Understanding the problem',
  quantities: 'Identifying quantities',
  relationships: 'Recognizing relationships',
  variables: 'Selecting variables',
  equation: 'Constructing the equation',
  symbols: 'Manipulating symbols',
  calculation: 'Numerical calculation',
  verification: 'Verification',
  generalisation: 'Generalization',
} as const
export type ErrorKind = keyof typeof ERRORS

export const LEVELS = [
  'Concrete intuition',
  'Visual modeling',
  'Symbolic translation',
  'Mathematical manipulation',
  'Structural variation',
  'Multiple relationships',
  'Inverse problems',
  'Generalization and justification',
  'Nonroutine transfer',
] as const
export type Level = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9

export type Tone = 'known' | 'unit' | 'extra' | 'ghost'
export type Point = [x: number, y: number]
/** A figure on squared paper. All panels of one picture have the same scale. */
export interface Panel {
  label?: string
  w: number
  h: number
  polys: { points: Point[]; tone: Tone }[]
}
/** One chance experiment: `size` tries, each with the probability `p`. */
export interface Trial {
  name: string
  p: number
  size: number
}
export type Visual =
  | { kind: 'bars'; rows: { label: string; parts: { w: number; label?: string; tone: Tone }[] }[]; total?: string; caption?: string }
  | { kind: 'line'; min: number; max: number; marks: { at: number; label: string }[]; jumps?: { from: number; to: number; label: string }[]; caption?: string }
  | { kind: 'balance'; left: string[]; right: string[]; caption?: string }
  | { kind: 'table'; head: string[]; rows: string[][]; caption?: string }
  /** Rows of objects next to the same objects after a quarter turn. */
  | { kind: 'array'; rows: number; cols: number; caption?: string }
  /** The two versions of the bat-and-ball problem, drawn to scale with the same total. */
  | { kind: 'twins'; caption?: string }
  /** With `ratio` (length divided by height), the rectangle is drawn to scale. */
  | { kind: 'dots'; n: number; seed: number; marked?: number; caption?: string }
  /** `about` is the text for a screen reader. */
  | { kind: 'shapes'; panels: Panel[]; about: string; caption?: string }
  | { kind: 'curve'; points: Point[]; x: string; y: string; about: string; xs?: number[]; ys?: number[]; caption?: string }
  /** A vessel from the side: the widths from the bottom to the top. */
  | { kind: 'vessel'; widths: number[]; live?: boolean; caption?: string }
  | { kind: 'spinners'; panels: { label: string; parts: Tone[] }[]; caption?: string }
  | { kind: 'trials'; event: string; runs: Trial[]; caption?: string }
  | { kind: 'area'; ratio?: number; side: string; widths: { label: string; w: number; product: string; tone?: Tone }[]; caption?: string }

export interface Mistake {
  /** Matched by mathematical equivalence, never by spelling. */
  when: string
  error: ErrorKind
  say: string
}

interface PartBase {
  label: string
}
export type Part = PartBase &
  (
    | {
        kind: 'number'
        answer: string
        unit?: string
        units?: string[]
        round?: number
        mistakes?: Mistake[]
        /** Puts the learner's own value x back into the situation. {v} is the value and {r} is the result. */
        check?: { expr: string; equals: string; say: string }
      }
    | { kind: 'expression'; answer: string; form?: 'simplified' | 'factored'; /** Test values that fit the situation. */ like?: Record<string, number>; mistakes?: Mistake[] }
    | {
        kind: 'model'
        options: { define: string; equation?: string; say?: string }[]
        mistakes?: Mistake[]
      }
    | { kind: 'system'; unknowns: Record<string, string>; equations: string[] }
    | { kind: 'set'; answer: number[]; rule: string }
    | { kind: 'bars'; rows: { label: string; units: number; extra: number; why: string }[] }
    /** A point on a line without numbers in between. `slack` is a share of the complete line. */
    | { kind: 'place'; min: number; max: number; ends: [string, string]; answer: number; slack: number; say: string }
    /** An estimate is good when it is at most `factor` times too large or too small. */
    | { kind: 'estimate'; answer: number; factor: number; say: string }
    | { kind: 'choice'; options: { text: string; visual?: Visual; correct?: boolean; error?: ErrorKind; say: string }[] }
    | { kind: 'find-error'; steps: string[]; wrong: number; error: ErrorKind; why: string }
    | { kind: 'counterexample'; left: string; right: string }
    | { kind: 'explain'; criteria: string[]; exemplar: string; mention?: string[] }
  )

export interface Exercise {
  id: string
  template: string
  skill: string
  level: Level
  /** Short neutral name of the situation. It must not reveal the strategy. */
  context: string
  competencies: Competency[]
  prompt: string
  visual?: Visual
  params: Record<string, number>
  domain: string
  parts: Part[]
  solution: string[]
  /** Orienting question, relationship, partial picture, start of the model, first step. */
  hints: [string, string, string, string, string]
  hintVisual?: Visual
  /** Something to try after the answer. */
  after?: Visual
  heuristics?: string[]
}

export interface Template {
  id: string
  skill: string
  level: Level
  competencies: Competency[]
  heuristics?: string[]
  /** Nonroutine: shown in the challenge center without a skill name. */
  challenge?: boolean
  /** One fixed instance. `follow` names the template that supplies a structurally equivalent problem. */
  follow?: string
  make: (r: Rng) => Omit<Exercise, 'id' | 'template' | 'skill' | 'level' | 'competencies' | 'heuristics'>
}

export interface Rng {
  int: (min: number, max: number) => number
  pick: <T>(xs: readonly T[]) => T
}

export const LESSON_PARTS = {
  situation: 'The situation',
  explore: 'Explore first',
  picture: 'Picture it',
  symbols: 'Write it',
  definition: 'Name it',
  worked: 'A worked example',
  practice: 'Vary it',
  symbolic: 'Symbols only',
  mistake: 'Find the flaw',
  transfer: 'Somewhere else',
  challenge: 'Harder ground',
  generalise: 'Generalize and verify',
  assess: 'On your own',
} as const
export type LessonPart = keyof typeof LESSON_PARTS

export interface LessonBlock {
  part: LessonPart
  body?: string
  visual?: Visual | Visual[]
  /** Open question. The learner writes first and compares second. */
  ask?: { question: string; compare: string }
  /** Revealed one at a time. */
  steps?: { do: string; why: string }[]
  /** Template identifiers. */
  exercises?: string[]
}

export interface Lesson {
  id: string
  module: number
  title: string
  question: string
  skills: string[]
  minutes: number
  blocks: LessonBlock[]
}
