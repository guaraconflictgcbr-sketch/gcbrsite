import jsQR from 'jsqr';
import { entrar, expect, fecharPedido, ID_DO_JOGO, novaPessoa, porNoCarrinho, simularDiscord, sql, test, vipPagoHa } from './apoio';

test('o carrinho fica guardado, um VIP substitui o outro e a compra segue depois de entrar', async ({ page, isMobile }) => {
  await page.goto('/loja');
  const estreita = page.viewportSize()!.width < 860;
  const vip = async (nivel: number, nome: string) => {
    if (!estreita) return page.getByRole('button', { name: `Adicionar VIP ${nome}` }).click();
    await page.getByRole('button', { name: `Nível ${nivel}, ${nome}` }).click();
    await page.getByRole('button', { name: 'Adicionar ao carrinho' }).click();
  };
  expect(isMobile).toBe(false);
  await vip(1, 'Mercenário');
  await expect(page.getByText('VIP Mercenário no carrinho')).toBeVisible();
  await vip(3, 'Guardião');
  await expect(page.getByText('VIP Guardião no lugar do VIP Mercenário')).toBeVisible();
  await page.getByRole('button', { name: 'Adicionar Patch RHS' }).click();
  await page.getByRole('button', { name: 'Adicionar Patch RHS' }).click();

  await page.goto('/mods');
  await page.getByRole('button', { name: /Carrinho/ }).click();
  const gaveta = page.getByRole('dialog', { name: 'Carrinho' });
  await expect(gaveta.locator('li')).toHaveText([/VIP Guardião/, /Patch RHS/]);
  await expect(gaveta.locator('.tot')).toHaveText(/R\$ 105,00/);

  const pessoa = novaPessoa('compra');
  await simularDiscord(page, pessoa);
  await gaveta.getByRole('link', { name: 'Entrar e fechar pedido' }).click();
  await page.getByRole('button', { name: 'Entrar com Discord' }).click();
  await page.getByRole('link', { name: 'Autorizar' }).click();
  await expect(page).toHaveURL(/\/fechar$/);
  await expect(page.getByText(`Entrega para ${pessoa.nick} no Discord.`)).toBeVisible();

  await page.getByLabel('Nick no jogo').fill('[GC] Falcão');
  await page.getByRole('button', { name: /^Fechar pedido de/ }).click();
  await expect(page.getByText('Escreva o seu nome real')).toBeVisible();
  await expect(page.getByLabel('Nome real')).toBeFocused();
  await page.getByLabel('Nome real').fill('Maria da Silva');
  // O passo a passo já vem aberto para quem ainda não tem ID salvo, e cada engano tem a sua explicação.
  await expect(page.getByText('Escolha o botão com o seu nome')).toBeVisible();
  await expect(page.getByText('Coloque o seu ID do Arma Reforger.')).toBeVisible();
  await page.getByLabel('ID do Arma Reforger').fill('76561198000000000');
  await page.getByRole('button', { name: /^Fechar pedido de/ }).click();
  await expect(page.getByText('Esse é o ID da Steam.')).toBeVisible();
  await expect(page.getByLabel('ID do Arma Reforger')).toBeFocused();
  await expect(page.getByLabel('Nome real')).toHaveValue('Maria da Silva');
  await page.getByLabel('ID do Arma Reforger').fill(ID_DO_JOGO.toUpperCase());
  await page.getByRole('button', { name: 'Fechar pedido de R$ 105,00' }).dblclick();
  await page.waitForURL(/\/pedidos\/GC-/);
  expect(await sql(`select total_centavos, id_jogo from pedido where discord_id = $1`, [pessoa.discordId])).toEqual([{ total_centavos: 10500, id_jogo: ID_DO_JOGO }]);
  await expect(page.getByRole('button', { name: 'Carrinho', exact: true })).toBeVisible();
});

test('o QR code leva o mesmo código, e a mensagem do ticket não tem o nome real', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const conta = await entrar(page);
  await porNoCarrinho(page, { 'patch-grs': 3 });
  const referencia = await fecharPedido(page, 'Nome Secreto da Silva');
  const codigo = await page.getByTestId('pix').innerText();
  expect(codigo).toContain('540545.00');
  expect(codigo).toContain(referencia.replaceAll('-', ''));

  const imagem = await page.locator('.qr svg').evaluate(async (svg) => {
    const img = new Image();
    img.src = `data:image/svg+xml,${encodeURIComponent(new XMLSerializer().serializeToString(svg))}`;
    await img.decode();
    const tela = Object.assign(document.createElement('canvas'), { width: 600, height: 600 });
    const ctx = tela.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, 0, 0, 600, 600);
    return [...ctx.getImageData(0, 0, 600, 600).data];
  });
  expect(jsQR(new Uint8ClampedArray(imagem), 600, 600)?.data).toBe(codigo);

  await page.getByRole('button', { name: 'Copiar código Pix' }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(codigo);
  await page.getByRole('button', { name: 'Copiar mensagem' }).click();
  const mensagem = await page.evaluate(() => navigator.clipboard.readText());
  for (const parte of [referencia, '3x Patch GRS', 'R$ 45,00', conta.nick, '[GC] Falcão', ID_DO_JOGO]) expect(mensagem).toContain(parte);
  expect(mensagem).not.toContain('Secreto');

  await page.goto('/perfil');
  await page.getByRole('link', { name: /3x Patch GRS/ }).click();
  await expect(page.getByTestId('pix')).toHaveText(codigo);
});

test('o pedido de outra pessoa não existe para quem não é dono', async ({ page, browser }) => {
  await entrar(page);
  await porNoCarrinho(page, { 'patch-rhs': 1 });
  const referencia = await fecharPedido(page);
  const outro = await browser.newContext({ extraHTTPHeaders: { 'x-real-ip': '10.200.0.1' } });
  const outraPagina = await outro.newPage();
  await entrar(outraPagina);
  const r = await outraPagina.goto(`/pedidos/${referencia}`);
  expect(r?.status()).toBe(404);
  await expect(outraPagina.getByText('Patch RHS')).toHaveCount(0);
  await outro.close();
});

test('item que saiu da loja é apontado e só fecha depois de removido', async ({ page }) => {
  await entrar(page);
  await porNoCarrinho(page, { 'patch-antigo': 1, 'patch-rhs': 1 });
  await page.goto('/fechar');
  await page.getByLabel('Nome real').fill('Maria');
  await page.getByLabel('Nick no jogo').fill('Maria');
  await page.getByLabel('ID do Arma Reforger').fill(ID_DO_JOGO);
  await page.getByRole('button', { name: /^Fechar pedido de/ }).click();
  await expect(page.getByText('Um item do carrinho saiu da loja.')).toBeVisible();
  await page.locator('main').getByRole('button', { name: 'Remover Item que saiu da loja' }).click();
  await page.getByRole('button', { name: /^Fechar pedido de/ }).click();
  await page.waitForURL(/\/pedidos\/GC-/);
});

test('com 5 pedidos em aberto, recusa o sexto e mostra os abertos', async ({ page }) => {
  const conta = await entrar(page);
  await sql(
    `insert into pedido (referencia, usuario_id, chave, total_centavos, nome_real, nick_jogo, discord_id, discord_nick)
     select 'GC' || translate(substr(md5(random()::text || n), 1, 8), '01', 'XY'), $1, gen_random_uuid(), 100, 'x', 'x', $2, 'x' from generate_series(1, 5) n`.replace('substr(md5', 'substr(upper(md5').replace('|| n)', '|| n))'),
    [conta.id, conta.discordId],
  );
  await porNoCarrinho(page, { 'patch-rhs': 1 });
  await page.goto('/fechar');
  await page.getByLabel('Nome real').fill('Maria');
  await page.getByLabel('Nick no jogo').fill('Maria');
  await page.getByLabel('ID do Arma Reforger').fill(ID_DO_JOGO);
  await page.getByRole('button', { name: /^Fechar pedido de/ }).click();
  await expect(page.getByText('Você já tem 5 pedidos esperando pagamento.')).toBeVisible();
  await page.getByRole('link', { name: 'Ver os pedidos em aberto' }).click();
  await expect(page.locator('#pedidos li')).toHaveCount(5);
});

test('VIP no perfil: sem VIP, ativo, perto de vencer e vencido', async ({ page }) => {
  const conta = await entrar(page);
  const vip = page.getByRole('region', { name: 'Seu VIP' });
  await expect(vip.getByRole('heading', { name: 'Sem VIP' })).toBeVisible();

  const referencia = await vipPagoHa(conta, 3, 8);
  await page.reload();
  await expect(vip.getByRole('heading', { name: 'Guardião' })).toBeVisible();
  await expect(vip.getByText('Faltam 22 dias')).toBeVisible();
  await expect(vip.getByText('Renove antes de vencer')).toHaveCount(0);

  await sql(`update pedido set pago_em = now() - interval '27 days' where referencia = $1`, [referencia]);
  await page.reload();
  await expect(vip.getByText('Só faltam 3 dias')).toBeVisible();
  await expect(vip.getByText('Renove antes de vencer')).toBeVisible();

  await sql(`update pedido set pago_em = now() - interval '30 days' where referencia = $1`, [referencia]);
  await page.reload();
  await expect(vip.getByRole('heading', { name: 'VIP vencido' })).toBeVisible();
  await vip.getByRole('button', { name: /Renovar por 30 dias/ }).click();
  await expect(page.getByText('VIP Guardião no carrinho')).toBeVisible();
});

test('trocar de nível avisa quantos dias se perdem e pede confirmação', async ({ page }) => {
  await vipPagoHa(await entrar(page), 3, 8);
  await porNoCarrinho(page, { 'vip-5': 1 });
  await page.goto('/fechar');
  await expect(page.getByText('Você tem o Guardião por mais 22 dias.')).toBeVisible();
  await page.getByLabel('Nome real').fill('Maria');
  await page.getByLabel('Nick no jogo').fill('Maria');
  await page.getByLabel('ID do Arma Reforger').fill(ID_DO_JOGO);
  await page.getByRole('button', { name: /^Fechar pedido de/ }).click();
  await expect(page.getByText('Marque a caixa acima para confirmar a troca de nível.')).toBeVisible();
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: /^Fechar pedido de/ }).click();
  await page.waitForURL(/\/pedidos\/GC-/);
});
