import { entrar, expect, sql, test, tornarEquipe } from './apoio';

test('a equipe escreve, corrige, esconde e apaga uma novidade', async ({ page }) => {
  await tornarEquipe((await entrar(page)).id);
  const titulo = `Mapa novo ${Date.now()}`;
  await page.goto('/equipe');
  await page.getByRole('link', { name: 'Novidades', exact: true }).last().click();
  await page.getByRole('link', { name: 'Escrever novidade' }).click();
  await page.getByLabel('Título', { exact: true }).fill(titulo);
  await page.getByLabel('Data').fill('2026-12-01');
  await page.getByLabel(/^Resumo/).fill('Um mapa novo entrou.');
  await page.getByLabel(/Pule uma linha/).fill('Primeiro parágrafo.\n\n## O que muda\n- Um\n- <b>Dois</b>');
  await page.getByLabel('Texto do botão').fill('Abrir a loja');
  await page.getByLabel('Endereço do botão').fill('javascript:alert(1)');
  await expect(page.getByRole('region', { name: 'Como vai ficar' }).locator('li')).toHaveText(['Um', '<b>Dois</b>']);

  await page.getByRole('button', { name: 'Salvar' }).click();
  await expect(page.getByText('Use uma página do site, como /loja')).toBeVisible();
  // O que foi escrito continua na tela depois da recusa.
  await expect(page.getByLabel(/^Resumo/)).toHaveValue('Um mapa novo entrou.');
  await page.getByLabel('Endereço do botão').fill('/loja');
  await page.getByRole('button', { name: 'Salvar' }).click();
  await expect(page.getByText('Salvo. Já está no site.')).toBeVisible();

  await page.getByRole('link', { name: 'Ver no site' }).click();
  await expect(page.getByRole('heading', { level: 1, name: titulo })).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: 'O que muda' })).toBeVisible();
  await expect(page.locator('.texto li')).toHaveText(['Um', '<b>Dois</b>']);
  await expect(page.getByRole('link', { name: 'Abrir a loja' })).toHaveAttribute('href', '/loja');
  const publica = page.url();

  await page.goBack();
  await page.getByLabel('Mostrar no site').uncheck();
  await page.getByRole('button', { name: 'Salvar' }).click();
  await expect(page.getByText('Salvo. Está guardada, fora do site.')).toBeVisible();
  // A caixa continua como foi salva, e salvar de novo não publica sem querer.
  await expect(page.getByLabel('Mostrar no site')).not.toBeChecked();
  await page.getByRole('button', { name: 'Salvar' }).click();
  await page.waitForLoadState('networkidle');
  expect(await sql('select publicada from novidade where titulo = $1', [titulo])).toEqual([{ publicada: false }]);

  // Sem internet, o texto não se perde.
  await page.getByLabel(/^Resumo/).fill('Escrito sem internet.');
  await page.context().setOffline(true);
  await page.getByRole('button', { name: 'Salvar' }).click();
  await expect(page.getByText('Não deu para salvar agora.')).toBeVisible();
  await expect(page.getByLabel(/^Resumo/)).toHaveValue('Escrito sem internet.');
  await page.context().setOffline(false);
  expect((await page.request.get(publica)).status()).toBe(404);
  expect(await (await page.request.get('/novidades')).text()).not.toContain(titulo);

  await page.getByRole('button', { name: 'Apagar novidade' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Apagar' }).click();
  await page.waitForURL('**/equipe/novidades');
  await expect(page.getByText(titulo)).toHaveCount(0);
  expect(await sql('select 1 from novidade where titulo = $1', [titulo])).toEqual([]);
});

test('a equipe inclui, muda e tira mods', async ({ page }) => {
  await tornarEquipe((await entrar(page)).id);
  const n = Date.now();
  await page.goto('/equipe/mods');
  await page.getByLabel(/^Nomes dos mods/).fill(`Teste A ${n}\nTeste B ${n}`);
  await page.locator('.lado > form select').selectOption('Em teste');
  await page.getByRole('button', { name: 'Adicionar mods' }).click();
  await expect(page.getByText('Salvo: 2 novos.')).toBeVisible();
  await expect(page.locator('.lado > form select')).toHaveValue('EM_TESTE');
  const emTeste = page.getByRole('region', { name: 'Em teste' });
  await expect(emTeste.getByText(`Teste A ${n}`)).toBeVisible();

  await emTeste.getByText(`Teste A ${n}`).click();
  await emTeste.locator('details[open] input[name=nome]').fill(`Teste C ${n}`);
  await emTeste.locator('details[open] select').selectOption('Atualizados');
  await emTeste.locator('details[open]').getByRole('button', { name: 'Salvar' }).click();
  await expect(page.getByRole('region', { name: 'Atualizados' }).getByText(`Teste C ${n}`)).toBeVisible();

  await page.goto('/mods');
  await page.getByRole('searchbox').or(page.locator('main input')).first().fill(`Teste C ${n}`);
  await expect(page.getByText(`Teste C ${n}`)).toBeVisible();

  await page.goto('/equipe/mods');
  for (const nome of [`Teste B ${n}`, `Teste C ${n}`]) {
    const linha = page.locator('.ped li', { hasText: nome });
    await linha.locator('summary').click();
    await linha.getByRole('button', { name: 'Tirar da lista' }).click();
    await expect(page.getByText(nome)).toHaveCount(0);
  }
});

test('quem sai da equipe não consegue mais gravar novidades nem mods', async ({ page }) => {
  const conta = await entrar(page);
  await tornarEquipe(conta.id);
  await page.goto('/equipe/mods');
  await page.getByLabel(/^Nomes dos mods/).fill('Intruso');
  await tornarEquipe(conta.id, false);
  await page.getByRole('button', { name: 'Adicionar mods' }).click();
  await expect(page.getByRole('heading', { name: 'Aqui não tem nada' })).toBeVisible();
  expect(await sql(`select 1 from mod where nome = 'Intruso'`)).toEqual([]);
});
