import { chegouEmail, criarContaDeEmail, entrar, entrarComSenha, expect, fecharPedido, ID_DO_JOGO, novaPessoa, novoEmail, porNoCarrinho, SENHA, simularDiscord, sql, test, tornarEquipe } from './apoio';

test('cria a conta, confirma pelo e-mail, entra e compra sem Discord', async ({ page }) => {
  await porNoCarrinho(page, { 'vip-3': 1 });
  await page.goto('/fechar');
  await page.getByRole('link', { name: 'Criar conta' }).click();
  await expect(page.getByRole('heading', { name: 'Criar conta' })).toBeVisible();
  await page.getByLabel('Apelido').fill('Lobo');
  const email = novoEmail();
  await page.getByLabel('E-mail').fill(email);
  await page.getByLabel(/^Senha/).fill('senha12345');
  await page.getByRole('button', { name: 'Criar conta' }).click();
  await expect(page.getByText('Essa senha é fácil de adivinhar.')).toBeVisible();
  await expect(page.getByLabel(/^Senha/)).toBeFocused();
  await page.getByLabel(/^Senha/).fill(SENHA);
  await page.getByRole('button', { name: 'Criar conta' }).click();
  await expect(page.getByRole('heading', { name: 'Veja o seu e-mail' })).toBeFocused();

  const mensagem = await chegouEmail(email);
  expect(mensagem).toMatchObject({ assunto: 'Confirme o seu e-mail', de: '"Guará Conflict" <nao-responda@exemplo.com.br>' });
  await page.goto(mensagem.link);
  await page.getByLabel(/^Senha/).fill('não é esta senha');
  await page.getByRole('button', { name: 'Confirmar e entrar' }).click();
  await expect(page.getByText('Esta não é a senha do cadastro.')).toBeVisible();
  await page.getByLabel(/^Senha/).fill(SENHA);
  await page.getByRole('button', { name: 'Confirmar e entrar' }).click();
  await expect(page).toHaveURL(/\/fechar$/);

  await page.getByLabel('Nome real').fill('Maria da Silva');
  await page.getByLabel('Nick no jogo').fill('Lobo');
  await page.getByLabel('ID do Arma Reforger').fill(ID_DO_JOGO);
  await page.getByRole('button', { name: /^Fechar pedido de/ }).click();
  await expect(page.getByText('Escreva o seu nick no Discord, com 2 a 32 letras.')).toBeVisible();
  await expect(page.getByLabel('Nick no Discord')).toBeFocused();
  await page.getByLabel('Nick no Discord').fill('@lobo.gc');
  await page.getByRole('button', { name: /^Fechar pedido de/ }).click();
  await page.waitForURL(/\/pedidos\/GC-/);
  await expect(page.getByRole('button', { name: 'Copiar mensagem' })).toBeVisible();
  expect(await sql('select p.discord_id, p.discord_nick, p.id_jogo from pedido p join usuario u on u.id = p.usuario_id where u.email = $1', [email])).toEqual([{ discord_id: null, discord_nick: 'lobo.gc', id_jogo: ID_DO_JOGO }]);
});

test('quem não confirmou recebe outro link, e senha errada não diz o que está errado', async ({ page }) => {
  const email = novoEmail();
  await criarContaDeEmail(page, email, { confirmar: false });
  await page.goto('/entrar');
  await entrarComSenha(page, email, 'senha bem errada');
  // A mensagem é a mesma nos dois casos, para não contar a outra pessoa se o e-mail tem conta.
  await expect(page.getByText('E-mail ou senha errados. Se a conta é nova, confirme antes')).toBeVisible();
  await entrarComSenha(page, email);
  await expect(page.getByText('E-mail ou senha errados. Se a conta é nova, confirme antes')).toBeVisible();
  await chegouEmail(email, 2);
  await page.goto('/perfil');
  await expect(page).toHaveURL(/\/entrar/);
});

test('troca a senha pelo e-mail e perde as entradas antigas', async ({ page, browser }) => {
  const email = novoEmail();
  await criarContaDeEmail(page, email);
  const outro = await browser.newContext({ baseURL: 'http://127.0.0.1:3104', extraHTTPHeaders: { 'x-real-ip': '10.203.0.1' } });
  const celular = await outro.newPage();
  await celular.goto('/entrar');
  await entrarComSenha(celular, email);
  await expect(celular).toHaveURL(/\/perfil$/);

  await page.getByRole('button', { name: 'Sair da conta' }).click();
  await expect(page.getByRole('banner').getByRole('link', { name: 'Entrar' })).toBeVisible();
  await page.goto('/entrar');
  await page.getByRole('link', { name: 'Esqueci a senha' }).click();
  await expect(page.getByRole('heading', { name: 'Trocar a senha' })).toBeVisible();
  await page.getByLabel('E-mail').fill(email);
  await page.getByRole('button', { name: 'Mandar o link' }).click();
  await expect(page.getByText('vai chegar um link')).toBeVisible();
  const { link } = await chegouEmail(email, 2);
  await page.goto(link);
  await page.getByLabel(/^Senha nova/).fill('mandacaru florido');
  await page.getByRole('button', { name: 'Salvar a senha nova' }).click();
  await expect(page.getByRole('heading', { name: 'Senha trocada' })).toBeVisible();
  await celular.goto('/perfil');
  await expect(celular).toHaveURL(/\/entrar/);
  await outro.close();

  await page.goto(link);
  await page.getByLabel(/^Senha nova/).fill('mandacaru de novo');
  await page.getByRole('button', { name: 'Salvar a senha nova' }).click();
  await expect(page.getByText('Este link já foi usado ou venceu.')).toBeVisible();
  await page.goto('/entrar');
  await entrarComSenha(page, email, 'mandacaru florido');
  await expect(page).toHaveURL(/\/perfil$/);
});

test('conecta o Discord depois, e as duas entradas abrem a mesma conta', async ({ page }) => {
  const email = novoEmail();
  await criarContaDeEmail(page, email);
  await expect(page.getByText(email)).toBeVisible();
  await expect(page.getByRole('link', { name: 'Trocar a senha' })).toBeVisible();
  const pessoa = novaPessoa('ligado');
  await simularDiscord(page, pessoa);
  await page.getByRole('button', { name: 'Conectar o Discord' }).click();
  await page.getByRole('link', { name: 'Cancelar' }).click();
  await expect(page.getByText('Você cancelou no Discord. A sua conta continua como estava.')).toBeVisible();
  await page.getByRole('button', { name: 'Conectar o Discord' }).click();
  await page.getByRole('link', { name: 'Autorizar' }).click();
  await expect(page.getByText(`${email}, com o Discord conectado`)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Conectar o Discord' })).toHaveCount(0);

  await page.getByRole('button', { name: 'Sair da conta' }).click();
  await expect(page.getByRole('banner').getByRole('link', { name: 'Entrar' })).toBeVisible();
  await page.goto('/entrar');
  await page.getByRole('button', { name: 'Entrar com Discord' }).click();
  await page.getByRole('link', { name: 'Autorizar' }).click();
  await expect(page.getByText(`${email}, com o Discord conectado`)).toBeVisible();
  expect((await chegouEmail(email, 2)).assunto).toBe('Um Discord foi conectado à sua conta');

  await page.getByText('Desconectar o Discord').click();
  await page.getByRole('button', { name: 'Desconectar' }).click();
  await expect(page.getByRole('button', { name: 'Conectar o Discord' })).toBeVisible();
  expect(await sql('select 1 from conta where identificador = $1', [pessoa.discordId])).toEqual([]);
});

test('conectar o Discord no meio da compra volta para a compra, mesmo quando a pessoa cancela', async ({ page }) => {
  await criarContaDeEmail(page, novoEmail());
  await porNoCarrinho(page, { 'patch-rhs': 1 });
  const pessoa = novaPessoa('compra');
  await simularDiscord(page, pessoa);
  await page.goto('/fechar');
  await page.getByRole('button', { name: 'Conectar o Discord' }).click();
  await page.getByRole('link', { name: 'Cancelar' }).click();
  await expect(page).toHaveURL(/\/fechar\?error=access_denied/);
  await expect(page.getByText('Você cancelou no Discord.')).toBeVisible();
  await page.getByRole('button', { name: 'Conectar o Discord' }).click();
  await page.getByRole('link', { name: 'Autorizar' }).click();
  await expect(page.getByText(`Entrega para ${pessoa.nick} no Discord.`)).toBeVisible();
  await expect(page.getByLabel('Nick no Discord')).toHaveCount(0);
});

test('se a sessão acabou, conectar o Discord pede para entrar de novo', async ({ page, context }) => {
  await criarContaDeEmail(page, novoEmail());
  await expect(page.getByRole('button', { name: 'Conectar o Discord' })).toBeEnabled();
  await context.clearCookies();
  await page.getByRole('button', { name: 'Conectar o Discord' }).click();
  await expect(page.getByRole('link', { name: 'Entre de novo' })).toHaveAttribute('href', '/entrar?voltar=%2Fperfil');
});

test('sem internet, o pedido corrigido depois é o que vale', async ({ page }) => {
  await entrar(page);
  await porNoCarrinho(page, { 'patch-rhs': 1 });
  await page.goto('/fechar');
  await page.getByLabel('Nome real').fill('Maria');
  await page.getByLabel('Nick no jogo').fill('Lobo');
  await page.getByLabel('ID do Arma Reforger').fill(ID_DO_JOGO.replace('0f', '1f'));
  // O pedido chega ao site, mas a resposta se perde no caminho.
  await page.route('**/fechar', async (rota) => {
    if (rota.request().method() !== 'POST') return rota.continue();
    await rota.fetch();
    await rota.abort();
  });
  await page.getByRole('button', { name: /^Fechar pedido de/ }).click();
  await expect(page.locator('main').getByRole('alert')).toBeVisible();
  await page.unroute('**/fechar');
  await page.getByLabel('ID do Arma Reforger').fill(ID_DO_JOGO);
  await page.getByRole('button', { name: /^Fechar pedido de/ }).click();
  await page.waitForURL(/\/pedidos\/GC-/);
  const referencia = (await page.getByRole('heading', { level: 1 }).innerText()).replaceAll('-', '');
  expect(await sql('select id_jogo from pedido where referencia = $1', [referencia])).toEqual([{ id_jogo: ID_DO_JOGO }]);
});

test('um Discord que já tem conta não é tomado por outra', async ({ page, browser }) => {
  const pessoa = novaPessoa('dono');
  const outro = await browser.newContext({ baseURL: 'http://127.0.0.1:3104', extraHTTPHeaders: { 'x-real-ip': '10.204.0.1' } });
  await entrar(await outro.newPage(), pessoa);
  await outro.close();
  const email = novoEmail();
  await criarContaDeEmail(page, email);
  await simularDiscord(page, pessoa);
  await page.getByRole('button', { name: 'Conectar o Discord' }).click();
  await page.getByRole('link', { name: 'Autorizar' }).click();
  await expect(page.getByText('Esse Discord já tem uma conta própria no site.')).toBeVisible();
});

test('a equipe vê que o Discord foi só escrito e não confia no nick', async ({ page }) => {
  const email = novoEmail();
  await criarContaDeEmail(page, email);
  await expect(page).toHaveURL(/\/perfil$/);
  await porNoCarrinho(page, { 'vip-1': 1 });
  await page.goto('/fechar');
  await page.getByLabel('Nick no Discord').fill('lobo.gc');
  const referencia = await fecharPedido(page, undefined, undefined, { ir: false });
  const [conta] = await sql<{ id: string }>('select id from usuario where email = $1', [email]);
  await sql(`update pedido set situacao = 'PAGO', pago_em = now() where usuario_id = $1`, [conta!.id]);
  await tornarEquipe(conta!.id);
  await page.goto(`/equipe/${referencia}`);
  await expect(page.getByText('Conta não conectada')).toBeVisible();
  await expect(page.getByText('Esta conta não está ligada ao Discord.')).toBeVisible();
  await expect(page.getByTestId('comando').last()).toHaveText('/vip dar dias:30');

  // O ID corrigido no perfil depois do pedido aparece para a equipe.
  await sql('update usuario set id_jogo = $1 where id = $2', [ID_DO_JOGO.replace('0f', '1f'), conta!.id]);
  await page.reload();
  await expect(page.getByText('Confirme no ticket qual é o certo antes de entregar.')).toBeVisible();
  await expect(page.getByText(ID_DO_JOGO.replace('0f', '1f'), { exact: true })).toBeVisible();
});

test('sem o código da página, os formulários de conta não mandam nada', async ({ browser }) => {
  // Enviado pelo navegador, sem o nosso código, o formulário levaria a senha no endereço da página.
  const contexto = await browser.newContext({ baseURL: 'http://127.0.0.1:3104', javaScriptEnabled: false, extraHTTPHeaders: { 'x-real-ip': '10.205.0.1' } });
  const page = await contexto.newPage();
  for (const caminho of ['/entrar', '/entrar/criar', '/entrar/senha', '/entrar/nova-senha?token=abc', '/entrar/confirmar?token=abc']) {
    await page.goto(caminho);
    const formulario = page.locator('main form');
    await expect(formulario, caminho).toHaveAttribute('method', 'post');
    await expect(formulario.locator('button').last(), caminho).toBeDisabled();
    await formulario.locator('input').first().press('Enter');
    expect(new URL(page.url()).pathname + new URL(page.url()).search).toBe(caminho);
  }
  await contexto.close();
});

test('endereço do e-mail sem código explica o que fazer', async ({ page }) => {
  for (const caminho of ['/entrar/nova-senha', '/entrar/confirmar']) {
    const r = await page.goto(caminho);
    await expect(page.getByText('O endereço está incompleto.')).toBeVisible();
    expect(await page.locator('meta[name=referrer]').getAttribute('content')).toBe('no-referrer');
    expect(r?.headers()['cache-control']).toContain('no-store');
  }
});
