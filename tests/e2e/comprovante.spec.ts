import { entrar, expect, fecharPedido, porNoCarrinho, sql, test, tornarEquipe } from './apoio';

test('depois da compra, o jogador salva o comprovante com os itens e o valor', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await entrar(page);
  await porNoCarrinho(page, { 'vip-3': 1, 'patch-rhs': 2 });
  const referencia = await fecharPedido(page);

  const imagem = page.getByRole('img', { name: `Comprovante do pedido ${referencia}: VIP Guardião, 2x Patch RHS. Total de R$ 105,00.` });
  await expect(imagem).toBeVisible();
  // A altura combinada com a página é a da imagem de verdade.
  await expect.poll(() => imagem.evaluate((i: HTMLImageElement) => [i.naturalWidth, i.naturalHeight])).toEqual([1080, 930]);
  await expect(page.getByRole('heading', { name: 'Mande os dois comprovantes no Discord' })).toBeVisible();

  const [arquivo] = await Promise.all([page.waitForEvent('download'), page.getByRole('link', { name: 'Baixar comprovante' }).click()]);
  expect(arquivo.suggestedFilename()).toBe(`comprovante-${referencia}.png`);

  await page.getByRole('button', { name: 'Copiar imagem' }).click();
  await expect(page.getByText('Comprovante copiado. Cole no ticket.')).toBeVisible();
  expect(await page.evaluate(async () => (await navigator.clipboard.read())[0]!.types)).toContain('image/png');
});

test('o comprovante é só de quem comprou', async ({ page, browser }) => {
  await entrar(page);
  await porNoCarrinho(page, { 'patch-rhs': 1 });
  const referencia = await fecharPedido(page);
  const endereco = `/pedidos/${referencia}/comprovante`;
  const r = await page.request.get(endereco);
  expect([r.status(), r.headers()['content-type'], r.headers()['cache-control']]).toEqual([200, 'image/png', 'private, no-store']);

  const outra = await browser.newContext({ baseURL: 'http://127.0.0.1:3104', extraHTTPHeaders: { 'x-real-ip': '10.202.0.1' } });
  expect((await outra.request.get(endereco)).status()).toBe(404);
  const pagina = await outra.newPage();
  await tornarEquipe((await entrar(pagina)).id);
  expect((await pagina.request.get(endereco)).status()).toBe(404);
  expect((await page.request.get('/pedidos/GC-7KQ4-M2XD/comprovante')).status()).toBe(404);
  await outra.close();
});

test('nick com emoji ou outro alfabeto não quebra o comprovante, e pedido cancelado não oferece um', async ({ page }) => {
  const conta = await entrar(page);
  await porNoCarrinho(page, { 'patch-rhs': 1 });
  const referencia = await fecharPedido(page, 'Maria', '🐺【GC】ツ');
  expect((await page.request.get(`/pedidos/${referencia}/comprovante`)).status()).toBe(200);
  await sql(`update pedido set situacao = 'CANCELADO', cancelado_em = now() where usuario_id = $1`, [conta.id]);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Cancelado' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Baixar comprovante' })).toHaveCount(0);
});
