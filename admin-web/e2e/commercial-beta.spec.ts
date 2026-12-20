import { test, expect } from '@playwright/test'

const email = process.env.BETA_STUDENT_EMAIL
const password = process.env.BETA_STUDENT_PASSWORD
const adminEmail = process.env.BETA_ADMIN_EMAIL
const adminPassword = process.env.BETA_ADMIN_PASSWORD

test('assinante: login, navegação e jornada responsiva', async ({page}) => {
  test.skip(!email || !password, 'Requires a seeded test-only beta account')
  await page.setViewportSize({width:390,height:844})
  await page.goto('/aluno')
  await page.locator('input[type=email]').fill(email!)
  await page.locator('input[type=password]').fill(password!)
  await page.getByRole('button',{name:/entrar/i}).click()
  await expect(page.getByRole('navigation',{name:'Menu da aluna'})).toBeVisible()
  await expect(page.getByRole('heading',{name:/Mariana|Olá/i})).toBeVisible()
  await page.getByRole('navigation',{name:'Menu da aluna'}).getByRole('link',{name:'Jornada'}).click()
  await expect(page.getByRole('heading',{name:'Minha jornada'})).toBeVisible()
  await expect(page.getByText('Meta semanal')).toBeVisible()
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBeTruthy()
  await page.setViewportSize({width:1440,height:900})
  await page.getByRole('navigation',{name:'Menu da aluna'}).getByRole('link',{name:'Início'}).click()
  await expect(page.getByRole('heading',{name:/Mariana|Olá/i})).toBeVisible()
  if(process.env.BETA_SCREENSHOTS) await page.screenshot({path:process.env.BETA_SCREENSHOTS+'/student-desktop.png'})
  await page.setViewportSize({width:390,height:844})
  if(process.env.BETA_SCREENSHOTS) await page.screenshot({path:process.env.BETA_SCREENSHOTS+'/student-mobile.png'})
})
test('admin: gestão comercial e filtros', async ({page}) => {
  test.skip(!adminEmail || !adminPassword, 'Requires a seeded test-only administrator')
  await page.goto('/login')
  await page.locator('input[type=email]').fill(adminEmail!)
  await page.locator('input[type=password]').fill(adminPassword!)
  await page.getByRole('button',{name:/entrar/i}).click()
  await page.waitForURL(url=>!url.pathname.includes('/login'))
  await page.goto('/comercial')
  await expect(page.getByRole('heading',{name:'Gestão comercial'})).toBeVisible()
  await page.getByRole('button',{name:'Assinantes',exact:true}).click()
  await page.getByRole('textbox',{name:'Buscar assinante'}).fill(email || '')
  await expect(page.getByRole('cell',{name:new RegExp(email || 'Mariana','i')})).toBeVisible()
  if(process.env.BETA_SCREENSHOTS) await page.screenshot({path:process.env.BETA_SCREENSHOTS+'/admin.png'})
})
