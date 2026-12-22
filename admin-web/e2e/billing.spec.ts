import { test, expect } from '@playwright/test'
const token = process.env.HUBLA_WEBHOOK_TOKEN
test.use({
  launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH },
})
test('assinatura, liberação, painel e reembolso', async ({ page, request }) => {
  test.skip(
    !token || process.env.PLAYWRIGHT_BASE_URL !== 'http://127.0.0.1:3097',
    'Execute scripts/test-hubla.sh',
  )
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/aluno', { waitUntil: 'commit' })
  await page.waitForURL('**/aluno/onboarding')
  await page.getByRole('button', { name: 'Começar' }).click()
  await expect(
    page.getByRole('link', { name: 'Testar assinatura' }),
  ).toHaveAttribute('href', 'https://pay.hubla.com.br/example')
  await page.locator('input[type=email]').fill('student@test.com')
  await page.locator('input[type=password]').fill('studentpass123')
  await page.locator('button[type=submit]').click()
  await expect(page.getByText('Acesso inativo')).toBeVisible()
  const now = new Date().toISOString()
  async function webhook(version: number) {
    const response = await request.post('/api/billing/hubla/webhook/', {
      headers: {
        'x-hubla-token': token!,
        'x-hubla-sandbox': 'true',
        'x-hubla-idempotency': 'event-' + version,
      },
      data: {
        type: version === 1 ? 'invoice.payment_succeeded' : 'invoice.refunded',
        version: '2.0.0',
        event: {
          product: { id: 'example' },
          subscriptions: [
            { id: 'sub', type: 'recurring', billingCycleMonths: 1 },
          ],
          user: { email: 'student@test.com' },
          invoice: {
            id: 'inv',
            version,
            subscriptionId: 'sub',
            status: version === 1 ? 'paid' : 'refunded',
            saleDate: now,
            dueDate: now,
            currency: 'BRL',
            amount: { totalCents: 8990 },
          },
        },
      },
    })
    expect(response.ok()).toBeTruthy()
  }
  await webhook(1)
  await page.getByText('Atualizar assinatura').click()
  await expect(page.getByText('Acesso ativo')).toBeVisible()
  await expect(page.getByText('BRL 89,90')).toBeVisible()
  const dashboard = page.waitForResponse(
    (r) =>
      r.url().endsWith('/api/users/dashboard/student/') && r.status() === 200,
  )
  await page.getByText('Voltar aos treinos').click()
  await expect(page).toHaveURL(/\/aluno$/)
  await dashboard
  await webhook(2)
  await page.goto('/aluno', { waitUntil: 'commit' })
  await expect(page.getByText('Reembolsada')).toBeVisible()
  await page.getByText('Sair da conta').click()
  await expect(
    page.getByRole('link', { name: 'Testar assinatura' }),
  ).toBeVisible()
  await page.goto('/login')
  await page.locator('input[type=email]').fill('admin@test.com')
  await page.locator('input[type=password]').fill('adminpass123')
  await page.locator('button[type=submit]').click()
  await expect(page.getByText('Pagamentos · Hubla')).toBeVisible()
  await expect(page.getByText(/Reembolsada \(1\)/)).toBeVisible()
})

test('convite de cortesia, primeiro acesso por e-mail e encerramento', async ({
  page,
  browser,
}) => {
  const dir = process.env.WELCOME_TEST_DIR
  test.skip(
    !dir || process.env.PLAYWRIGHT_BASE_URL !== 'http://127.0.0.1:3097',
    'Execute scripts/test-hubla.sh',
  )
  const { readFileSync } = await import('node:fs')
  const { execFileSync } = await import('node:child_process')
  const id = readFileSync(dir + '/student.txt', 'utf8')
    .trim()
    .split('\n')
    .pop()
  await page.goto('/login')
  await page.locator('input[type=email]').fill('admin@test.com')
  await page.locator('input[type=password]').fill('adminpass123')
  await page.locator('button[type=submit]').click()
  await expect(page.getByText('Pagamentos · Hubla')).toBeVisible()
  await page.goto('/alunos/' + id)
  await page.getByLabel('Dias de cortesia').fill('10')
  await page.getByRole('button', { name: 'Liberar e enviar convite' }).click()
  await expect(page.getByText(/Cortesia até/)).toBeVisible()
  execFileSync('python', ['manage.py', 'send_welcomes'], {
    cwd: '../biagym-backend',
  })
  const message = readFileSync(dir + '/welcome.txt', 'utf8')
  const url = message
    .split('\n')
    .find((line) => line.startsWith('http://127.0.0.1:3097/aluno/recuperar#'))!
  expect(Boolean(url)).toBeTruthy()
  const student = await browser.newPage({
    viewport: { width: 390, height: 844 },
  })
  await student.goto(url)
  await student.locator('input[name=password]').fill('Treino!2026Exemplo')
  await student.getByRole('button', { name: 'Salvar senha' }).click()
  await student.getByRole('link', { name: 'Entrar no Mãe Atleta' }).click()
  await student.locator('input[name=email]').fill('invite@example.com')
  await student.locator('input[name=password]').fill('Treino!2026Exemplo')
  const loaded = student.waitForResponse(
    (r) => r.url().endsWith('/api/users/dashboard/student/') && r.ok(),
  )
  await student.locator('button[type=submit]').click()
  await loaded
  await student.goto('/aluno/planos')
  await expect(student.getByText(/Cortesia até/)).toBeVisible()
  page.once('dialog', (dialog) => dialog.accept())
  await page.getByText('Encerrar cortesia').click()
  await expect(page.getByText('Liberar e enviar convite')).toBeVisible()
  await student.reload()
  await expect(student.getByText('Acesso inativo')).toBeVisible()
  await student.close()
})
