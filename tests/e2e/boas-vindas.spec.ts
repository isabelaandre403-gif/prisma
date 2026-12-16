import { expect, test } from '@playwright/test'

test('Primeiros passos: nome, áreas e pacotes opcionais; o Laboratório já vem com Estudo ativo', async ({ page }) => {
  await page.goto('./')
  const card = page.getByRole('region', { name: 'Comece por aqui' })
  await expect(card).toBeVisible()
  await card.getByRole('link', { name: 'Primeiros passos' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Primeiros passos' })).toBeVisible()

  await page.getByLabel('Seu nome').fill('Ana')
  await page.getByRole('group', { name: 'Sugestões de áreas' }).getByRole('button', { name: 'Física' }).click()
  await page.getByLabel('Outra área').fill('Engenharia Aeroespacial')
  await page.getByRole('button', { name: 'Adicionar', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Tirar Engenharia Aeroespacial' })).toBeVisible()
  await page.getByRole('button', { name: 'Concluir' }).click()

  // Vai para o Quadro, e as áreas estão no filtro.
  await expect(page).toHaveURL(/#\/quadro/)
  await expect(page.getByRole('combobox', { name: 'Área de conhecimento' }).locator('option', { hasText: 'Engenharia Aeroespacial' })).toHaveCount(1)
  await expect(page.getByRole('combobox', { name: 'Área de conhecimento' }).locator('option', { hasText: 'Física' })).toHaveCount(1)

  // Início: saudação com o nome e sem o cartão.
  await page.goto('./')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/, Ana$/)
  await expect(page.getByRole('region', { name: 'Comece por aqui' })).toHaveCount(0)

  // Laboratório: Estudo ativo e Criatividade; o pacote de comunicação é opcional.
  await page.goto('./#/laboratorio')
  await expect(page.getByRole('heading', { level: 1, name: 'Laboratório' })).toBeVisible()
  await page.getByRole('searchbox', { name: 'Buscar exercícios' }).fill('palavras simples')
  await expect(page.getByRole('link', { name: /Explicar com palavras simples/ })).toBeVisible()
  await page.getByRole('searchbox', { name: 'Buscar exercícios' }).fill('Briefing reverso')
  await expect(page.getByRole('link', { name: /Briefing reverso/ })).toHaveCount(0)
  await page.getByRole('region', { name: 'Pacotes de exercícios' }).getByRole('button', { name: 'Adicionar pacote' }).click()
  await expect(page.getByText('Pacote "Comunicação, publicidade e marca" adicionado ao Laboratório.')).toBeVisible()
  await expect(page.getByRole('link', { name: /Briefing reverso/ })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Pacotes de exercícios' })).toHaveCount(0)
})

test('Primeiros passos: "Agora não" some com o cartão', async ({ page }) => {
  await page.goto('./')
  await page.getByRole('region', { name: 'Comece por aqui' }).getByRole('button', { name: 'Agora não' }).click()
  await expect(page.getByRole('region', { name: 'Comece por aqui' })).toHaveCount(0)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Tema da semana' })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Comece por aqui' })).toHaveCount(0)
})
