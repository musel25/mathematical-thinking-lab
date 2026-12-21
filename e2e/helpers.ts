import type { Locator, Page } from '@playwright/test'
import { exercise } from '../src/content/registry'
import type { Exercise } from '../src/content/types'
import { idealAnswer } from '../src/engine/grade'

/** The exercise that the platform chose. It must belong to the expected family. */
export const identify = async (page: Page, family: string): Promise<Exercise> => {
  const box = page.locator(`[data-exercise^="${family}#"]`)
  return exercise((await box.getAttribute('data-exercise'))!)
}

export const solve = async (page: Page, e: Exercise) => {
  for (const [i, p] of e.parts.entries()) {
    const box = page.locator('.exercise .part').nth(i)
    const a = idealAnswer(p)
    if (a.choice !== undefined) await box.getByRole('radio').nth(a.choice).check()
    for (const [r, [units, extra]] of (a.bars ?? []).entries()) {
      const row = box.locator('.builder').nth(r)
      for (let k = 0; k < units; k++) await row.getByRole('button', { name: /units: one more/ }).click()
      for (let k = 0; k < extra; k++) await row.getByRole('button', { name: /extra: one more/ }).click()
    }
    if (a.text) await textbox(box).fill(a.text)
  }
}
export const textbox = (box: Locator) => box.getByRole('textbox').first()
