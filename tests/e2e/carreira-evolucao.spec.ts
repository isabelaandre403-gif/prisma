import { expect, test } from '@playwright/test'

test('Carreira: perfil, experiência com competências e currículo sem dados inventados', async ({ page }) => {
  await page.goto('./#/carreira')
  await page.getByRole('button', { name: 'Preencher perfil' }).click()
  let dialog = page.getByRole('dialog')
  await dialog.getByLabel('Nome', { exact: true }).fill('Ana Teste')
  await dialog.getByLabel('E-mail').fill('ana@exemplo')
  await dialog.getByRole('button', { name: 'Salvar' }).click()
  await expect(dialog.getByText('Confira o e-mail.')).toBeVisible()
  await dialog.getByLabel('E-mail').fill('ana@exemplo.com')
  await dialog.getByLabel('Resumo profissional').fill('Estudante de publicidade interessada em branding.')
  await dialog.getByRole('button', { name: 'Salvar' }).click()
  await expect(page.getByText('Perfil salvo.')).toBeVisible()

  await page.getByRole('tab', { name: 'Experiências' }).click()
  await page.getByRole('button', { name: 'Nova experiência' }).click()
  dialog = page.getByRole('dialog')
  await dialog.getByLabel('Empresa ou instituição').fill('Agência Júnior da Faculdade')
  await dialog.getByLabel('Cargo ou função').fill('Assistente de branding')
  await dialog.getByLabel('Atividades realizadas').fill('Apoio na criação de identidade visual')
  await dialog.getByLabel('Competências utilizadas').fill('Identidade visual')
  await dialog.getByLabel('Competências utilizadas').press('Enter')
  await dialog.getByRole('button', { name: 'Adicionar' }).click()
  await expect(page.getByText('Assistente de branding')).toBeVisible()

  await page.getByRole('tab', { name: 'Competências' }).click()
  await expect(page.getByRole('button', { name: /Identidade visual/ })).toBeVisible()

  await page.getByRole('tab', { name: 'Currículos' }).click()
  await page.getByRole('button', { name: 'Montar currículo' }).click()
  await page.getByRole('dialog').getByLabel('Objetivo').selectOption('Branding')
  await page.getByRole('dialog').getByRole('button', { name: 'Montar' }).click()

  const doc = page.locator('article.print-page')
  await expect(doc.getByText('Ana Teste')).toBeVisible()
  await expect(doc.getByText('Assistente de branding, Agência Júnior da Faculdade')).toBeVisible()
  await expect(doc.getByText('Estudante de publicidade interessada em branding.')).toBeVisible()
  // Não aparecem seções sem dados cadastrados.
  await expect(doc.getByText('Idiomas')).toHaveCount(0)
  await expect(doc.getByText('Projetos')).toHaveCount(0)

  // Desmarcar uma experiência tira do currículo.
  await page.getByRole('checkbox', { name: /Assistente de branding/ }).click()
  await expect(doc.getByText('Assistente de branding, Agência Júnior da Faculdade')).toHaveCount(0)
})

test('Evolução: reflexão, meta e linha do tempo', async ({ page }) => {
  await page.goto('./#/evolucao?aba=reflexoes')
  await page.getByRole('button', { name: 'Escrever a primeira' }).click()
  await page.getByRole('dialog').getByLabel('O que aprendi recentemente?').fill('Que repetição tem limite.')
  await page.getByRole('dialog').getByRole('button', { name: 'Salvar reflexão' }).click()
  await expect(page.getByText('Que repetição tem limite.')).toBeVisible()

  await page.getByRole('tab', { name: 'Metas' }).click()
  await page.getByRole('button', { name: 'Nova meta' }).click()
  await page.getByRole('dialog').getByLabel('Meta', { exact: true }).fill('Montar o primeiro projeto de branding')
  await page.getByRole('dialog').getByRole('button', { name: 'Salvar' }).click()
  await page.getByRole('button', { name: 'Alcancei' }).click()

  await page.getByRole('tab', { name: 'Caminho' }).click()
  await expect(page.getByRole('link', { name: 'Alcançou: Montar o primeiro projeto de branding' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Escreveu uma reflexão' })).toBeVisible()
})

test('Início mostra prioridades e estudo da semana', async ({ page }) => {
  await page.goto('./#/academia?aba=agenda')
  await page.getByRole('button', { name: 'Adicionar a primeira' }).click()
  const d = new Date()
  d.setDate(d.getDate() + 1)
  const tomorrow = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  await page.getByRole('dialog').getByLabel('O que fazer').fill('Entregar resenha')
  await page.getByRole('dialog').getByLabel('Prazo').fill(tomorrow)
  await page.getByRole('dialog').getByRole('button', { name: 'Adicionar' }).click()

  await page.goto('./#/')
  await expect(page.getByRole('heading', { name: 'Prioridades atuais' })).toBeVisible()
  await expect(page.getByText('Entregar resenha')).toBeVisible()
  await expect(page.getByText('amanhã')).toBeVisible()
  await expect(page.getByRole('region', { name: 'Tema da semana' })).toBeVisible()
})
