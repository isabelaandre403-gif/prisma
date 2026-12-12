import { expect, test } from '@playwright/test'

test('Discovery: tema da semana, investigação, anotação e biblioteca', async ({ page }) => {
  await page.goto('./#/discovery')
  const weekly = page.getByRole('region', { name: 'Tema da semana' })
  await expect(weekly).toBeVisible()
  const firstTitle = await weekly.locator('p.font-display').first().textContent()

  // Sortear outro troca o tema.
  await weekly.getByRole('button', { name: 'Sortear outro' }).click()
  await expect(weekly.locator('p.font-display').first()).not.toHaveText(firstTitle ?? '')

  await weekly.getByRole('link', { name: 'Abrir tema' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await page.getByRole('button', { name: 'Iniciar investigação' }).click()
  await expect(page.getByText('Investigação iniciada.')).toBeVisible()

  await page.getByRole('radio', { name: 'Descoberta' }).click()
  await page.getByLabel('Nova descoberta').fill('A repetição só agrada até certo ponto.')
  await page.getByRole('button', { name: 'Salvar', exact: true }).click()
  await expect(page.getByText('A repetição só agrada até certo ponto.')).toBeVisible()

  await page.getByRole('button', { name: 'Favoritar' }).click()
  await expect(page.getByRole('button', { name: 'Remover dos favoritos' })).toBeVisible()

  await page.goto('./#/discovery?aba=minhas')
  await expect(page.getByText('Em investigação (1)')).toBeVisible()

  // Biblioteca com busca e filtro por área.
  await page.goto('./#/discovery')
  await expect(page.getByText('64 temas')).toBeVisible()
  await page.getByRole('combobox', { name: 'Área' }).selectOption('Fotografia')
  await expect(page.getByText('2 temas')).toBeVisible()
  await page.getByRole('combobox', { name: 'Área' }).selectOption('')
  await page.getByRole('searchbox', { name: 'Buscar na biblioteca' }).fill('kuleshov')
  await expect(page.getByRole('link', { name: /efeito Kuleshov/i })).toBeVisible()
})

test('Discovery: tema próprio', async ({ page }) => {
  await page.goto('./#/discovery')
  await page.getByRole('button', { name: 'Tema próprio' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Título').fill('Tipografia vernacular nas feiras')
  await dialog.getByLabel('Área', { exact: true }).selectOption('Design')
  await dialog.getByRole('button', { name: 'Criar tema' }).click()
  await page.getByRole('radio', { name: /Meus temas/ }).click()
  await page.getByRole('link', { name: /Tipografia vernacular/ }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Tipografia vernacular nas feiras' })).toBeVisible()
  await expect(page.getByText('Tema próprio')).toBeVisible()
})
