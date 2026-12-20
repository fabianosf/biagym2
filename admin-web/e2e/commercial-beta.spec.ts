import { test, expect } from '@playwright/test'

const email = process.env.BETA_STUDENT_EMAIL
const password = process.env.BETA_STUDENT_PASSWORD
const adminEmail = process.env.BETA_ADMIN_EMAIL
const adminPassword = process.env.BETA_ADMIN_PASSWORD

test('assinante: login, navegação e jornada responsiva', async ({ page }) => {
  test.skip(!email || !password, 'Requires a seeded test-only beta account')
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/aluno')
  await page.locator('input[type=email]').fill(email!)
  await page.locator('input[type=password]').fill(password!)
  await page.getByRole('button', { name: /entrar/i }).click()
  await expect(page.getByRole('navigation', { name: 'Menu da aluna' })).toBeVisible()
  await expect(page.getByRole('heading', { name: /Mariana|Olá/i })).toBeVisible()
  await page.getByRole('navigation', { name: 'Menu da aluna' }).getByRole('link', { name: 'Jornada' }).click()
  await expect(page.getByRole('heading', { name: 'Minha jornada' })).toBeVisible()
  await expect(page.getByText('Meta semanal')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBeTruthy()
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.getByRole('navigation', { name: 'Menu da aluna' }).getByRole('link', { name: 'Início' }).click()
  await expect(page.getByRole('heading', { name: /Mariana|Olá/i })).toBeVisible()
  if (process.env.BETA_SCREENSHOTS)
    await page.screenshot({ path: process.env.BETA_SCREENSHOTS + '/student-desktop.png' })
  await page.setViewportSize({ width: 390, height: 844 })
  if (process.env.BETA_SCREENSHOTS)
    await page.screenshot({ path: process.env.BETA_SCREENSHOTS + '/student-mobile.png' })
})
test('admin: gestão comercial e filtros', async ({ page }) => {
  test.skip(!adminEmail || !adminPassword, 'Requires a seeded test-only administrator')
  await page.goto('/login')
  await page.locator('input[type=email]').fill(adminEmail!)
  await page.locator('input[type=password]').fill(adminPassword!)
  await page.getByRole('button', { name: /entrar/i }).click()
  await page.waitForURL((url) => !url.pathname.includes('/login'))
  await page.goto('/comercial')
  await expect(page.getByRole('heading', { name: 'Gestão comercial' })).toBeVisible()
  await page.getByRole('button', { name: 'Assinantes', exact: true }).click()
  await page.getByRole('textbox', { name: 'Buscar assinante' }).fill(email || '')
  await expect(page.getByRole('cell', { name: new RegExp(email || 'Mariana', 'i') })).toBeVisible()
  if (process.env.BETA_SCREENSHOTS)
    await page.screenshot({ path: process.env.BETA_SCREENSHOTS + '/admin.png' })
})

for (const admin of [true, false]) {
  test(
    (admin ? 'admin' : 'aluna') + ': sessão, configurações e saída sem 401/403',
    async ({ page, context }) => {
      const login = admin ? '/login' : '/aluno'
      const user = admin ? adminEmail : email
      const secret = admin ? adminPassword : password
      test.skip(!user || !secret, 'Requires test accounts')
      const errors: string[] = []
      page.on('pageerror', (e) => errors.push(e.message))
      page.on('response', (r) => {
        if (r.url().includes('/api/') && r.status() >= 400) errors.push(r.status() + ' ' + r.url())
      })
      await page.goto(login)
      await page.locator('input[type=email]').fill(user!)
      await page.locator('input[type=password]').fill(secret!)
      await page.getByRole('button', { name: 'Entrar', exact: true }).click()
      await expect(page.getByRole('navigation').first()).toBeVisible()
      await context.clearCookies({ name: admin ? 'biagym-access' : 'biagym-student-access' })
      await page.goto(admin ? '/configuracoes' : '/aluno/configuracoes')
      const exit = page.getByRole('button', { name: admin ? 'Sair' : 'Sair da conta', exact: true })
      await expect(exit).toBeVisible()
      await exit.click()
      await expect(page.locator('input[type=email]')).toBeVisible()
      await page.reload()
      await expect(page.locator('input[type=email]')).toBeVisible()
      expect((await context.cookies()).filter((c) => c.name.startsWith('biagym-'))).toEqual([])
      expect(errors).toEqual([])
    },
  )
}

test('falha de saída mantém a sessão e permite tentar novamente', async ({ page }) => {
  test.skip(!adminEmail || !adminPassword, 'Requires a test administrator')
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/login')
  await page.locator('input[type=email]').fill(adminEmail!)
  await page.locator('input[type=password]').fill(adminPassword!)
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
  const exit = page.getByRole('button', { name: 'Sair', exact: true })
  await expect(exit).toBeVisible()
  await page.route(
    '**/api/auth/logout/',
    (route) =>
      route.fulfill({
        status: 403,
        json: { detail: 'Acesso negado.' },
      }),
    { times: 1 },
  )
  await exit.click()
  await expect(page.getByText(/Não foi possível confirmar a saída/)).toBeVisible()
  await expect(exit).toBeEnabled()
  await exit.click()
  await expect(page.locator('input[type=email]')).toBeVisible()
  expect(errors).toEqual([])
})

test('financeiro e publicação de receita até a lista de compras', async ({ page, browser }) => {
  test.skip(!adminEmail || !adminPassword || !email || !password)
  await page.goto('/login')
  await page.locator('input[type=email]').fill(adminEmail!)
  await page.locator('input[type=password]').fill(adminPassword!)
  await page.getByRole('button', { name: /entrar/i }).click()
  await page.waitForURL((url) => !url.pathname.includes('/login'))
  await page.goto('/comercial')
  await page.getByRole('button', { name: 'Financeiro' }).click()
  await expect(page.getByRole('heading', { name: /Faturas pagas/ })).toBeVisible()
  await page.getByRole('button', { name: 'Conteúdos' }).click()
  const form = page.locator('form').filter({ hasText: 'Novo conteúdo' })
  await form.getByLabel('Título').fill('Vitamina de teste')
  await form.getByLabel('Ingredientes').fill('2 bananas')
  await form.getByLabel('Etapas').fill('Bater')
  await form.getByLabel('Preparo em minutos').fill('5')
  await form.getByLabel('Porções').fill('2')
  await form.getByLabel('Publicar para assinantes').check()
  await form.getByRole('button', { name: 'Salvar' }).click()
  await expect(page.getByText('Conteúdo salvo.')).toBeVisible()
  const student = await browser.newPage({ viewport: { width: 390, height: 844 } })
  await student.goto('/aluno')
  await student.locator('input[type=email]').fill(email!)
  await student.locator('input[type=password]').fill(password!)
  await student.getByRole('button', { name: /entrar/i }).click()
  await expect(student.getByRole('navigation', { name: 'Menu da aluna' })).toBeVisible()
  await student.goto('/aluno/jornada?area=recipe')
  const recipe = student.locator('article').filter({ hasText: 'Vitamina de teste' })
  await recipe.getByText('Favoritar receita').click()
  await expect(recipe.getByText('Remover dos favoritos')).toBeVisible()
  await recipe.getByText('+ 2 bananas').click()
  await student.getByText('Lista de compras (1)').click()
  await expect(student.getByText('✓ Comprei · 2 bananas')).toBeVisible()
  await student.close()
})
