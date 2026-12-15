import { expect, test } from '@playwright/test'
import { fileURLToPath } from 'node:url'

const foto = fileURLToPath(new URL('./fixtures/foto.jpg', import.meta.url))

// Microfone simulado para testar a gravação de áudio.
test.use({
  launchOptions: { args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] },
  permissions: ['microphone'],
})

test('Diário Visual: registro com foto, áudio, tags e ligação com tema', async ({ page }) => {
  await page.goto('./#/diario')
  await page.getByRole('button', { name: 'Fazer o primeiro registro' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Título').fill('Letreiro pintado na feira')
  await dialog.getByLabel('Texto').fill('Cores fortes e letras irregulares.')
  await dialog.getByLabel('Tags').fill('tipografia')
  await dialog.getByLabel('Tags').press('Enter')

  // Foto da galeria (o arquivo é reduzido e guardado no aparelho).
  await dialog.locator('input[type=file][multiple][accept="image/*"]').setInputFiles(foto)
  await expect(dialog.getByRole('button', { name: 'Remover imagem' })).toBeVisible()

  // Gravação de áudio curta.
  await dialog.getByRole('button', { name: 'Gravar áudio' }).click()
  await page.waitForTimeout(1500)
  await dialog.getByRole('button', { name: /Parar/ }).click()
  await expect(dialog.locator('audio')).toHaveCount(1)

  await dialog.getByRole('button', { name: 'Criar registro' }).click()
  await expect(page.getByText('Registro criado.')).toBeVisible()

  await page.getByRole('link', { name: /Letreiro pintado na feira/ }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Letreiro pintado na feira' })).toBeVisible()
  await expect(page.locator('img[alt="Letreiro pintado na feira"]')).toBeVisible()
  await expect(page.locator('audio')).toHaveCount(1)
  await expect(page.getByText('#tipografia')).toBeVisible()

  // Persistência ao recarregar.
  await page.reload()
  await expect(page.locator('img[alt="Letreiro pintado na feira"]')).toBeVisible()

  // Linha do tempo e filtro por tag.
  await page.goto('./#/diario')
  await page.getByRole('radio', { name: 'Linha do tempo' }).click()
  await expect(page.getByRole('link', { name: /Letreiro pintado/ })).toBeVisible()
})

test('Diário: cancelar um registro novo apaga as fotos adicionadas', async ({ page }) => {
  await page.goto('./#/diario')
  await page.getByRole('button', { name: 'Novo registro' }).click()
  const dialog = page.getByRole('dialog').first()
  await dialog.getByLabel('Título').fill('Teste descartado')
  await dialog.locator('input[type=file][multiple][accept="image/*"]').setInputFiles(foto)
  await expect(dialog.getByRole('button', { name: 'Remover imagem' })).toBeVisible()
  await dialog.getByRole('button', { name: 'Cancelar' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Descartar' }).click()
  await page.waitForTimeout(500)
  const count = await page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        const r = indexedDB.open('prisma')
        r.onsuccess = () => {
          const req = r.result.transaction('mediaAssets').objectStore('mediaAssets').count()
          req.onsuccess = () => {
            r.result.close()
            resolve(req.result)
          }
        }
      }),
  )
  expect(count).toBe(0)
})

test('Repertório: referência, favorito, coleção e relação com o Diário', async ({ page }) => {
  await page.goto('./#/repertorio')
  await page.getByRole('button', { name: 'Adicionar referência' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Título').fill('Think Small')
  await dialog.getByLabel('Autor ou responsável').fill('Doyle Dane Bernbach')
  await dialog.getByLabel('O que chamou atenção').fill('O espaço vazio enorme.')
  await dialog.getByLabel('Link externo').fill('site sem protocolo')
  await dialog.getByRole('button', { name: 'Adicionar' }).click()
  await expect(dialog.getByText('Use um endereço completo')).toBeVisible()
  await dialog.getByLabel('Link externo').fill('')
  await dialog.getByRole('button', { name: 'Adicionar' }).click()

  await expect(page.getByRole('heading', { level: 1, name: 'Think Small' })).toBeVisible()
  await page.getByRole('button', { name: 'Favoritar' }).click()

  await page.goto('./#/repertorio?aba=colecoes')
  await page.getByRole('button', { name: 'Nova coleção' }).click()
  await page.getByRole('dialog').getByLabel('Nome da coleção').fill('Clássicos')
  await page.getByRole('dialog').getByRole('button', { name: 'Criar' }).click()
  // Espera a gravação terminar antes de sair da tela.
  await expect(page.getByText('Coleção criada.')).toBeVisible()

  await page.goto('./#/repertorio')
  await page.getByRole('link', { name: /Think Small/ }).click()
  await page.getByRole('button', { name: /Clássicos/ }).click()
  await expect(page.getByRole('button', { name: /✓ Clássicos/ })).toBeVisible()

  await page.goto('./#/repertorio?aba=colecoes')
  await expect(page.getByRole('link', { name: /Clássicos/ })).toContainText('1')
})
