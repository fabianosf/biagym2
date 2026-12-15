import { readFileSync } from 'node:fs'
import { test, expect, type Page } from '@playwright/test'

async function openStudentLogin(page: Page) {
  await page.goto('/aluno')
  await page.getByRole('button', { name: 'Começar' }).click()
  await expect(page.getByRole('button', { name: 'Entrar', exact: true })).toBeVisible()
}

test('primeiro acesso abre o login da aluna', async ({ page, context }) => {
  await openStudentLogin(page)
  expect((await context.cookies()).some(c => c.name === 'csrftoken')).toBe(true)
})

test('painel administrativo abre o login', async ({ page }) => {
  await page.goto('/login')
  await expect(page.locator('input[type=email]')).toBeVisible()
})

test.describe('demo local', () => {
  const filename = process.env.BIAGYM_DEMO_FILE
  test.skip(!filename, 'Requer o banco descartável e as contas de seed_demo')

  async function signIn(page: Page, role: 'student' | 'admin') {
    const { email, password } = JSON.parse(readFileSync(filename!, 'utf8'))[role]
    if (role === 'student') await openStudentLogin(page)
    else await page.goto('/login')
    await page.locator('input[type=email]').fill(email)
    await page.locator('input[type=password]').fill(password)
    await page.getByRole('button', { name: 'Entrar', exact: true }).click()
  }

  test('treinadora encontra o programa cadastrado', async ({ page }) => {
    await signIn(page, 'admin')
    await expect(page).toHaveURL(/\/$/)
    await page.goto('/programas')
    await expect(page.getByText('Movimento em casa', { exact: true }).first()).toBeVisible()
  })

  test('aluna assiste, pausa, conclui e consulta o histórico', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    const errors: string[] = []
    page.on('pageerror', error => errors.push(error.message))
    await signIn(page, 'student')
    await expect(page.getByText(/Olá, Lia/)).toBeVisible()
    await page.getByText('Marcha leve', { exact: true }).first().click()
    await page.getByRole('button', { name: 'Iniciar Treino' }).click()
    const player = page.locator('video')
    await expect(player).toBeVisible()
    await player.evaluate(async (el: HTMLVideoElement) => { el.muted = true; await el.play() })
    const finish = page.getByRole('button', { name: /Concluir treino|Registrar outra sessão/ })
    await expect(finish).toBeEnabled()
    await player.evaluate((el: HTMLVideoElement) => { el.pause(); el.currentTime = 30 })
    await expect.poll(() => player.evaluate((el: HTMLVideoElement) => el.readyState)).toBeGreaterThan(1)
    await finish.click()
    await expect(page.getByRole('heading', { name: 'Treino Concluído!' })).toBeVisible()
    await page.goto('/aluno/historico')
    await expect(page.getByText('Marcha leve', { exact: true }).first()).toBeVisible()
    await page.goto('/aluno/perfil')
    await page.getByRole('button', { name: /Sair/ }).click()
    await expect(page.locator('input[type=email]')).toBeVisible()
    expect(errors).toEqual([])
  })
})
