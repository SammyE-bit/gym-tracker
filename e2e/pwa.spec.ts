import { expect, test } from '@playwright/test'
import { openHome } from './helpers.ts'

// Spec item 1: installable PWA that works offline.

test('manifest with icons and a service worker; loads offline after first visit', async ({ page, context }) => {
  const res = await page.request.get('./manifest.webmanifest')
  expect(res.ok()).toBe(true)
  const manifest = await res.json()
  expect(manifest.name).toBe('Gym Tracker')
  expect(manifest.display).toBe('standalone')
  const sizes = manifest.icons.map((i: { sizes: string }) => i.sizes)
  expect(sizes).toContain('192x192')
  expect(sizes).toContain('512x512')
  for (const icon of manifest.icons) {
    const r = await page.request.get('./' + icon.src)
    expect(r.ok(), icon.src).toBe(true)
    expect(r.headers()['content-type']).toContain('image/png')
  }

  await openHome(page)
  await expect(page.locator('link[rel="manifest"]')).toHaveCount(1)
  const active = await page.evaluate(async () => {
    const reg = await navigator.serviceWorker.ready
    return !!reg.active
  })
  expect(active).toBe(true)
  // Wait until the worker controls the page (clientsClaim) so the reload goes through it.
  await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 30_000 })

  // Make some data first so we can see it offline.
  await page.getByRole('button', { name: 'New workout' }).click()
  await page.getByLabel('Workout name').fill('Offline check')
  await expect(page).toHaveURL(/#\/workout\/(?!new)/)

  await context.setOffline(true)
  await page.goto('./#/')
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Gym Tracker' })).toBeVisible({ timeout: 30_000 })
  await expect(page.getByRole('link', { name: 'Offline check' })).toBeVisible()
  await page.getByRole('link', { name: 'Library' }).click()
  await expect(page.getByRole('link', { name: 'Face Pull' })).toBeVisible()
  await context.setOffline(false)
})
