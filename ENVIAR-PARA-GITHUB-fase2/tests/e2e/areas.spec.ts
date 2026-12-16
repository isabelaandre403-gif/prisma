import { expect, test } from '@playwright/test'

test('Áreas: criar área, trilha independente, disciplina com assuntos e ver tudo ligado', async ({ page }) => {
  await page.goto('./#/academia?aba=formacao')
  await expect(page.getByText('Nenhuma área ainda')).toBeVisible()

  // Área de interesse.
  await page.getByRole('button', { name: 'Criar área' }).click()
  let dialog = page.getByRole('dialog')
  await dialog.getByLabel('Nome da área').fill('Física')
  await dialog.getByLabel('Objetivo nesta área').fill('Entender mecânica para a engenharia.')
  await dialog.getByRole('button', { name: 'Criar área' }).click()
  await expect(page.getByText('Área criada.')).toBeVisible()

  // Trilha independente, sem instituição.
  await page.getByRole('button', { name: 'Nova formação ou trilha' }).click()
  dialog = page.getByRole('dialog')
  await dialog.getByLabel('Tipo').selectOption('independente')
  await dialog.getByLabel('Nome').fill('Física por conta própria')
  await dialog.getByLabel('Área de interesse').selectOption({ label: 'Física' })
  await dialog.getByRole('button', { name: 'Cadastrar' }).click()
  await expect(page.getByText('Trilha independente', { exact: false }).first()).toBeVisible()

  // Disciplina da área, com assuntos que vão para o Mapa (fora do quadro).
  await page.goto('./#/academia?aba=disciplinas')
  await page.getByRole('button', { name: 'Adicionar disciplina' }).click()
  dialog = page.getByRole('dialog')
  await dialog.getByLabel('Disciplina ou matéria').fill('Mecânica Clássica')
  await dialog.getByLabel('Área de interesse').selectOption({ label: 'Física' })
  await dialog.getByLabel('Formação ou trilha').selectOption({ label: 'Física por conta própria (trilha)' })
  await dialog.getByLabel('Assuntos da disciplina').fill('Leis de Newton\nTrabalho e energia')
  await dialog.getByRole('button', { name: 'Adicionar' }).click()
  await expect(page.getByText('Disciplina adicionada.')).toBeVisible()
  await expect(page.getByRole('link', { name: /Mecânica Clássica/ })).toContainText('2 assuntos')

  await page.getByRole('link', { name: /Mecânica Clássica/ }).click()
  await expect(page.getByRole('link', { name: 'Física' })).toBeVisible()
  await page.getByRole('link', { name: /Leis de Newton/ }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Leis de Newton' })).toBeVisible()
  await expect(page.getByText('Disciplina: Mecânica Clássica')).toBeVisible()
  await expect(page.getByText('Fora do quadro (só na biblioteca)')).toBeVisible()

  // A página da área junta tudo; continua depois de recarregar.
  await page.goto('./#/academia?aba=formacao')
  await page.getByRole('link', { name: /Física/ }).first().click()
  await page.reload()
  await expect(page.getByRole('heading', { level: 1, name: 'Física' })).toBeVisible()
  await expect(page.getByText('Nada no quadro · 2 assuntos')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Mecânica Clássica' })).toBeVisible()
  await expect(page.getByText('Física por conta própria')).toBeVisible()

  // Área com conteúdo não é excluída: pode ser arquivada.
  await page.getByRole('button', { name: 'Excluir' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Excluir' }).click()
  await expect(page.getByText(/arquive/)).toBeVisible()
  await page.getByRole('button', { name: 'Fechar aviso' }).last().click()
  await page.getByRole('button', { name: 'Arquivar área' }).click()
  await expect(page.getByText('Área arquivada. Nada foi apagado.')).toBeVisible()
})
