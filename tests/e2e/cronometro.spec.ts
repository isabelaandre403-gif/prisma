import { expect, test } from '@playwright/test'

test('Cronômetro: escolher assunto do quadro, pausar, recarregar e encerrar sem perder a sessão', async ({ page }) => {
  // Um assunto no quadro, em "Estudando agora".
  await page.goto('./#/academia?aba=mapa')
  await page.getByRole('button', { name: 'Adicionar assunto', exact: true }).click()
  const form = page.getByRole('dialog')
  await form.getByLabel('Nome do assunto').fill('Mecânica Clássica')
  await form.getByLabel('Área de conhecimento').fill('Física')
  await form.getByLabel('Etapa').selectOption({ label: '3. Estudando agora' })
  await form.getByRole('button', { name: 'Adicionar assunto' }).click()
  await expect(page.getByText('Assunto adicionado.')).toBeVisible()

  // Início: o assunto aparece em "Estudando agora" e pode ser escolhido no cronômetro, sem digitar de novo.
  await page.goto('./#/')
  await expect(page.getByRole('heading', { name: 'Estudando agora' })).toBeVisible()
  await page.getByLabel('O que vai estudar').selectOption({ label: 'Mecânica Clássica' })
  await page.getByRole('button', { name: 'Começar' }).click()
  await expect(page.getByText('Estudando · Mecânica Clássica')).toBeVisible()

  // Pausa sobrevive a recarregar a página; o tempo não anda enquanto pausado.
  await page.getByRole('button', { name: 'Pausar' }).click()
  await expect(page.getByText('Pausado · Mecânica Clássica')).toBeVisible()
  const parado = await page.getByTestId('cronometro-tempo').textContent()
  await page.reload()
  await expect(page.getByText('Pausado · Mecânica Clássica')).toBeVisible()
  await page.waitForTimeout(1500)
  await expect(page.getByTestId('cronometro-tempo')).toHaveText(parado!)
  await page.getByRole('button', { name: 'Continuar' }).click()

  // Encerrar grava na hora. Fechar o formulário sem salvar não apaga a sessão.
  await page.getByRole('button', { name: 'Encerrar' }).click()
  await expect(page.getByText(/Sessão de 1 min registrada/)).toBeVisible()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByText('A sessão já está salva.')).toBeVisible()
  await dialog.getByRole('button', { name: 'Cancelar' }).click()
  await expect(page.getByRole('button', { name: 'Começar' })).toBeVisible()

  // A sessão está no histórico, ligada ao assunto, com horário e a pausa.
  await page.goto('./#/academia?aba=estudo')
  await expect(page.getByRole('button', { name: /Mecânica Clássica/ })).toContainText('1 pausa')
})
