import { test, expect } from '@playwright/test';

test('home e navegação mobile-first sem overflow ou erros de navegador', async ({ page }, testInfo) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Seu trabalho.');
  await expect(page.getByRole('link', { name: /Fazer uma simulação/ })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Navegação móvel' })).toBeVisible({ visible: testInfo.project.name === 'mobile' });
  for (const route of ['inicio', 'calculadoras', 'direitos', 'salvos', 'sobre', ...['salario', 'pj', 'rescisao', 'extras', 'jornada', 'escalas'].map(id => `calculadoras/${id}`)]) {
    await page.goto(`/#${route}`);
    await expect(page.locator('h1')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  }
  expect(errors).toEqual([]);
});

test('calculadoras geram resultados, exportam e invalidam resultado ao editar', async ({ page }) => {
  await page.goto('/#calculadoras/salario');
  await page.getByRole('button', { name: 'Calcular estimativa' }).click();
  await expect(page.locator('.result-total')).toHaveText(/3\.191,40/);
  expect(await page.evaluate(() => localStorage.getItem('trabalhabr-results'))).toBeNull();
  await page.getByLabel('Opções do resultado').click();
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Baixar resumo (.txt)' }).click();
  expect((await downloadPromise).suggestedFilename()).toBe('trabalha-br-simulacao.txt');
  await page.getByRole('button', { name: 'Salvar neste navegador' }).click();
  await page.getByLabel('Salário bruto mensal').fill('6000');
  await page.getByLabel('Dependentes para IR').focus();
  await expect(page.locator('#result')).toContainText('Os dados mudaram.');
  await page.getByRole('button', { name: 'Calcular estimativa' }).click();
  await expect(page.locator('.result-total')).toHaveText(/4\.973,39/);
  await page.goto('/#salvos');
  await expect(page.locator('.saved-item')).toHaveCount(1);
  await page.reload();
  await expect(page.locator('.saved-item')).toHaveCount(1);
  await page.getByRole('button', { name: 'Excluir simulação: Salário líquido' }).click();
  await expect(page.locator('.saved-item')).toHaveCount(0);
});

test('PJ, rescisão, horas e jornada funcionam e exibem erro explícito', async ({ page }) => {
  for (const [id, total] of [['pj', '5.420,00'], ['rescisao', '9.683,33'], ['extras', '262,50'], ['jornada', '8h00']]) {
    await page.goto(`/#calculadoras/${id}`);
    await page.getByRole('button', { name: 'Calcular estimativa' }).click();
    await expect(page.locator('.result-total')).toContainText(total);
  }
  await page.getByLabel('Horário de entrada').fill('22:00');
  await page.getByLabel('Horário de saída').fill('06:00');
  await page.getByRole('button', { name: 'Calcular estimativa' }).click();
  await expect(page.getByRole('alert')).toContainText('saída deve ser posterior');
  await expect(page.locator('.result-total')).toHaveCount(0);
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Calcular estimativa' }).click();
  await expect(page.locator('.result-total')).toContainText('7h00');
});

test('escala 6x1 é válida no formulário e 12x36 produz calendário correto', async ({ page }) => {
  await page.goto('/#calculadoras/escalas');
  await page.getByLabel('Modelo de escala').selectOption('6x1');
  await page.getByRole('button', { name: 'Calcular escala' }).click();
  await expect(page.locator('.result-total')).toBeVisible();
  await expect(page.locator('#result')).toContainText('não atende à regra geral CLT');
  await page.getByLabel('Modelo de escala').selectOption('12x36');
  await page.getByLabel('Mês do calendário').fill('2026-12');
  await page.getByLabel('Primeiro dia de um ciclo').fill('2026-12-01');
  await page.getByRole('button', { name: 'Calcular escala' }).click();
  await expect(page.locator('.calendar-day.work')).toHaveCount(16);
  await expect(page.locator('.calendar-day.rest')).toHaveCount(15);
  await expect(page.locator('.result-total')).toContainText('176h00');
});

test('consulta busca sem acento, filtra PJ, abre fonte e persiste favoritos', async ({ page }) => {
  await page.goto('/#direitos');
  await page.getByRole('searchbox').fill('ferias');
  await expect(page.locator('#rights-count')).not.toContainText('0 conteúdos');
  await page.getByRole('searchbox').fill('');
  await page.getByRole('button', { name: 'PJ', exact: true }).click();
  await expect(page.locator('#rights-list .article-card')).toHaveCount(3);
  await page.getByRole('button', { name: /^PJ: o contrato é o ponto de partida/ }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.getByRole('dialog').getByRole('link', { name: /Código Civil/ })).toHaveAttribute('href', /planalto.gov.br/);
  await page.getByRole('button', { name: 'Salvar este conteúdo' }).click();
  await page.getByRole('button', { name: 'Fechar conteúdo' }).click();
  await page.goto('/#salvos');
  await expect(page.locator('.article-card')).toHaveCount(1);
  await page.reload();
  await expect(page.locator('.article-card')).toHaveCount(1);
  page.on('dialog', dialog => dialog.accept());
  await page.getByRole('button', { name: 'Apagar todos os dados salvos' }).click();
  await expect(page.locator('.article-card')).toHaveCount(0);
});

test('aplicação não faz chamadas externas durante uso', async ({ page, baseURL }) => {
  const external = [];
  page.on('request', req => { if (new URL(req.url()).origin !== new URL(baseURL).origin) external.push(req.url()); });
  await page.goto('/#calculadoras/salario');
  await page.getByRole('button', { name: 'Calcular estimativa' }).click();
  await expect(page.locator('.result-total')).toBeVisible();
  expect(external).toEqual([]);
});

test('telas estreitas e tablet em paisagem não cortam conteúdo', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'Verificação adicional de breakpoints.');
  for (const width of [320, 600, 1024]) {
    await page.setViewportSize({ width, height: 900 });
    for (const route of ['inicio', 'direitos', 'calculadoras/salario', 'calculadoras/rescisao', 'calculadoras/escalas']) {
      await page.goto(`/#${route}`);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    }
  }
});
