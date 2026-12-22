import AxeBuilder from '@axe-core/playwright'
import { expect, type Page, test } from '@playwright/test'
import { owner } from './api'
import { identify, solve } from './helpers'

const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name })
const saved = (page: Page) => expect(page.getByRole('link', { name: 'Progress saved' })).toBeAttached()
const solveOne = async (page: Page) => {
  await page.goto('/#/practice/pw')
  await solve(page, await identify(page, 'pw'))
  await button(page, 'Check').click()
  await expect(page.locator('.feedback.correct')).toBeVisible()
}
const SECRET = 'river candle seven'

test('an invited learner chooses a password and continues on a second device', async ({ page, browser }) => {
  const name = `test-${Date.now().toString(36)}`
  const link = /http\S+/.exec(owner('add', name))![0]
  await solveOne(page)
  await page.goto(link)
  await expect(page.getByRole('heading', { name: `Welcome, ${name}` })).toBeVisible()
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  await page.getByLabel('Password', { exact: true }).fill(SECRET)
  await button(page, 'Save and begin').click()
  await expect(page.getByText('Somebody solved 1 problem here')).toBeVisible()
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  await button(page, 'Add it to my account').click()
  await saved(page)

  const second = await (await browser.newContext()).newPage()
  await second.goto('/#/account')
  await second.getByLabel('Username').fill(name)
  await second.getByLabel('Password', { exact: true }).fill('not the password')
  await button(second, 'Sign in').click()
  await expect(second.getByRole('alert')).toContainText('not right')
  await second.getByLabel('Password', { exact: true }).fill(SECRET)
  await button(second, 'Sign in').click()
  await saved(second)
  await second.goto('/#/practice/pw')
  await expect(second.getByText('1 of your last 1 new problem')).toBeVisible()

  // Work on both devices at the same time is joined.
  await solveOne(second)
  await saved(second)
  await page.goto('/#/practice/pw')
  await page.reload()
  await expect(page.getByText('2 of your last 2 new problems')).toBeVisible()

  // The link works once.
  const third = await (await browser.newContext()).newPage()
  await third.goto(link)
  await expect(third.getByRole('heading', { name: 'This link does not work' })).toBeVisible()

  await second.goto('/#/account')
  await button(second, 'Sign out').click()
  await expect(second.getByRole('heading', { name: 'Sign in' })).toBeVisible()
  expect(await second.evaluate(() => Object.keys(localStorage).filter((k) => k.includes(':')))).toEqual([])
  owner('remove', name)
})
