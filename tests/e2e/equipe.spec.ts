import { conferirPagamento, entrar, expect, fecharPedido, porNoCarrinho, sql, test, tornarEquipe } from './apoio';

const PAINEL = ['/equipe', '/equipe/GC-7KQ4-M2XD', '/equipe/temporadas', '/equipe/novidades', '/equipe/novidades/nova', '/equipe/mods'];

test.describe('acesso', () => {
  test('para visitante e jogador, o painel não existe', async ({ page }) => {
    for (const caminho of PAINEL) expect((await page.goto(caminho))?.status(), caminho).toBe(404);
    await entrar(page);
    await expect(page.getByRole('link', { name: 'Equipe' })).toHaveCount(0);
    for (const caminho of PAINEL) expect((await page.goto(caminho))?.status(), caminho).toBe(404);
  });

  test('quem sai da equipe com o painel aberto já não consegue mudar nada', async ({ page }) => {
    const conta = await entrar(page);
    await porNoCarrinho(page, { 'patch-rhs': 1 });
    const referencia = await fecharPedido(page);
    await tornarEquipe(conta.id);
    await page.goto(`/equipe/${referencia}`);
    await conferirPagamento(page);
    await tornarEquipe(conta.id, false);
    await page.getByRole('button', { name: 'Sim, o Pix entrou' }).click();
    await expect(page.getByRole('heading', { name: 'Aqui não tem nada' })).toBeVisible();
    expect(await sql('select situacao from pedido where referencia = $1', [referencia.replaceAll('-', '')])).toEqual([{ situacao: 'AGUARDANDO' }]);
    expect((await page.goto('/equipe'))?.status()).toBe(404);
  });
});

test('da referência do ticket até a entrega', async ({ page, browser, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const jogador = await browser.newContext({ extraHTTPHeaders: { 'x-real-ip': '10.201.0.1' } });
  const doJogador = await jogador.newPage();
  const conta = await entrar(doJogador);
  await porNoCarrinho(doJogador, { 'vip-3': 1, 'patch-rhs': 2 });
  const referencia = await fecharPedido(doJogador, 'Maria da Silva');

  await tornarEquipe((await entrar(page)).id);
  await page.goto('/perfil');
  await page.getByRole('link', { name: 'Equipe', exact: true }).click();
  await page.getByLabel('Referência, nick no Discord ou nick no jogo').fill(referencia.toLowerCase());
  await page.getByRole('button', { name: 'Buscar' }).click();
  await expect(page.locator('.ped li')).toHaveCount(1);
  await page.getByRole('link', { name: new RegExp(referencia) }).click();

  await expect(page.getByTestId('comando')).toHaveCount(0);
  const janela = await conferirPagamento(page);
  for (const dado of ['R$ 105,00', 'Maria da Silva', referencia]) await expect(janela.getByText(dado, { exact: true })).toBeVisible();
  await janela.getByRole('button', { name: 'Sim, o Pix entrou' }).click();
  await expect(janela).toBeHidden();

  // O bot já foi chamado e pode ter dado o VIP. Tirar antes de dar evita que os 30 dias virem 60.
  await expect(page.getByTestId('comando')).toHaveText([`/vip tirar membro:${conta.discordId}`, `/vip dar membro:${conta.discordId} dias:30`]);
  await page.getByRole('button', { name: 'Copiar comando' }).last().click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(`/vip dar membro:${conta.discordId} dias:30`);
  await expect(page.getByText('Guardião, 30 dias')).toBeVisible();

  await doJogador.reload();
  await expect(doJogador.getByRole('heading', { name: 'Pago' })).toBeVisible();
  await expect(doJogador.getByTestId('pix')).toHaveCount(0);
  await doJogador.goto('/perfil');
  await expect(doJogador.getByText('Faltam 30 dias')).toBeVisible();

  await page.getByRole('button', { name: 'Marcar como entregue' }).click();
  await page.getByRole('button', { name: 'Sim, foi entregue' }).click();
  await expect(page.locator('.eventos li')).toHaveText([/Pedido feito/, /para Pago/, /para Entregue/]);
  await expect(page.getByRole('button', { name: 'Cancelar pedido' })).toHaveCount(0);
  await jogador.close();
});

test('com duas pessoas confirmando, a segunda vê que já estava pago', async ({ page, context }) => {
  await tornarEquipe((await entrar(page)).id);
  await porNoCarrinho(page, { 'patch-rhs': 1 });
  const referencia = await fecharPedido(page);
  const outra = await context.newPage();
  for (const p of [page, outra]) {
    await p.goto(`/equipe/${referencia}`);
    await conferirPagamento(p);
  }
  await page.getByRole('button', { name: 'Sim, o Pix entrou' }).click();
  await expect(page.getByRole('button', { name: 'Marcar como entregue' })).toBeVisible();
  await outra.getByRole('button', { name: 'Sim, o Pix entrou' }).click();
  await expect(outra.getByText('Nada foi mudado: o pedido já estava como “Pago”.')).toBeVisible();
  await expect(outra.locator('.eventos li')).toHaveCount(2);
});

test('cancelar exige motivo, desfaz o VIP e o jogador vê o motivo', async ({ page }) => {
  await tornarEquipe((await entrar(page)).id);
  await porNoCarrinho(page, { 'vip-1': 1 });
  const referencia = await fecharPedido(page);
  await page.goto(`/equipe/${referencia}`);
  await conferirPagamento(page);
  await page.getByRole('button', { name: 'Sim, o Pix entrou' }).click();
  await expect(page.getByText('Mercenário, 30 dias')).toBeVisible();
  await page.getByRole('button', { name: 'Cancelar pedido' }).click();
  const janela = page.getByRole('dialog', { name: 'Cancelar o pedido?' });
  await janela.getByLabel('Motivo').fill('   ');
  await janela.getByRole('button', { name: 'Cancelar pedido' }).click();
  await expect(page.getByText('Escreva o motivo do cancelamento.')).toHaveCount(1);
  await janela.getByLabel('Motivo').fill('Pix devolvido');
  await janela.getByRole('button', { name: 'Cancelar pedido' }).click();
  await expect(page.getByText('Nenhum ativo')).toBeVisible();
  await expect(page.getByTestId('comando')).toHaveText([/^\/vip tirar membro:\d+$/]);
  await page.goto(`/pedidos/${referencia}`);
  await expect(page.getByText('Motivo: Pix devolvido')).toBeVisible();
});

test('a equipe muda quantos dias faltam para a próxima temporada', async ({ page }) => {
  const conta = await entrar(page);
  await tornarEquipe(conta.id);
  const em = (dias: number) => sql<{ d: string }>(`select to_char((now() at time zone 'America/Sao_Paulo')::date + $1::int, 'YYYY-MM-DD') d`, [dias]);
  // Datas relativas a hoje, para o teste não depender do calendário real.
  const [[egito], [leste], [praia]] = await Promise.all([em(-10), em(5), em(40)]);
  await sql(`insert into temporada_inicio (numero, inicio, atualizado_em) values (1, $1, now()), (2, $2, now()), (3, $3, now())`, [egito!.d, leste!.d, praia!.d]);

  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Egito');
  await expect(page.getByText('Faltam 5 dias para a temporada 2, Leste Europeu')).toBeVisible();

  await page.goto('/equipe/temporadas');
  const dois = page.getByLabel('Dias até a temporada 2, Leste Europeu');
  await expect(dois).toHaveValue('5');
  await dois.fill('50');
  await page.getByRole('button', { name: 'Salvar dias' }).click();
  await expect(page.getByText('A temporada 3 precisa começar depois da 2.')).toBeVisible();
  await dois.fill('1');
  await page.getByRole('button', { name: 'Salvar dias' }).click();
  await expect(page.getByText('Salvo. O site já mostra a contagem nova.')).toBeVisible();
  await page.goto('/');
  await expect(page.getByText('Falta 1 dia para a temporada 2, Leste Europeu')).toBeVisible();

  await page.goto('/equipe/temporadas');
  await dois.fill('0');
  await expect(page.getByText('Começa hoje, assim que você salvar.')).toBeVisible();
  await page.getByRole('button', { name: 'Salvar dias' }).click();
  await expect(page.getByRole('heading', { name: 'No ar: Leste Europeu' })).toBeVisible();
  await expect(page.getByText('Começou hoje. Para adiar, digite outro número e salve.')).toBeVisible();
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Leste Europeu');
  await sql('delete from temporada_inicio');
});
