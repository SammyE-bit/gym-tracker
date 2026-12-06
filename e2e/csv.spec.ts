import { expect, test, type Page } from '@playwright/test'
import { SHOTS, expectNoHorizontalOverflow, openHome } from './helpers.ts'

// Spec item 6: CSV import with user column mapping; never overwrites.

const STRONG = 'docs/sample-imports/strong-style.csv'
const CALIBER = 'docs/sample-imports/caliber-guess.csv'

const field = (page: Page, name: string) => page.getByRole('combobox', { name, exact: true })

async function historyNames(page: Page): Promise<string[]> {
  await page.goto('./#/history')
  await expect(page.getByRole('heading', { name: 'History' })).toBeVisible()
  await page.waitForFunction(() => !!document.querySelector('.list') || document.body.innerText.includes('No sessions yet'))
  return page.locator('.list li strong').allInnerTexts()
}

test('import a Strong-style file, re-import skips duplicates, then a Caliber-style file', async ({ page }) => {
  await openHome(page)
  await page.getByRole('link', { name: 'Import CSV' }).click()
  await page.getByLabel('CSV file').setInputFiles(STRONG)

  await expect(page.getByRole('table', { name: 'File preview' })).toBeVisible()
  // Guessed mapping.
  await expect(field(page, 'Date')).toHaveValue('Date')
  await expect(field(page, 'Workout name')).toHaveValue('Workout Name')
  await expect(field(page, 'Exercise')).toHaveValue('Exercise Name')
  await expect(field(page, 'Set number')).toHaveValue('Set Order')
  await expect(field(page, 'Weight')).toHaveValue('Weight')
  await expect(field(page, 'Reps')).toHaveValue('Reps')
  await expect(field(page, 'Seconds')).toHaveValue('Seconds')
  await expect(field(page, 'Notes')).toHaveValue('Notes')

  // Change one mapping: Notes off, preview, then back on.
  await field(page, 'Notes').selectOption({ label: '(none)' })
  await expect(field(page, 'Notes')).toHaveValue('')
  await field(page, 'Notes').selectOption('Notes')

  await page.getByRole('button', { name: 'Preview import' }).click()
  const prev = page.getByRole('region', { name: 'Import preview' })
  await expect(prev).toContainText('Sessions: 2')
  await expect(prev).toContainText('Sets: 11')
  await expectNoHorizontalOverflow(page)
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.screenshot({ path: `${SHOTS}/csv-mapping.png`, fullPage: true })

  await page.getByRole('button', { name: 'Import', exact: true }).click()
  await expect(page.getByRole('status')).toContainText('Added 2 sessions, skipped 0 duplicates')
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.screenshot({ path: `${SHOTS}/csv-result.png`, fullPage: true })

  let names = await historyNames(page)
  expect(names.sort()).toEqual(['Pull A', 'Push A'])
  await expect(page.getByText(/Imported \(csv\)/).first()).toBeVisible()
  // Open one imported session and remember its sets.
  await page.getByRole('link', { name: /Push A/ }).click()
  await expect(page.getByRole('region', { name: 'Bench Press (Barbell)' })).toBeVisible()
  const before = await page.locator('main').innerText()
  expect(before).toContain('135 lb x 10')
  expect(before).toContain('felt heavy')
  const pushUrl = page.url()

  // Same file again: duplicates skipped, nothing overwritten.
  await page.goto('./#/import')
  await page.getByLabel('CSV file').setInputFiles(STRONG)
  await page.getByRole('button', { name: 'Import', exact: true }).click()
  await expect(page.getByRole('status')).toContainText('Added 0 sessions, skipped 2 duplicates')
  names = await historyNames(page)
  expect(names.length).toBe(2)
  await page.goto(pushUrl)
  await expect(page.getByRole('region', { name: 'Bench Press (Barbell)' })).toBeVisible()
  expect(await page.locator('main').innerText()).toBe(before)

  // Caliber-style file, mapping every column by hand.
  await page.goto('./#/import')
  await page.getByLabel('CSV file').setInputFiles(CALIBER)
  await expect(page.getByRole('table', { name: 'File preview' })).toBeVisible()
  const map: Record<string, string> = {
    Date: 'Date',
    Time: 'Time',
    'Workout name': 'Workout Name',
    Exercise: 'Exercise Name',
    'Set number': 'Set Number',
    Weight: 'Weight',
    'Weight unit': 'Weight Unit',
    Reps: 'Reps',
    Seconds: 'Seconds',
    Notes: 'Notes',
  }
  for (const [f, col] of Object.entries(map)) await field(page, f).selectOption(col)
  await field(page, 'Date order').selectOption('MDY')
  await page.getByRole('button', { name: 'Preview import' }).click()
  await expect(page.getByRole('region', { name: 'Import preview' })).toContainText('Sessions: 2')
  await page.getByRole('button', { name: 'Import', exact: true }).click()
  await expect(page.getByRole('status')).toContainText('Added 2 sessions, skipped 0 duplicates')

  names = await historyNames(page)
  expect(names.sort()).toEqual(['Lower Body', 'Pull A', 'Push A', 'Upper Body'])
  await page.getByRole('link', { name: /Upper Body/ }).click()
  await expect(page.getByRole('region', { name: 'Pallof Press' })).toContainText('30s')
})
