import { expect, test } from '@playwright/test'

test('Academia: formação, disciplina, atividade e sessão de estudo', async ({ page }) => {
  await page.goto('./#/academia?aba=formacao')
  await page.getByRole('button', { name: 'Cadastrar', exact: true }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByLabel('Tipo')).toHaveValue('formal')
  await dialog.getByLabel('Nome').fill('Publicidade e Propaganda')
  await dialog.getByLabel('Instituição').fill('Universidade Teste')
  await dialog.getByRole('button', { name: 'Cadastrar' }).click()
  await expect(page.getByText('Salvo.')).toBeVisible()
  await expect(page.getByText('Publicidade e Propaganda')).toBeVisible()

  // Validação: disciplina sem nome não é salva.
  await page.getByRole('tab', { name: 'Disciplinas' }).click()
  await page.getByRole('button', { name: 'Adicionar disciplina' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Adicionar' }).click()
  await expect(page.getByText('Preencha disciplina ou matéria.')).toBeVisible()
  await page.getByRole('dialog').getByLabel('Disciplina ou matéria').fill('Semiótica')
  await page.getByRole('dialog').getByLabel('Assuntos da disciplina').fill('Signo\nÍcone, índice e símbolo')
  await page.getByRole('dialog').getByRole('button', { name: 'Adicionar' }).click()
  await page.getByRole('link', { name: /Semiótica/ }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Semiótica' })).toBeVisible()
  // Os conteúdos viram assuntos do Quadro de Estudos, ligados à disciplina.
  await expect(page.getByRole('link', { name: /Ícone, índice e símbolo/ })).toBeVisible()

  // Atividade dentro da disciplina, depois concluída.
  await page.getByRole('button', { name: 'Adicionar' }).click()
  await page.getByRole('dialog').getByLabel('O que fazer').fill('Ler Peirce, capítulo 2')
  await page.getByRole('dialog').getByLabel('Tipo').selectOption('leitura')
  await page.getByRole('dialog').getByRole('button', { name: 'Adicionar' }).click()
  await expect(page.getByText('Ler Peirce, capítulo 2')).toBeVisible()
  await page.getByRole('checkbox', { name: /Concluir Ler Peirce/ }).click()
  await expect(page.getByRole('checkbox', { name: /Reabrir Ler Peirce/ })).toBeVisible()

  // Sessão de estudo registrada aparece no total da semana.
  await page.goto('./#/academia?aba=estudo')
  await page.getByRole('button', { name: 'Registrar', exact: true }).click()
  await page.getByRole('dialog').getByLabel('Minutos').fill('50')
  await page.getByRole('dialog').getByRole('button', { name: 'Registrar' }).click()
  await expect(page.getByText('Sessão registrada.')).toBeVisible()
  await expect(page.getByText('50 min').first()).toBeVisible()

  // Persistência ao recarregar.
  await page.reload()
  await expect(page.getByText('50 min').first()).toBeVisible()
})
