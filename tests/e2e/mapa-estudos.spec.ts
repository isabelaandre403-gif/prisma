import { expect, test, type Page } from '@playwright/test'

/** Move um cartão pelo botão "Mover" (funciona no celular e no computador). */
async function moveCard(page: Page, postIt: string, stage: string) {
  await page.getByRole('button', { name: `Mover ${postIt}`, exact: true }).click()
  await page.getByRole('dialog').getByRole('button', { name: new RegExp(`^\\d\\s?${stage}`) }).click()
}

test('Quadro de Estudos: biblioteca, cartões, movimentação e assunto', async ({ page, isMobile }) => {
  await page.goto('./#/quadro')
  await expect(page.getByRole('heading', { level: 1, name: 'Quadro de Estudos' })).toBeVisible()
  await expect(page.getByText('O quadro está vazio.')).toBeVisible()

  // Biblioteca: instalação nova começa sem pacote; o de Marketing é opcional.
  await page.getByRole('radio', { name: 'Biblioteca', exact: true }).click()
  await expect(page.getByRole('heading', { name: /Fundamentos de Marketing/ })).toHaveCount(0)
  await page.getByRole('region', { name: 'Pacotes de assuntos prontos' }).getByRole('button', { name: 'Adicionar pacote' }).click()
  await expect(page.getByText('Pacote "Marketing e Publicidade" adicionado à biblioteca.')).toBeVisible()
  await expect(page.getByRole('heading', { name: /Fundamentos de Marketing/ })).toBeVisible()
  await expect(page.getByRole('heading', { name: /Legislação e Novas Tecnologias/ })).toBeVisible()
  await page.getByLabel('Buscar assunto ou palavra-chave').fill('swot')
  await page.getByRole('button', { name: 'Levar Análise SWOT para o quadro' }).click()
  await page.getByRole('dialog').getByRole('button', { name: /^2\s?Na fila/ }).click()
  await expect(page.getByText('"Análise SWOT" foi para Na fila.')).toBeVisible()
  await page.getByLabel('Buscar assunto ou palavra-chave').fill('')

  // Assunto próprio, com subtemas. Ao criar, o formulário mostra só o essencial.
  await page.getByRole('button', { name: 'Adicionar assunto', exact: true }).click()
  const form = page.getByRole('dialog')
  await form.getByRole('button', { name: 'Adicionar assunto' }).click()
  await expect(form.getByText('Preencha nome do assunto.')).toBeVisible()
  await form.getByLabel('Nome do assunto').fill('Storytelling para marcas')
  await expect(form.getByLabel('Título curto')).toHaveCount(0)
  await form.getByLabel('Área de conhecimento').fill('Branding e Gestão de Marcas')
  await form.getByLabel('Subtemas').fill('Jornada do herói\nConflito e virada')
  await form.getByLabel('O que desejo aprender sobre esse assunto').fill('Estrutura de histórias para campanhas.')
  await form.getByRole('button', { name: 'Adicionar assunto' }).click()
  await expect(page.getByText('Assunto adicionado.')).toBeVisible()

  // Quadro: movimentação livre, inclusive voltando etapas.
  await page.getByRole('radio', { name: 'Quadro', exact: true }).click()
  await expect(page.getByText('2 assuntos no quadro')).toBeVisible()
  await moveCard(page, 'Storytelling para marcas', 'Estudando agora')
  await expect(page.getByText('"Storytelling para marcas" foi para Estudando agora.')).toBeVisible()
  if (isMobile) await page.getByRole('tab', { name: /Na fila/ }).click() // no celular, uma etapa por vez
  await moveCard(page, 'Análise SWOT', 'Já aprendi')
  // Ir para "Já aprendi" pergunta as três condições, sem bloquear.
  await expect(page.getByRole('dialog').getByText('só conta como dominado')).toBeVisible()
  await page.getByRole('dialog').getByRole('button', { name: 'Mover para Já aprendi' }).click()
  await expect(page.getByText('"Análise SWOT" foi para Já aprendi.')).toBeVisible()

  // Página do assunto: subtemas, diário, sessão de estudo.
  await page.goto('./#/quadro?vista=biblioteca')
  await page.getByRole('link', { name: /Storytelling para marcas/ }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Storytelling para marcas' })).toBeVisible()
  // Subtemas viram assuntos próprios, listados na página.
  await expect(page.getByRole('link', { name: /Jornada do herói/ })).toBeVisible()
  await page.getByLabel('Novo subtema').fill('Arquétipos')
  await page.getByRole('button', { name: 'Adicionar subtema' }).click()
  await expect(page.getByRole('link', { name: /Arquétipos/ })).toBeVisible()
  await expect(page.getByText('3. Estudando agora')).toBeVisible()
  await page.getByRole('radio', { name: 'Aula assistida' }).click()
  await page.getByLabel('Novo registro: Aula assistida').fill('Aula 2: estrutura em três atos')
  await page.getByRole('button', { name: 'Registrar', exact: true }).click()
  await expect(page.getByText('Aula 2: estrutura em três atos')).toBeVisible()
  await page.getByRole('button', { name: 'Registrar sessão' }).click()
  await page.getByRole('dialog').getByLabel('Minutos').fill('40')
  await page.getByRole('dialog').getByRole('button', { name: 'Registrar' }).click()
  await expect(page.getByText('40 min registrados')).toBeVisible()
  await expect(page.getByText('De Quero aprender para Estudando agora')).toBeVisible()

  // A sessão aparece na Academia, ligada ao assunto.
  await page.goto('./#/academia?aba=estudo')
  await expect(page.getByRole('button', { name: /Storytelling para marcas/ })).toBeVisible()

  // Laboratório: desafio prático ligado ao assunto.
  await page.goBack()
  await page.getByRole('button', { name: 'Criar desafio prático' }).click()
  await page.getByRole('dialog').getByLabel('Desafio', { exact: true }).fill('Contar a história de uma marca local em 5 quadros')
  await page.getByRole('dialog').getByRole('button', { name: 'Criar desafio' }).click()
  await expect(page).toHaveURL(/laboratorio\/exercicio/)
  await expect(page.getByRole('link', { name: /Assunto do Quadro de Estudos:\s*Storytelling para marcas/ })).toBeVisible()

  // Portfólio: projeto ligado ao assunto; a classificação precisa ser escolhida.
  await page.getByRole('link', { name: /Assunto do Quadro de Estudos:\s*Storytelling para marcas/ }).click()
  await page.getByRole('button', { name: 'Criar projeto de portfólio' }).click()
  const projectSheet = page.getByRole('dialog')
  await expect(projectSheet.getByRole('button', { name: 'Criar projeto' })).toBeDisabled()
  await projectSheet.getByLabel('Projeto acadêmico').check()
  await projectSheet.getByRole('button', { name: 'Criar projeto' }).click()
  await expect(page).toHaveURL(/#\/portfolio\//)
  await expect(page.getByRole('link', { name: /Assunto do Quadro de Estudos:\s*Storytelling para marcas/ })).toBeVisible()

  // Tudo continua depois de recarregar.
  await page.goto('./#/quadro?etapa=estudando')
  await page.reload()
  await expect(page.getByRole('link', { name: /Storytelling para marcas/ })).toBeVisible()
  await expect(page.getByRole('radio', { name: 'Minha Parede' })).toHaveCount(0)

  // Evolução: dados reais. SWOT foi para "Já aprendi" sem confirmações, então não conta como dominado.
  await page.goto('./#/evolucao')
  const mapa = page.getByRole('region', { name: /Quadro de Estudos/ })
  await expect(mapa.getByText('Assuntos no quadro').locator('..')).toHaveText(/Assuntos no quadro\s*2\s*de/)
  await expect(mapa.getByText('Assuntos dominados').locator('..')).toHaveText(/Assuntos dominados\s*0\s*com/)
  await expect(mapa.getByText('Assuntos estudados').locator('..')).toHaveText(/Assuntos estudados\s*1\s*com/)
  await expect(mapa.getByText('Projetos realizados').locator('..')).toHaveText(/Projetos realizados\s*1\s*ligados/)
  await expect(mapa.getByText('Horas de estudo', { exact: true }).locator('..')).toHaveText(/40 min/)
})

test('Discovery: tema vai direto para o Quadro de Estudos', async ({ page }) => {
  await page.goto('./#/discovery')
  await page.getByRole('region', { name: 'Tema da semana' }).getByRole('link', { name: 'Abrir tema' }).click()
  // Espera a página do tema abrir antes de ler o título.
  await expect(page).toHaveURL(/discovery\/tema\//)
  await expect(page.getByRole('button', { name: 'Adicionar ao Quadro de Estudos' })).toBeVisible()
  const title = (await page.getByRole('heading', { level: 1 }).textContent()) ?? ''
  await page.getByRole('button', { name: 'Adicionar ao Quadro de Estudos' }).click()
  await expect(page.getByText('Tema adicionado ao Quadro de Estudos, em Quero aprender.')).toBeVisible()
  await page.getByRole('button', { name: 'Ver no Quadro de Estudos' }).click()
  await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible()
  await expect(page.getByText('1. Quero aprender')).toBeVisible()
})

test('Quadro de Estudos: arrastar e soltar no computador', async ({ page, isMobile }) => {
  test.skip(isMobile, 'No celular a movimentação é pelo botão Mover.')
  // Tela larga o bastante para as seis colunas caberem sem rolagem lateral durante o arraste.
  await page.setViewportSize({ width: 1680, height: 1050 })
  await page.goto('./#/quadro?vista=biblioteca')
  await page.getByRole('button', { name: 'Adicionar pacote' }).click()
  await expect(page.getByText(/adicionado à biblioteca/)).toBeVisible()
  await page.getByRole('button', { name: 'Levar Naming para o quadro' }).click()
  await page.getByRole('dialog').getByRole('button', { name: /^1\s?Quero aprender/ }).click()
  await page.getByRole('radio', { name: 'Quadro', exact: true }).click()
  // Arrasta o cartão (o elemento arrastável), não o link de dentro dele.
  const card = page.getByRole('region', { name: 'Quero aprender' }).locator('[draggable="true"]', { hasText: 'Naming' })
  await card.dragTo(page.getByRole('region', { name: 'Preciso revisar' }))
  await expect(page.getByRole('region', { name: 'Preciso revisar' }).getByRole('link', { name: /Naming/ })).toBeVisible()
  await expect(page.getByText('"Naming" foi para Preciso revisar.')).toBeVisible()
})
