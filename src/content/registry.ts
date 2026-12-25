import { coincides } from '../engine/grade'
import { SKILLS } from './curriculum'
import { challenges } from './exercises/challenges'
import { intuition } from './exercises/intuition'
import { module1 } from './exercises/m1'
import { module2 } from './exercises/m2'
import { module3 } from './exercises/m3'
import { module4 } from './exercises/m4'
import { projects } from './exercises/projects'
import type { Exercise, Rng, Template } from './types'

export const TEMPLATES: Template[] = [...module1, ...module2, ...module3, ...module4, ...challenges, ...projects, ...intuition]
const byId = new Map(TEMPLATES.map((t) => [t.id, t]))
export const template = (id: string): Template => {
  const t = byId.get(id)
  if (!t) throw new Error(`Unknown exercise family: ${id}`)
  return t
}
export const hasTemplate = (id: string) => byId.has(id)
/** A fixed family has one instance only. Its `follow` family supplies the equivalent problem. */
export const isFixed = (t: Template) => t.make.length === 0

const hash = (s: string) => {
  let h = 2166136261
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  return h >>> 0
}
const rng = (seed: number): Rng => {
  let s = seed
  const next = () => {
    s = (s + 0x6d2b79f5) | 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  return {
    int: (a, b) => a + Math.floor(next() * (b - a + 1)),
    pick: (xs) => xs[Math.floor(next() * xs.length)]!,
  }
}

/** The same identifier always gives the same exercise, so history and the error notebook can show it again. */
export const exercise = (id: string): Exercise => {
  const [name, seed = '0'] = id.split('#') as [string, string?]
  const t = template(name)
  const { id: _, make, challenge: __, follow: ___, ...meta } = t
  const body = make(rng(hash(`${name}:${seed}`)))
  const parts = body.parts.map((p) => ('mistakes' in p ? { ...p, mistakes: p.mistakes?.filter((m) => !coincides(p, m.when)) } : p))
  return { ...meta, ...body, parts, id: `${name}#${seed}`, template: name }
}

/** Unfiltered exercise. Tests use it to find mistakes that coincide with the answer too often. */
export const rawParts = (name: string, seed: number) => template(name).make(rng(hash(`${name}:${seed}`))).parts

/** Full bibliographic and prerequisite data for one exercise. */
export const provenance = (e: Exercise) => ({ module: SKILLS[e.skill]!.module, prerequisites: SKILLS[e.skill]!.needs, references: SKILLS[e.skill]!.refs })

const faces = new Map<string, string>()
/** Everything that the learner reads before an answer. */
export const face = (id: string): string => {
  let f = faces.get(id)
  if (!f) {
    const e = exercise(id)
    f = JSON.stringify([e.prompt, e.visual, e.parts.map((p) => [p.label, p.kind === 'find-error' ? p.steps : p.kind === 'place' ? [p.min, p.max] : ''])])
    faces.set(id, f)
  }
  return f
}

/** Next unused seed of a family. Fixed families have the single seed 0. */
export const fresh = (id: string, used: ReadonlySet<string>): string => {
  if (isFixed(template(id))) return `${id}#0`
  const met = new Set([...used].filter((u) => u.startsWith(`${id}#`)).map(face))
  let first = 1
  while (used.has(`${id}#${first}`)) first++
  // Different seeds can give the same text. Look for a problem that the learner has not read.
  for (let n = first; n < first + 200; n++) if (!used.has(`${id}#${n}`) && !met.has(face(`${id}#${n}`))) return `${id}#${n}`
  return `${id}#${first}`
}
export const followUp = (e: Exercise, used: ReadonlySet<string>) => fresh(template(e.template).follow ?? e.template, used)
