import { randomInt, randomUUID } from 'node:crypto';
import { expect, test as base, type Page } from '@playwright/test';
import pg from 'pg';
import { novaReferencia } from '@/lib/referencia';

export { expect };

/** Tem o formato certo e não é de ninguém. */
export const ID_DO_JOGO = '0f3c9a7e-5b21-4d68-9e04-7ac1d2b38f56';
export const SENHA = 'lobo no cerrado';

const numero = () => randomInt(1, 255);

/** O Caddy informa o endereço de quem acessa. Aqui cada teste tem o seu, para não dividir o limite de tentativas. */
export const test = base.extend({
  extraHTTPHeaders: async ({}, usar) => usar({ 'x-real-ip': `10.${numero()}.${numero()}.${numero()}` }),
});

export async function sql<T extends object = Record<string, unknown>>(texto: string, valores: unknown[] = []): Promise<T[]> {
  const cliente = new pg.Client({ connectionString: 'postgres://postgres:postgres@127.0.0.1:5598/postgres' });
  await cliente.connect();
  try {
    return (await cliente.query(texto, valores)).rows as T[];
  } finally {
    await cliente.end();
  }
}

export type Pessoa = { discordId: string; nick: string };
export const novaPessoa = (nick = 'jogador'): Pessoa => ({ discordId: `9${Array.from({ length: 17 }, () => randomInt(10)).join('')}`, nick: `${nick}${randomInt(1e6)}` });

/** No lugar da tela do Discord, uma página com os botões de autorizar e cancelar. */
export async function simularDiscord(page: Page, pessoa: Pessoa) {
  await page.context().route('https://cdn.discordapp.com/**', (rota) => rota.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg"/>' }));
  await page.context().route('https://discord.com/**', (rota) => {
    const pedido = new URL(rota.request().url());
    const volta = (parametros: Record<string, string>) =>
      `${pedido.searchParams.get('redirect_uri')}?${new URLSearchParams({ ...parametros, state: pedido.searchParams.get('state')! })}`.replaceAll('&', '&amp;');
    const code = `${pessoa.discordId}~${encodeURIComponent(pessoa.nick)}`;
    return rota.fulfill({
      contentType: 'text/html; charset=utf-8',
      body: `<h1>Discord</h1><p>${pedido.searchParams.get('scope')}</p><a href="${volta({ code })}">Autorizar</a> <a href="${volta({ error: 'access_denied' })}">Cancelar</a>`,
    });
  });
}

/** Entra pela tela de entrada e devolve o identificador da conta no banco. */
export async function entrar(page: Page, pessoa: Pessoa = novaPessoa(), voltar = '/perfil') {
  await simularDiscord(page, pessoa);
  await page.goto(`/entrar?voltar=${encodeURIComponent(voltar)}`);
  await page.getByRole('button', { name: 'Entrar com Discord' }).click();
  await page.getByRole('link', { name: 'Autorizar' }).click();
  await expect(page.getByRole('link', { name: `Perfil de ${pessoa.nick}` })).toBeVisible();
  const [conta] = await sql<{ usuario_id: string }>('select usuario_id from conta where identificador = $1', [pessoa.discordId]);
  return { ...pessoa, id: conta!.usuario_id };
}

export const novoEmail = () => `pessoa${randomInt(1e9)}@exemplo.com`;

/** Espera a mensagem número `quantas` para o endereço e devolve a última, com o link dela. */
export async function chegouEmail(para: string, quantas = 1) {
  let recebidas: { de: string; assunto: string; texto: string }[] = [];
  await expect.poll(async () => (recebidas = await (await fetch(`http://127.0.0.1:5596/?para=${encodeURIComponent(para)}`)).json()).length).toBe(quantas);
  const ultima = recebidas.at(-1)!;
  return { ...ultima, link: ultima.texto.match(/http:\/\/\S+/)![0] };
}

/** Com `confirmar`, termina dentro da conta, no perfil. */
export async function criarContaDeEmail(page: Page, email: string, { confirmar = true } = {}) {
  await page.goto('/entrar/criar');
  await page.getByLabel('Apelido').fill('Lobo');
  await page.getByLabel('E-mail').fill(email);
  await page.getByLabel(/^Senha/).fill(SENHA);
  await page.getByRole('button', { name: 'Criar conta' }).click();
  await expect(page.getByRole('heading', { name: 'Veja o seu e-mail' })).toBeVisible();
  const { link } = await chegouEmail(email);
  if (!confirmar) return;
  await page.goto(link);
  await page.getByLabel(/^Senha/).fill(SENHA);
  await page.getByRole('button', { name: 'Confirmar e entrar' }).click();
  await expect(page.getByRole('link', { name: 'Perfil de Lobo' })).toBeVisible();
}

/** Na tela de entrada, já aberta. */
export async function entrarComSenha(page: Page, email: string, senha = SENHA) {
  await page.getByLabel('E-mail').fill(email);
  await page.getByLabel(/^Senha/).fill(senha);
  await page.getByRole('button', { name: 'Entrar com e-mail' }).click();
}

export const tornarEquipe = (id: string, valor = true) => sql('update usuario set equipe = $1 where id = $2', [valor, id]);

/** Grava um VIP já pago há `dias` dias. */
export async function vipPagoHa(conta: { id: string } & Pessoa, nivel: number, dias: number): Promise<string> {
  const referencia = novaReferencia();
  const [pedido] = await sql<{ id: string }>(
    `insert into pedido (referencia, usuario_id, chave, situacao, total_centavos, nome_real, nick_jogo, discord_id, discord_nick, pago_em)
     values ($1, $2, $3, 'ENTREGUE', 7500, 'Pessoa Teste', 'Teste', $4, $5, now() - make_interval(days => $6)) returning id`,
    [referencia, conta.id, randomUUID(), conta.discordId, conta.nick, dias],
  );
  await sql(`insert into pedido_item (pedido_id, ordem, produto_id, nome, preco_centavos, quantidade, vip_nivel) values ($1, 0, $2, 'VIP', 7500, 1, $3)`, [pedido!.id, `vip-${nivel}`, nivel]);
  return referencia;
}

/** Fecha um pedido pela tela, com o que já estiver no carrinho, e devolve a referência mostrada. */
export async function fecharPedido(page: Page, nomeReal = 'Maria da Silva', nickJogo = '[GC] Falcão', { ir = true } = {}) {
  if (ir) await page.goto('/fechar');
  await page.getByLabel('Nome real').fill(nomeReal);
  await page.getByLabel('Nick no jogo').fill(nickJogo);
  await page.getByLabel('ID do Arma Reforger').fill(ID_DO_JOGO);
  await page.getByRole('button', { name: /^Fechar pedido de/ }).click();
  await page.waitForURL(/\/pedidos\/GC-/);
  return page.getByRole('heading', { level: 1 }).innerText();
}

export const porNoCarrinho = async (page: Page, itens: Record<string, number>) => {
  if (page.url() === 'about:blank') await page.goto('/');
  await page.evaluate((c) => localStorage.setItem('guara-carrinho', JSON.stringify(c)), itens);
};

/** Abre a conferência do pagamento. Insiste no clique, porque o primeiro pode cair antes de a página responder. */
export async function conferirPagamento(page: Page) {
  const janela = page.getByRole('dialog', { name: 'O Pix está no extrato?' });
  await expect(async () => {
    if (!(await janela.isVisible())) await page.getByRole('button', { name: 'Confirmar pagamento' }).click({ timeout: 1000 });
    await expect(janela).toBeVisible({ timeout: 500 });
  }).toPass({ timeout: 10_000 });
  return janela;
}
