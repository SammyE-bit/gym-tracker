import { expect, test } from '@playwright/test'
import { SHOTS, addExact, exerciseItems, expectNoHorizontalOverflow, newWorkout, openHome } from './helpers.ts'

// Spec items 5 and 7: log a session from a saved workout with quick inputs,
// autosave (survives a reload), view it in History, delete only after confirm.

test('log a session, reload mid-session, finish, view and delete it', async ({ page }) => {
  await openHome(page)
  await newWorkout(page, 'Push A')
  await addExact(page, 'Face Pull')
  await addExact(page, 'Cable Lateral Raise')
  await expect.poll(() => exerciseItems(page).then((t) => t.length)).toBe(2)

  await page.getByRole('button', { name: 'Start session' }).click()
  await expect(page).toHaveURL(/#\/session\//)
  const sessionUrl = page.url()

  const fp = (what: string, n = 1) => page.getByLabel(`${what} set ${n} Face Pull`, { exact: true })
  const lr = (what: string, n = 1) => page.getByLabel(`${what} set ${n} Cable Lateral Raise`, { exact: true })
  const btn = (name: string) => page.getByRole('button', { name, exact: true })

  // +/- buttons: + on empty gives one step (5 lb / 1 rep).
  await btn('Increase Weight set 1 Face Pull').click()
  await btn('Increase Weight set 1 Face Pull').click()
  await btn('Increase Weight set 1 Face Pull').click()
  await btn('Decrease Weight set 1 Face Pull').click()
  await expect(fp('Weight')).toHaveValue('10')
  await fp('Reps').fill('12')
  await btn('Increase Reps set 1 Face Pull').click()
  await expect(fp('Reps')).toHaveValue('13')

  // Typing, including a decimal.
  await lr('Weight').fill('12.5')
  await lr('Reps').fill('15')
  // Seconds and a note on one set.
  await btn('Seconds and note set 1 Cable Lateral Raise').click()
  await lr('Seconds').fill('30')
  await lr('Note').fill('L weaker than R')

  // Add a set, fill it; add another and remove it (with confirm).
  await btn('Add set Face Pull').click()
  await fp('Weight', 2).fill('15')
  await fp('Reps', 2).fill('10')
  await btn('Add set Face Pull').click()
  await expect(fp('Weight', 3)).toBeVisible()
  await btn('Remove set 3 Face Pull').click()
  const rm = page.getByRole('dialog', { name: 'Remove set?' })
  await rm.getByRole('button', { name: 'Cancel' }).click()
  await expect(fp('Weight', 3)).toBeVisible()
  await btn('Remove set 3 Face Pull').click()
  await rm.getByRole('button', { name: 'Remove set' }).click()
  await expect(fp('Weight', 3)).toHaveCount(0)

  await expectNoHorizontalOverflow(page)
  await page.screenshot({ path: `${SHOTS}/session-logger.png`, fullPage: true })

  // Reload mid-session: every value is still there.
  await page.reload()
  await expect(fp('Weight')).toHaveValue('10', { timeout: 30_000 })
  await expect(fp('Reps')).toHaveValue('13')
  await expect(fp('Weight', 2)).toHaveValue('15')
  await expect(fp('Reps', 2)).toHaveValue('10')
  await expect(lr('Weight')).toHaveValue('12.5')
  await expect(lr('Reps')).toHaveValue('15')
  await expect(lr('Seconds')).toHaveValue('30')
  await expect(lr('Note')).toHaveValue('L weaker than R')

  // Home offers to continue.
  await page.goto('./#/')
  await page.getByRole('link', { name: 'Continue session in progress' }).click()
  expect(page.url()).toBe(sessionUrl)

  await btn('Finish session').click()
  await expect(page).toHaveURL(/#\/history\/[^/]+$/)
  await page.goto('./#/')
  await expect(page.getByRole('heading', { name: 'Workouts' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Continue session in progress' })).toHaveCount(0)

  await page.getByRole('link', { name: 'History' }).click()
  const row = page.getByRole('link', { name: /Push A/ })
  await expect(row).toBeVisible()
  await expect(row).not.toContainText('in progress')
  await expectNoHorizontalOverflow(page)
  await page.screenshot({ path: `${SHOTS}/history.png`, fullPage: true })

  await row.click()
  const fpSec = page.getByRole('region', { name: 'Face Pull' })
  await expect(fpSec.getByRole('listitem')).toHaveText(['10 lb x 13', '15 lb x 10'])
  await expect(page.getByRole('region', { name: 'Cable Lateral Raise' }).getByRole('listitem')).toHaveText([
    /12\.5 lb x 15.*30s.*L weaker than R/,
  ])
  await expectNoHorizontalOverflow(page)
  await page.screenshot({ path: `${SHOTS}/session-detail.png`, fullPage: true })

  // Delete needs confirmation.
  await btn('Delete session').click()
  const del = page.getByRole('dialog', { name: 'Delete session?' })
  await del.getByRole('button', { name: 'Cancel' }).click()
  await expect(del).toBeHidden()
  await page.reload()
  await expect(page.getByRole('region', { name: 'Face Pull' })).toBeVisible({ timeout: 30_000 })
  await btn('Delete session').click()
  await del.getByRole('button', { name: 'Delete' }).click()
  await expect(page).toHaveURL(/#\/history$/)
  await expect(page.getByText('No sessions yet.')).toBeVisible()
})
