import AxeBuilder from '@axe-core/playwright'
import { expect, type Page, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { INTUITION_SKILLS } from '../src/content/curriculum'
import { exercise, TEMPLATES } from '../src/content/registry'
import { identify, solve, textbox } from './helpers'

let problems: string[]
test.beforeEach(({ page }) => {
  problems = []
  page.on('pageerror', (e) => problems.push(e.message))
  page.on('console', (m) => m.type() === 'error' && problems.push(m.text()))
})
test.afterEach(() => expect(problems).toEqual([]))

const axe = async (page: Page) => expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`)).toEqual([])
const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name })

test('a wrong model gets specific feedback, and the right model is accepted', async ({ page }) => {
  await page.goto('/#/practice/sd')
  const e = await identify(page, 'sd.model')
  await page.getByRole('radio').nth(1).check()
  await textbox(page.locator('.part')).fill(`x+${e.params.d}=${e.params.T}`)
  await button(page, 'Check').click()
  await expect(page.locator('.feedback.wrong')).toContainText('Where is the second one?')
  await expect(page.locator('.solution')).toHaveCount(0)
  await textbox(page.locator('.part')).fill('x+')
  await button(page, 'Check').click()
  await expect(page.locator('.feedback.unreadable')).toContainText('equals sign')
  await solve(page, e)
  await page.keyboard.press('Enter')
  await expect(page.locator('.feedback.correct')).toBeVisible()
  await axe(page)
  await page.goto('/#/errors')
  await expect(page.locator('.entry')).toHaveCount(1)
  await expect(page.locator('.entry')).toContainText('You wrote')
  await axe(page)
})

test('the full reasoning comes after five hints and leads to an equivalent problem', async ({ page }) => {
  await page.goto('/#/practice/tot')
  await expect(button(page, 'Show the full reasoning')).toHaveCount(0)
  await button(page, 'Give me a hint').click()
  for (let i = 2; i <= 5; i++) await button(page, new RegExp(`Next hint \\(${i}`)).click()
  await expect(page.locator('.hints > li')).toHaveCount(5)
  await expect(page.locator('.hints .bars')).toBeVisible()
  await button(page, 'Show the full reasoning').click()
  await expect(page.locator('.solution li').first()).toBeVisible()
  const before = await page.locator('.exercise .rich').first().innerText()
  await button(page, 'Solve an equivalent problem').click()
  await expect(page.locator('.hints')).toHaveCount(0)
  expect(await page.locator('.exercise .rich').first().innerText()).not.toBe(before)
})

test('a reload does not remove errors and hints', async ({ page }) => {
  await page.goto('/#/practice/pw')
  const e = await identify(page, 'pw.missing')
  for (const wrong of ['1', '2']) {
    await textbox(page.locator('.part')).fill(wrong)
    await button(page, 'Check').click()
    await expect(page.locator('.feedback.wrong')).toBeVisible()
  }
  await button(page, 'Give me a hint').click()
  await page.reload()
  await expect(page.locator('.hints > li')).toHaveCount(1)
  await solve(page, e)
  await button(page, 'Check').click()
  await expect(page.locator('.feedback.correct')).toBeVisible()
  await page.goto('/#/errors')
  await expect(page.locator('.entry')).toHaveCount(1)
  await expect(page.locator('.wrote')).toContainText('1, then 2')
  await page.goto('/#/practice/pw')
  await expect(page.getByText('0 of your last 1 new problem')).toBeVisible()
})

test('the diagnostic finds a starting point and survives a reload', async ({ page }) => {
  await page.goto('/')
  await axe(page)
  await page.getByRole('link', { name: 'Find your starting point' }).click()
  await button(page, 'Begin').click()
  const first = await identify(page, 'shp.cover')
  await solve(page, first)
  await button(page, 'Submit answer').click()
  await expect(page.locator('.feedback')).toHaveCount(0)
  await button(page, 'Next problem').click()
  await expect(page.getByText('Problem 2 of 23')).toBeVisible()
  await page.reload()
  await expect(page.getByText('Problem 2 of 23')).toBeVisible()
  for (let i = 0; i < 14; i++) {
    await button(page, 'I do not know this yet').click()
    await button(page, 'Next problem').click()
  }
  await expect(page.getByRole('heading', { name: 'Where you start' })).toBeVisible()
  await expect(page.locator('.looks li')).toHaveCount(7)
  await expect(page.locator('.looks .mark.yes')).toHaveCount(1)
  await expect(page.getByRole('link', { name: /Open “Parts/ })).toBeVisible()
  await axe(page)
})

test('a daily session leads through a lesson into practice', async ({ page }) => {
  await page.goto('/#/lesson/parts')
  await button(page, 'Continue').click()
  await textbox(page.locator('.ask')).fill('Note 1 gives 25 and note 2 gives 55.')
  await button(page, 'Compare my idea').click()
  await expect(page.locator('.compare')).toContainText('who')
  await button(page, 'Continue').click()
  await page.reload()
  await page.getByRole('heading', { name: 'Explore first' }).click()
  await page.getByRole('heading', { name: 'Explore first' }).click()
  await expect(page.locator('.idea').first()).toContainText('Note 1 gives 25')
  await expect(page.getByRole('heading', { name: 'Picture it' })).toBeVisible()
  await page.goto('/#/')
  await button(page, 'Start the session').click()
  await expect(page.getByRole('heading', { name: 'Look', exact: true })).toBeVisible()
  while (await page.locator('.exercise').count()) {
    const id = await page.locator('.exercise').getAttribute('data-exercise')
    await solve(page, exercise(id!))
    await button(page, 'Check').click()
    await button(page, 'Continue').click()
    await expect(page.locator(`[data-exercise="${id}"]`)).toHaveCount(0)
  }
  await expect(page.getByRole('heading', { name: 'Discover' })).toBeVisible()
  await axe(page)
  await button(page, 'Continue the lesson').click()
  await button(page, 'I have no idea yet').click()
  await button(page, 'Continue').click()
  await button(page, 'Continue').click()
  await button(page, 'Continue').click()
  await button(page, 'Show the first step').click()
  for (let i = 0; i < 3; i++) await button(page, 'Show the next step').click()
  await button(page, 'Continue').click()
  await solve(page, await identify(page, 'pw.missing'))
  await button(page, 'Check').click()
  await button(page, 'Continue').click()
  await expect(page.getByText('Problem 2 of 3')).toBeVisible()
  await page.goto('/#/')
  await button(page, 'Stop here and reflect').click()
  await expect(page.getByRole('heading', { name: 'Reflect' })).toBeVisible()
  await page.getByRole('textbox').fill('The difference is a gap.')
  await button(page, 'Save and finish').click()
  await expect(page.getByText('The difference is a gap.')).toBeVisible()
})

test('an explanation is assessed by the learner with criteria', async ({ page }) => {
  await page.goto('/#/challenges/gen.odd')
  const e = await identify(page, 'gen.odd')
  await expect(page.getByText('Generalize with letters')).toHaveCount(0)
  // The explanation can name the answer to the first part, so it waits.
  await expect(page.getByText('One more question appears')).toBeVisible()
  await expect(page.locator('.part textarea')).toHaveCount(0)
  await solve(page, e)
  await button(page, 'Check').click()
  await expect(page.locator('.self-review')).toBeVisible()
  await axe(page)
  for (const c of await page.locator('.self-review').getByRole('checkbox').all()) await c.check()
  await button(page, 'Save my assessment').click()
  await button(page, 'Back to the challenges').click()
  await expect(page.locator('.list li', { hasText: 'Sums of odd numbers' })).toContainText('Solved without help')
})

test('a module assessment works to the end', async ({ page }) => {
  await page.goto('/#/assessment/2')
  await button(page, 'Start the assessment').click()
  for (let i = 1; i <= 8; i++) {
    await expect(page.getByText(`Problem ${i} of 8`)).toBeVisible()
    await button(page, 'I do not know this yet').click()
    await button(page, /Next problem|See the result/).click()
  }
  await expect(page.getByText(/You solved 0 of 8/)).toBeVisible()
  await axe(page)
})

test('progress can be saved, deleted and restored', async ({ page }) => {
  await page.goto('/#/practice/pw')
  await solve(page, await identify(page, 'pw.missing'))
  await button(page, 'Check').click()
  await page.goto('/#/settings')
  const [download] = await Promise.all([page.waitForEvent('download'), button(page, 'Save a progress file').click()])
  const file = await download.path()
  expect(JSON.parse(await readFile(file, 'utf8')).attempts).toHaveLength(1)
  await button(page, 'Delete my progress…').click()
  await button(page, 'Delete my progress').click()
  await expect(page.getByRole('link', { name: 'Find your starting point' })).toBeVisible()
  await page.goto('/#/settings')
  await page.setInputFiles('input[type=file]', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"a":1}') })
  await expect(page.getByText('could not be read')).toBeVisible()
  await page.setInputFiles('input[type=file]', file)
  await expect(page.getByText('is restored')).toBeVisible()
  await page.goto('/#/progress')
  await expect(page.getByText('1 of 4 problems').first()).toBeVisible()
})

test('every kind of intuition problem can be solved and tried', async ({ page }) => {
  test.setTimeout(120_000)
  for (const t of TEMPLATES.filter((x) => INTUITION_SKILLS.some((k) => k.id === x.skill))) {
    // The page opens the next family of the skill, so the earlier families are marked as solved.
    const earlier = TEMPLATES.filter((x) => x.skill === t.skill && x.id !== t.id)
    await page.goto('/')
    await page.evaluate((attempts) => localStorage.setItem('math-thinking-lab', JSON.stringify({ version: 1, attempts, lessons: {}, settings: {} })),
      earlier.map((x, i) => ({ exercise: `${x.id}#1`, mode: 'practice', at: i + 1, ms: 1, hints: 0, solutionShown: false, parts: [{ kind: 'number', first: true, solved: true, errors: [] }] })))
    await page.goto(`/#/practice/${t.skill}`)
    await page.reload()
    const e = await identify(page, t.id)
    await solve(page, e)
    await button(page, 'Check').click()
    await expect(page.locator('.feedback.correct'), t.id).toHaveCount(e.parts.length)
    if (e.after?.kind === 'trials') {
      await button(page, 'Run 50 series').click()
      await expect(page.getByRole('status').getByText('50 series')).toBeVisible()
    }
    await axe(page)
  }
})

test('a result from before the intuition part can be continued', async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => localStorage.setItem('math-thinking-lab', JSON.stringify({ version: 1, diagnostic: 'done', lessons: {}, settings: {}, attempts:
    ['cmp.language', 'chg.start', 'sd.solve', 'rel.noise', 'tot.model', 'avm.pair', 'dis.expand', 'bal.both', 'trn.phrases', 'mod.linear'].map((f, i) => ({ exercise: `${f}#1`, mode: 'diagnostic', at: i + 1, ms: 1, hints: 0, solutionShown: false, parts: [{ kind: 'number', first: false, solved: false, errors: [] }] })) })))
  await page.goto('/#/diagnostic')
  await page.reload()
  await button(page, 'Continue with the new part').click()
  await expect(page.getByText('Problem 11 of 17')).toBeVisible()
  for (let i = 0; i < 7; i++) {
    await button(page, 'I do not know this yet').click()
    await button(page, 'Next problem').click()
  }
  await expect(page.locator('.looks li')).toHaveCount(7)
  await expect(button(page, 'Continue with the new part')).toHaveCount(0)
})

test('the balance shows that a change on one side breaks the equality', async ({ page }) => {
  await page.goto('/#/lab/balance')
  await button(page, 'Remove x on both sides').click()
  await expect(page.getByRole('img', { name: /It is level/ })).toBeVisible()
  await button(page, 'Remove 1 on the left only').click()
  await expect(page.getByRole('img', { name: /It tips/ })).toBeVisible()
})

const PAGES = ['', 'map', 'map/books', 'lab/bars', 'lab/balance', 'lab/line', 'lab/area', 'lab/graph', 'lab/filling', 'lab/chance', 'intuition', 'intuition/mix', 'practice/cha', 'account', 'challenges', 'progress', 'settings', 'errors', 'practice/tot', 'practice/avm', 'lesson/structures', 'assessment/1', 'nothing']
test('all pages are accessible and fit every width', async ({ page }) => {
  test.setTimeout(120_000)
  for (const p of PAGES) {
    await page.goto(`/#/${p}`)
    await expect(page.locator('h1')).toBeVisible()
    if (p.startsWith('map')) for (const s of await page.locator('details.module > summary').all()) await s.click()
    await axe(page)
    for (const width of [320, 390, 641, 761, 961, 1280, 1920]) {
      await page.setViewportSize({ width, height: 800 })
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), `${p} at ${width}`).toBeLessThanOrEqual(0)
    }
  }
})
