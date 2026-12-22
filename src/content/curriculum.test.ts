import { expect, it } from 'vitest'
import { describeRef } from './books'
import { INTUITION_SKILLS, MODULES, SKILLS } from './curriculum'

const all = MODULES.flatMap((m) => m.skills)

it('has five stages, 18 modules and 100 to 150 unique micro-skills', () => {
  expect(MODULES.map((m) => m.n)).toEqual(Array.from({ length: 18 }, (_, i) => i + 1))
  expect(new Set(MODULES.map((m) => m.stage)).size).toBe(5)
  expect(all.length).toBeGreaterThanOrEqual(100)
  expect(all.length).toBeLessThanOrEqual(150)
  expect(Object.keys(SKILLS)).toHaveLength(all.length + INTUITION_SKILLS.length)
})

it('needs only skills that come earlier or from the same module, without cycles', () => {
  const depth = (id: string, path: string[] = []): void => {
    expect(path).not.toContain(id)
    for (const n of SKILLS[id]!.needs) {
      expect(SKILLS[n], `${id} needs ${n}`).toBeDefined()
      expect(SKILLS[n]!.module).toBeLessThanOrEqual(SKILLS[id]!.module)
      depth(n, [...path, id])
    }
  }
  all.forEach((s) => depth(s.id))
})

it('cites only sections that exist in the listed editions', () => {
  for (const s of all) {
    expect(s.refs.length, s.id).toBeGreaterThan(0)
    for (const r of s.refs) expect(describeRef(r).title, `${s.id}: ${r}`).toBeDefined()
  }
})
