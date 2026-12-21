import type { Competency, Level, Part, Template, Tone, Visual } from '../types'

type Seg = { w: number; label?: string; tone: Tone }
export const known = (w: number, label?: string): Seg => ({ w, label, tone: 'known' })
export const unit = (label?: string, w = 1): Seg => ({ w, label, tone: 'unit' })
export const extra = (w: number, label?: string): Seg => ({ w, label, tone: 'extra' })
export const ghost = (w: number, label?: string): Seg => ({ w, label, tone: 'ghost' })
export const units = (n: number, label = 'x'): Seg[] => Array.from({ length: n }, () => unit(label))
export const bars = (rows: [string, ...Seg[]][], total?: string, caption?: string): Visual => ({
  kind: 'bars', total, caption, rows: rows.map(([label, ...parts]) => ({ label, parts })),
})

export const num = (label: string, answer: number | string, more: Partial<Extract<Part, { kind: 'number' }>> = {}): Part => ({
  kind: 'number', label, answer: String(answer), ...more,
})
export const expr = (label: string, answer: string, more: Partial<Extract<Part, { kind: 'expression' }>> = {}): Part => ({
  kind: 'expression', label, answer, ...more,
})
export const model = (options: Extract<Part, { kind: 'model' }>['options'], mistakes: Extract<Part, { kind: 'model' }>['mistakes'] = []): Part => ({
  kind: 'model', label: 'Choose what x stands for. Then write one equation.', options, mistakes,
})
export const explain = (label: string, criteria: string[], exemplar: string, mention?: string[]): Part => ({
  kind: 'explain', label, criteria, exemplar, mention,
})

type Meta = { heuristics?: string[]; challenge?: boolean; follow?: string }
export const family = (id: string, level: Level, competencies: Competency[], make: Template['make'], meta: Meta = {}): Template => ({
  id, skill: id.split('.')[0]!, level, competencies, make, ...meta,
})

export const times = (k: number) => (k === 2 ? 'twice' : k === 3 ? 'three times' : k === 4 ? 'four times' : k === 5 ? 'five times' : k === 6 ? 'six times' : `${k} times`)
export const WHOLE = 'Whole numbers, zero or greater.'
export const MONEY = 'Amounts of money, zero or greater.'
