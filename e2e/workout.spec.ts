import { expect, test } from '@playwright/test'
import { SHOTS, addExact, exerciseItems, expectNoHorizontalOverflow, newWorkout, openHome } from './helpers.ts'

// Spec items 2, 3 and 4: build a saved workout, add exercises by typing (with
// suggestions), by dropdown and by browsing the library; unknown names ask
// whether to add them to the library; custom lifts sit at the bottom.

test('build a workout four ways and it persists', async ({ page }) => {
  await openHome(page)
  await expectNoHorizontalOverflow(page)
  await page.screenshot({ path: `${SHOTS}/home.png`, fullPage: true })

  const id = await newWorkout(page, 'Pull A', 'Back and biceps')

  // 1. Typing with a typo, pick a suggestion.
  await page.getByLabel('Add exercise').fill('lat pulldwn')
  const suggestions = page.getByRole('list', { name: 'Suggestions' }).getByRole('button')
  await expect(suggestions.first()).toBeVisible()
  const suggested = (await suggestions.allInnerTexts()).map((s) => s.trim())
  expect(suggested.some((s) => /pulldown/i.test(s))).toBe(true)
  await expectNoHorizontalOverflow(page)
  await page.screenshot({ path: `${SHOTS}/exercise-picker-suggestions.png`, fullPage: true })
  const pulldown = suggested.find((s) => /pulldown/i.test(s))!
  await suggestions.filter({ hasText: pulldown }).first().click()
  await expect(page.getByLabel('Add exercise')).toHaveValue('')

  // 2. Dropdown.
  await page.getByLabel('Or choose from library').selectOption({ label: 'Face Pull' })

  // 3. Browse the library (pick mode) and come back.
  await page.getByRole('link', { name: 'Browse library' }).click()
  await expect(page.getByRole('heading', { name: 'Add from library' })).toBeVisible()
  await expect(page.getByText('Adding to: Pull A')).toBeVisible()
  await page.getByLabel('Search').fill('cable lateral raise')
  await page.getByRole('button', { name: 'Add Cable Lateral Raise to workout' }).click()
  await expect(page).toHaveURL(new RegExp(`#/workout/${id}$`))

  // 4a. Unknown name -> "Yes, add to library" (quick form).
  await addExact(page, 'Sammy Machine Row')
  await expect(page.getByRole('dialog', { name: "Add 'Sammy Machine Row' to your library?" })).toBeVisible()
  await page.getByRole('button', { name: 'Yes, add to library' }).click()
  const form = page.getByRole('dialog', { name: 'New exercise' })
  await expect(form.getByLabel('Name')).toHaveValue('Sammy Machine Row')
  await form.getByLabel('Description (optional)').fill('Chest-supported row on the gym machine')
  await form.getByLabel('Notes (optional)').fill('Seat height 4')
  await form.getByRole('button', { name: 'Add to library and workout' }).click()
  await expect(form).toBeHidden()

  // 4b. Unknown name -> "No, just use the name".
  await addExact(page, 'Dead Hang Hold')
  await page.getByRole('button', { name: 'No, just use the name' }).click()

  const expected = [pulldown, 'Face Pull', 'Cable Lateral Raise', 'Sammy Machine Row', 'Dead Hang Hold']
  await expect.poll(() => exerciseItems(page).then((t) => t.length)).toBe(5)
  await expectNoHorizontalOverflow(page)
  await page.screenshot({ path: `${SHOTS}/workout-editor.png`, fullPage: true })

  // Reload: everything persisted.
  await page.reload()
  await expect(page.getByLabel('Workout name')).toHaveValue('Pull A', { timeout: 30_000 })
  await expect(page.getByLabel('Description (optional)')).toHaveValue('Back and biceps')
  const items = await exerciseItems(page)
  expected.forEach((name, i) => expect(items[i]).toContain(name))
  // Typed name-only item is plain text, library ones are links.
  const list = page.getByRole('list', { name: 'Exercises in this workout' })
  await expect(list.getByRole('link', { name: 'Dead Hang Hold' })).toHaveCount(0)
  await expect(list.getByRole('link', { name: 'Face Pull' })).toBeVisible()

  // Home lists it.
  await page.goto('./#/')
  await expect(page.getByRole('list', { name: 'Workouts' }).getByRole('link', { name: 'Pull A' })).toBeVisible()

  // Custom lift is in the library's bottom section, not in the main list; the name-only one isn't in the library.
  await page.getByRole('link', { name: 'Library' }).click()
  const mine = page.getByRole('list', { name: 'My lifts' })
  await expect(mine.getByRole('link', { name: 'Sammy Machine Row' })).toBeVisible()
  await expect(page.getByRole('list', { name: 'Library exercises' }).getByRole('link', { name: 'Sammy Machine Row' })).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Dead Hang Hold' })).toHaveCount(0)
  const order = await page.evaluate(() => {
    const lists = [...document.querySelectorAll('ul[aria-label]')].map((u) => u.getAttribute('aria-label'))
    return lists
  })
  expect(order.indexOf('My lifts')).toBeGreaterThan(order.indexOf('Library exercises'))
  await expectNoHorizontalOverflow(page)
  await page.screenshot({ path: `${SHOTS}/library.png` })

  // Custom lift detail shows what was typed in the quick form.
  await mine.getByRole('link', { name: 'Sammy Machine Row' }).click()
  await expect(page.getByText('Chest-supported row on the gym machine')).toBeVisible()
  await expect(page.getByText('Seat height 4')).toBeVisible()
})

test('exercise detail shows description, muscles, steps, form notes and muscle map', async ({ page }) => {
  await openHome(page)
  await page.goto('./#/library')
  await page.getByLabel('Search').fill('cable lateral raise')
  await page.getByRole('link', { name: 'Cable Lateral Raise' }).first().click()
  await expect(page.getByRole('heading', { name: 'Cable Lateral Raise', level: 1 })).toBeVisible()

  for (const h of ['Description', 'Muscles targeted', 'How to do it', 'Form and technique']) {
    await expect(page.getByRole('heading', { name: h })).toBeVisible()
  }
  await expect(page.getByText(/side delts/i).first()).toBeVisible()
  await expect(page.getByText(/^Primary: /)).toContainText(/side delts/i)
  expect(await page.locator('section[aria-labelledby="ex-how"] ol li').count()).toBeGreaterThanOrEqual(4)
  await expect(page.locator('section[aria-labelledby="ex-form"] p')).not.toHaveClass(/muted/)
  await expect(page.locator('section[aria-labelledby="ex-desc"] p')).not.toContainText('No description')

  const map = page.getByRole('img', { name: /Muscles worked/ })
  await expect(map).toBeVisible()
  expect(await map.locator('[data-muscle="side-delts"][data-state="primary"]').count()).toBeGreaterThan(0)
  expect(await map.locator('[data-state="secondary"]').count()).toBeGreaterThan(0)
  await expectNoHorizontalOverflow(page)
  await page.screenshot({ path: `${SHOTS}/exercise-detail.png`, fullPage: true })
})

test('deleting a workout needs confirmation and keeps its sessions', async ({ page }) => {
  await openHome(page)
  await newWorkout(page, 'Legs')
  await addExact(page, 'Face Pull')
  await expect.poll(() => exerciseItems(page).then((t) => t.length)).toBe(1)

  // Removing an exercise also asks first.
  await page.getByRole('button', { name: 'Remove Face Pull' }).click()
  await page.getByRole('dialog', { name: 'Remove exercise?' }).getByRole('button', { name: 'Cancel' }).click()
  await expect.poll(() => exerciseItems(page).then((t) => t.length)).toBe(1)

  // Log a session from it.
  await page.getByRole('button', { name: 'Start session' }).click()
  await expect(page).toHaveURL(/#\/session\//)
  await page.getByLabel('Weight set 1 Face Pull', { exact: true }).fill('40')
  await page.getByLabel('Reps set 1 Face Pull', { exact: true }).fill('15')
  await page.getByRole('button', { name: 'Finish session' }).click()
  await expect(page).toHaveURL(/#\/history\//)

  await page.goto('./#/')
  await page.getByRole('list', { name: 'Workouts' }).getByRole('link', { name: 'Legs' }).click()
  await page.getByRole('button', { name: 'Delete workout' }).click()
  const dlg = page.getByRole('dialog', { name: 'Delete workout?' })
  await dlg.getByRole('button', { name: 'Cancel' }).click()
  await expect(dlg).toBeHidden()
  await page.reload()
  await expect(page.getByLabel('Workout name')).toHaveValue('Legs', { timeout: 30_000 })

  await page.getByRole('button', { name: 'Delete workout' }).click()
  await page.getByRole('dialog', { name: 'Delete workout?' }).getByRole('button', { name: 'Delete' }).click()
  await expect(page.getByRole('heading', { name: 'Gym Tracker' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Legs' })).toHaveCount(0)

  await page.getByRole('link', { name: 'History' }).click()
  await expect(page.getByRole('link', { name: /Legs/ })).toBeVisible()
  await page.getByRole('link', { name: /Legs/ }).click()
  await expect(page.getByText('40 lb x 15')).toBeVisible()
})
