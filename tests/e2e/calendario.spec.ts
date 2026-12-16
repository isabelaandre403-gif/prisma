import { expect, test } from '@playwright/test'

/** Hoje, no fuso do navegador, como AAAA-MM-DD. */
async function todayIso(page: import('@playwright/test').Page) {
  return page.evaluate(() => {
    const d = new Date()
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  })
}

test('Calendário: agendar com repetição, estudar pelo compromisso, reagendar e excluir um dia', async ({ page }) => {
  // Um assunto no quadro para ligar ao compromisso.
  await page.goto('./#/quadro')
  await page.getByRole('button', { name: 'Adicionar assunto', exact: true }).click()
  let form = page.getByRole('dialog')
  await form.getByLabel('Nome do assunto').fill('Cálculo I')
  await form.getByLabel('Área de conhecimento').fill('Matemática')
  await form.getByLabel('Etapa').selectOption({ label: '3. Estudando agora' })
  await form.getByRole('button', { name: 'Adicionar assunto' }).click()
  await expect(page.getByText('Assunto adicionado.')).toBeVisible()

  // Da página do assunto, "Agendar no Calendário" abre o formulário já com o assunto.
  await page.goto('./#/quadro?vista=biblioteca')
  await page.getByRole('link', { name: /Cálculo I/ }).first().click()
  await page.getByRole('link', { name: 'Agendar no Calendário' }).click()
  await expect(page).toHaveURL(/#\/calendario/)
  form = page.getByRole('dialog')
  await expect(form.getByLabel('Assunto do Quadro de Estudos')).toHaveValue(/.+/)
  const today = await todayIso(page)
  await expect(form.getByLabel('Dia')).toHaveValue(today)
  await form.getByLabel('Horário').fill('19:30')
  await form.getByLabel('Duração (minutos)').fill('45')
  await form.getByLabel('Repetição').selectOption({ label: 'Todo dia' })
  await form.getByRole('button', { name: 'Agendar' }).click()
  await expect(page.getByText('Compromisso agendado.')).toBeVisible()

  // A semana mostra o compromisso todos os dias a partir de hoje.
  const todaySection = page.getByRole('region', { name: /, hoje$/ })
  await expect(todaySection.getByRole('button', { name: /Cálculo I, 19:30, 45 min/ })).toBeVisible()

  // Estudar pelo compromisso: o cronômetro começa com o assunto, aparece na barra e marca o dia como feito.
  await todaySection.getByRole('button', { name: /Cálculo I, 19:30/ }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Estudar agora' }).click()
  const bar = page.getByRole('region', { name: 'Cronômetro em andamento' })
  await expect(bar).toContainText('Estudando · Cálculo I')
  await bar.getByRole('button', { name: 'Encerrar cronômetro' }).click()
  await expect(page.getByText(/Sessão de 1 min registrada/)).toBeVisible()
  await page.getByRole('dialog').getByRole('button', { name: 'Cancelar' }).click()
  await expect(todaySection.getByRole('button', { name: /Cálculo I, 19:30, 45 min, feito/ })).toBeVisible()

  // Reagendar só o dia de amanhã para as 08:00 (no mês, para não depender da semana).
  await page.goto('./#/calendario?vista=mes')
  const tomorrow = await page.evaluate(() => {
    const d = new Date()
    d.setDate(d.getDate() + 1)
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  })
  await page.goto(`./#/calendario?vista=mes&dia=${tomorrow}`)
  const daySection = page.getByRole('region', { name: /\d+ de [a-zç]+(, hoje)?$/ })
  await daySection.getByRole('button', { name: /Cálculo I, 19:30/ }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Reagendar este dia' }).click()
  await page.getByRole('dialog').getByLabel('Novo horário').fill('08:00')
  await page.getByRole('dialog').getByRole('button', { name: 'Reagendar', exact: true }).click()
  await expect(page.getByText('Compromisso reagendado.')).toBeVisible()
  await expect(daySection.getByRole('button', { name: /Cálculo I, 08:00/ })).toBeVisible()
  await expect(daySection.getByRole('button', { name: /Cálculo I, 19:30/ })).toHaveCount(0)

  // Excluir só um dia da repetição (depois de amanhã).
  const after = await page.evaluate(() => {
    const d = new Date()
    d.setDate(d.getDate() + 2)
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  })
  await page.goto(`./#/calendario?vista=mes&dia=${after}`)
  await daySection.getByRole('button', { name: /Cálculo I, 19:30/ }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Excluir este dia' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Excluir' }).click()
  await expect(page.getByText('Dia excluído.')).toBeVisible()
  await expect(daySection.getByText('Nada agendado.')).toBeVisible()

  // Tudo continua depois de recarregar; o Início mostra o compromisso de hoje, já feito.
  await page.reload()
  await expect(daySection.getByRole('button', { name: /Cálculo I/ })).toHaveCount(0)
  await page.goto('./#/')
  const hoje = page.getByRole('region', { name: 'Hoje no Calendário' })
  await expect(hoje.getByRole('button', { name: /Cálculo I, 19:30, 45 min, feito/ })).toBeVisible()

  // A sessão ficou no histórico, ligada ao assunto.
  await page.goto('./#/academia?aba=estudo')
  await expect(page.getByRole('button', { name: /Cálculo I/ })).toBeVisible()
})

test('Calendário: endereço antigo do quadro leva ao Quadro de Estudos', async ({ page }) => {
  await page.goto('./#/academia?aba=mapa&etapa=revisar')
  await expect(page).toHaveURL(/#\/quadro\?etapa=revisar/)
  await expect(page.getByRole('heading', { level: 1, name: 'Quadro de Estudos' })).toBeVisible()
})
