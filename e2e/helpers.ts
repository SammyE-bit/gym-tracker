import { expect, type Page } from '@playwright/test'

export const SHOTS = 'docs/screenshots'

/** Opens the app and waits for Home (first load seeds the exercise library). */
export async function openHome(page: Page) {
  await page.goto('./#/')
  await expect(page.getByRole('heading', { name: 'Gym Tracker' })).toBeVisible({ timeout: 30_000 })
}

/** Creates a workout through the UI and returns its id. */
export async function newWorkout(page: Page, name: string, description = ''): Promise<string> {
  await page.getByRole('button', { name: 'New workout' }).click()
  await page.getByLabel('Workout name').fill(name)
  await expect(page).toHaveURL(/#\/workout\/(?!new)[^/?]+$/)
  if (description) await page.getByLabel('Description (optional)').fill(description)
  return decodeURIComponent(page.url().split('#/workout/')[1])
}

/** Adds an exercise whose typed name exactly matches a library name or alias. */
export async function addExact(page: Page, name: string) {
  await page.getByLabel('Add exercise').fill(name)
  await page.getByRole('button', { name: 'Add', exact: true }).click()
}

export async function exerciseItems(page: Page): Promise<string[]> {
  return page.getByRole('list', { name: 'Exercises in this workout' }).getByRole('listitem').allInnerTexts()
}

/** Fails if the page is wider than the viewport (something overflows off-screen). */
export async function expectNoHorizontalOverflow(page: Page) {
  const { scroll, client } = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    client: document.documentElement.clientWidth,
  }))
  expect(scroll, 'page overflows horizontally').toBeLessThanOrEqual(client)
}
