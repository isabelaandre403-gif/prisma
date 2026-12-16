import { expect, test } from '@playwright/test'

const areas = [
  { name: 'Quadro', heading: 'Quadro de Estudos' },
  { name: 'Calendário', heading: 'Calendário' },
  { name: 'Academia', heading: 'Academia' },
]

test('abre no Início com saudação e tema da semana', async ({ page }) => {
  await page.goto('./')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Bom dia|Boa tarde|Boa noite/)
  await expect(page.getByRole('heading', { name: 'Tema da semana' })).toBeVisible()
})

test('navega por todas as áreas', async ({ page, isMobile }) => {
  await page.goto('./')
  const nav = page.getByRole('navigation', { name: isMobile ? 'Áreas principais' : 'Áreas do PRISMA' })

  for (const area of areas) {
    await nav.getByRole('link', { name: area.name }).click()
    await expect(page.getByRole('heading', { level: 1, name: area.heading })).toBeVisible()
  }

  const secundarias = ['Discovery', 'Laboratório', 'Diário Visual', 'Repertório', 'Portfólio Vivo', 'Carreira', 'Evolução', 'Configurações']
  for (const nome of secundarias) {
    if (isMobile) {
      await page.getByRole('button', { name: 'Mais' }).click()
      await page.getByRole('dialog').getByRole('link', { name: new RegExp(nome) }).click()
    } else {
      await nav.getByRole('link', { name: nome }).click()
    }
    await expect(page.getByRole('heading', { level: 1, name: nome })).toBeVisible()
  }
})

test('o tema escolhido continua depois de recarregar', async ({ page }) => {
  await page.goto('./#/configuracoes')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'escuro')
  await page.getByRole('radio', { name: 'Claro' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'claro')

  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'claro')
  await expect(page.getByRole('radio', { name: 'Claro' })).toHaveAttribute('aria-checked', 'true')
})

test('dados gravados no banco local continuam após fechar e reabrir', async ({ page, context }) => {
  await page.goto('./#/configuracoes')
  await expect(page.getByText('0 no total')).toBeVisible()

  // Grava direto no IndexedDB, como um módulo faria, e reabre em outra aba.
  await page.evaluate(
    () =>
      new Promise<void>((resolve, reject) => {
        const req = indexedDB.open('prisma')
        req.onsuccess = () => {
          const tx = req.result.transaction('goals', 'readwrite')
          const now = new Date().toISOString()
          tx.objectStore('goals').add({ id: 'meta-teste', title: 'Meta de teste', createdAt: now, updatedAt: now })
          tx.oncomplete = () => {
            req.result.close()
            resolve()
          }
          tx.onerror = () => reject(tx.error)
        }
        req.onerror = () => reject(req.error)
      }),
  )
  await page.close()

  const reopened = await context.newPage()
  await reopened.goto('./#/configuracoes')
  await expect(reopened.getByText('1 no total')).toBeVisible()
})

test('funciona sem internet depois do primeiro carregamento', async ({ page, context }) => {
  await page.goto('./')
  await page.evaluate(async () => {
    const reg = await navigator.serviceWorker.ready
    return reg.active?.state
  })
  // Espera o service worker assumir a página.
  await page.reload()
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true)

  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Bom dia|Boa tarde|Boa noite/)
  await page.goto('./#/configuracoes')
  await expect(page.getByText(/Offline/)).toBeVisible()
  await context.setOffline(false)
})
