import { expect, test } from '@playwright/test'

test('Laboratório: resposta salva sozinha, conclusão e transformação em projeto', async ({ page }) => {
  await page.goto('./#/laboratorio')
  await page.getByRole('searchbox', { name: 'Buscar exercícios' }).fill('Trinta usos')
  await page.getByRole('link', { name: /Trinta usos para um objeto comum/ }).click()
  await page.getByRole('button', { name: 'Começar exercício' }).click()

  await page.getByLabel('Resposta', { exact: true }).fill('1. Marcador de página\n2. Gancho de cortina')
  await expect(page.getByText('Salvo automaticamente')).toBeVisible({ timeout: 5000 })

  // A resposta continua lá depois de recarregar.
  await page.reload()
  await expect(page.getByLabel('Resposta', { exact: true })).toHaveValue(/Marcador de página/)

  await page.getByLabel('Reflexão final').fill('Mudar de categoria destravou as ideias.')
  await page.getByRole('button', { name: 'Concluir exercício' }).click()
  await expect(page.getByText('Exercício concluído.')).toBeVisible()

  await page.getByRole('button', { name: 'Transformar em projeto de portfólio' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Trinta usos para um objeto comum' })).toBeVisible()
  await expect(page.getByText('Exercício criativo').first()).toBeVisible()
  await expect(page.getByText('Rascunho', { exact: true })).toBeVisible()
  await expect(page.getByText('Gancho de cortina')).toBeVisible()

  // Resultados exigem indicar a natureza (comprovado, esperado ou hipótese).
  await page.getByRole('button', { name: 'Resultados' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Resultados').fill('Gerar ideias para a feira de ciências da escola.')
  await dialog.getByRole('button', { name: 'Salvar' }).click()
  await expect(dialog.getByText('Preencha natureza do resultado.')).toBeVisible()
  await dialog.getByLabel('Natureza do resultado').selectOption('esperado')
  await dialog.getByRole('button', { name: 'Salvar' }).click()
  await expect(page.getByText('Resultado esperado')).toBeVisible()

  // O exercício mostra o vínculo com o projeto.
  await page.goBack()
  await expect(page.getByRole('button', { name: 'Ver projeto no portfólio' })).toBeVisible()
})

test('Portfólio: projeto manual exige classificação e aparece na apresentação', async ({ page }) => {
  await page.goto('./#/portfolio')
  await page.getByRole('button', { name: 'Criar do zero' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Nome do projeto').fill('Identidade para feira de bairro')
  await dialog.getByRole('button', { name: 'Criar projeto' }).click()
  await expect(dialog.getByText('Preencha classificação.')).toBeVisible()
  await dialog.getByLabel('Classificação').selectOption('autoral')
  await dialog.getByRole('button', { name: 'Criar projeto' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Identidade para feira de bairro' })).toBeVisible()
  await expect(page.getByText('Projeto autoral')).toBeVisible()

  await page.getByRole('button', { name: 'Conceito criativo' }).click()
  await page.getByRole('dialog').getByLabel('Conceito criativo').fill('A feira como palco do bairro.')
  await page.getByRole('dialog').getByRole('button', { name: 'Salvar' }).click()

  await page.goto('./#/portfolio/apresentacao')
  await expect(page.getByRole('checkbox', { name: /Identidade para feira de bairro/ })).toHaveAttribute('aria-checked', 'true')
  await expect(page.getByText('A feira como palco do bairro.')).toBeVisible()
})

test('Portfólio: sugestão só vira projeto depois de aprovada', async ({ page }) => {
  // Conclui um exercício para gerar uma sugestão.
  await page.goto('./#/laboratorio')
  await page.getByRole('searchbox', { name: 'Buscar exercícios' }).fill('Cinco porquês')
  await page.getByRole('link', { name: /Cinco porquês/ }).click()
  await page.getByRole('button', { name: 'Começar exercício' }).click()
  await page.getByLabel('Resposta', { exact: true }).fill('O problema real era a falta de rotina.')
  await page.getByRole('button', { name: 'Concluir exercício' }).click()

  await page.goto('./#/portfolio?aba=sugestoes')
  await expect(page.getByText('Exercício concluído', { exact: true })).toBeVisible()
  const before = await page.evaluate(() => new Promise<number>((res) => { const r = indexedDB.open('prisma'); r.onsuccess = () => { const q = r.result.transaction('portfolioProjects').objectStore('portfolioProjects').count(); q.onsuccess = () => { r.result.close(); res(q.result) } } }))
  expect(before).toBe(0)

  await page.getByRole('button', { name: 'Revisar e criar rascunho' }).click()
  await page.getByRole('dialog').getByLabel('Classificação').selectOption('exercicio-criativo')
  await page.getByRole('dialog').getByRole('button', { name: 'Aprovar e criar rascunho' }).click()
  await expect(page.getByText('Criado a partir de sugestão')).toBeVisible()
})
