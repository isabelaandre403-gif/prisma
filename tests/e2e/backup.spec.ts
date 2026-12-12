import { expect, test } from '@playwright/test'
import { fileURLToPath } from 'node:url'
import { mkdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const foto = fileURLToPath(new URL('./fixtures/foto.jpg', import.meta.url))

test('Backup: exportar, excluir tudo e restaurar com fotos', async ({ page }, info) => {
  // Dados: um registro do Diário com foto e uma meta.
  await page.goto('./#/diario')
  await page.getByRole('button', { name: 'Fazer o primeiro registro' }).click()
  await page.getByRole('dialog').getByLabel('Título').fill('Fachada azul')
  await page.getByRole('dialog').locator('input[type=file][multiple][accept="image/*"]').setInputFiles(foto)
  await expect(page.getByRole('dialog').getByRole('button', { name: 'Remover imagem' })).toBeVisible()
  await page.getByRole('dialog').getByRole('button', { name: 'Criar registro' }).click()
  await expect(page.getByText('Registro criado.')).toBeVisible()

  // Exportar.
  await page.goto('./#/configuracoes')
  await page.getByRole('button', { name: 'Exportar backup' }).click()
  const downloadPromise = page.waitForEvent('download')
  await page.getByRole('dialog').getByRole('button', { name: 'Baixar arquivo' }).click()
  const download = await downloadPromise
  expect(download.suggestedFilename()).toMatch(/^PRISMA-backup-\d{4}-\d{2}-\d{2}-\d{2}h\d{2}\.zip$/)
  const zipPath = join(info.outputDir, 'backup.zip')
  await download.saveAs(zipPath)
  await expect(page.getByText(/Último backup:/)).toBeVisible()

  // Excluir tudo exige digitar EXCLUIR.
  await page.getByRole('button', { name: 'Excluir todos os dados' }).click()
  const del = page.getByRole('alertdialog')
  await expect(del.getByRole('button', { name: 'Excluir tudo definitivamente' })).toBeDisabled()
  await del.getByLabel('Para confirmar, digite EXCLUIR').fill('excluir')
  await del.getByRole('button', { name: 'Excluir tudo definitivamente' }).click()
  await page.waitForLoadState('load')
  await page.goto('./#/diario')
  await expect(page.getByRole('button', { name: 'Fazer o primeiro registro' })).toBeVisible()

  // Restaurar substituindo.
  await page.goto('./#/configuracoes')
  await page.getByTestId('restaurar-backup').setInputFiles(zipPath)
  const sheet = page.getByRole('dialog', { name: 'Restaurar backup' })
  await expect(sheet.getByText('Arquivo conferido')).toBeVisible()
  await expect(sheet.getByText('Fotos, áudios e anexos')).toBeVisible()
  await sheet.getByRole('button', { name: 'Substituir tudo' }).click()
  await page.getByRole('alertdialog', { name: 'Substituir todos os dados?' }).getByRole('button', { name: 'Confirmar: substituir tudo' }).click()
  await page.waitForTimeout(1500)

  await page.goto('./#/diario')
  await page.getByRole('link', { name: /Fachada azul/ }).click()
  await expect(page.locator('img[alt="Fachada azul"]')).toBeVisible()
})

test('Backup: arquivo invalido e recusado sem alterar nada', async ({ page }, info) => {
  // Caminho sem acentos: o anexo de arquivos falha em pastas com nomes acentuados.
  const dir = join(tmpdir(), `prisma-${info.workerIndex}-${Date.now()}`)
  mkdirSync(dir, { recursive: true })
  const bad = join(dir, 'nao-e-backup.zip')
  writeFileSync(bad, 'isto não é um zip')
  await page.goto('./#/configuracoes')
  await expect(page.getByText('Nenhum backup feito neste aparelho ainda.')).toBeVisible()
  await page.getByTestId('restaurar-backup').setInputFiles(bad)
  await expect(page.getByRole('alert').filter({ hasText: 'não é um ZIP válido' })).toBeVisible()
})
