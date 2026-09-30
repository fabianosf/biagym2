/**
 * Same-origin smoke (Playwright).
 * Run against a live stack:
 *   PLAYWRIGHT_BASE_URL=http://127.0.0.1:3010 npx playwright test
 */
import { test, expect } from '@playwright/test'

const base = process.env.PLAYWRIGHT_BASE_URL || 'http://127.0.0.1:3010'

test.describe('same-origin auth smoke', () => {
  test('aluno login page loads and CSRF cookie is set', async ({ page, context }) => {
    await page.goto(`${base}/aluno`)
    await expect(page.getByRole('button', { name: /entrar/i })).toBeVisible({ timeout: 15000 })
    // Touch CSRF endpoint via UI submit attempt or dedicated fetch
    await page.evaluate(async () => {
      await fetch('/api/auth/csrf/', { credentials: 'include' })
    })
    const cookies = await context.cookies()
    expect(cookies.some((c) => c.name === 'csrftoken')).toBeTruthy()
  })

  test('admin login page loads', async ({ page }) => {
    await page.goto(`${base}/login`)
    await expect(page.locator('input[type="email"], input[name="email"]').first()).toBeVisible({
      timeout: 15000,
    })
  })
})
