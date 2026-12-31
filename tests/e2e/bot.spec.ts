import type { APIRequestContext, Page } from '@playwright/test';
import { conferirPagamento, criarContaDeEmail, entrar, expect, fecharPedido, novaPessoa, novoEmail, porNoCarrinho, simularDiscord, sql, test, tornarEquipe, type Pessoa } from './apoio';

// Aqui o teste faz o papel do bot. Este arquivo roda sozinho, depois dos outros, porque o bot ativo muda as telas de todos.
test.describe.configure({ mode: 'serial' });

const SEGREDO = { authorization: 'Bearer segredo-do-bot-so-dos-testes-1234567' };
type Tarefa = { id: string; tipo: string; [campo: string]: unknown };

async function buscar(request: APIRequestContext): Promise<Tarefa[]> {
  const r = await request.get('/api/bot/tarefas', { headers: SEGREDO });
  expect(r.status()).toBe(200);
  return (await r.json()).tarefas;
}
const responder = async (request: APIRequestContext, data: object) => expect((await request.post('/api/bot/tarefas', { headers: SEGREDO, data })).status()).toBe(204);

test.beforeEach(() => sql('delete from tarefa_do_bot'));
test.afterAll(() => sql('delete from bot_visto'));

test('sem o segredo certo, o endereço do bot não existe', async ({ request }) => {
  for (const headers of [{}, { authorization: 'Bearer errado' }] as Record<string, string>[]) {
    expect((await request.get('/api/bot/tarefas', { headers })).status()).toBe(404);
    expect((await request.post('/api/bot/tarefas', { headers, data: {} })).status()).toBe(404);
  }
  expect((await request.post('/api/bot/tarefas', { headers: SEGREDO, data: { id: 'x' } })).status()).toBe(400);
});

async function pedidoNovo(page: Page) {
  const conta = await entrar(page);
  await porNoCarrinho(page, { 'vip-3': 1 });
  return { conta, referencia: await fecharPedido(page) };
}

test('com o bot parado, o jogador abre o ticket à mão', async ({ page }) => {
  await sql('delete from bot_visto');
  await pedidoNovo(page);
  await expect(page.getByRole('heading', { name: 'Mande os dois comprovantes no Discord' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Abrir meu ticket' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Copiar mensagem' })).toBeVisible();
});

test('o jogador abre o ticket pelo site e recebe o link', async ({ page, request }) => {
  await buscar(request);
  const { conta, referencia } = await pedidoNovo(page);
  await page.getByRole('button', { name: 'Abrir meu ticket' }).click();
  await expect(page.getByText('Abrindo o seu ticket no Discord…')).toBeVisible();
  const [tarefa] = await buscar(request);
  expect(tarefa).toMatchObject({ tipo: 'TICKET', pessoa: conta.discordId, referencia, mensagem: expect.stringContaining(referencia) });
  await responder(request, { id: tarefa!.id, ok: true, link: 'https://discord.com/channels/1/2' });
  await expect(page.getByRole('link', { name: 'Ir para o ticket' })).toHaveAttribute('href', 'https://discord.com/channels/1/2');
});

test('quem não está no servidor vê o que fazer e tenta de novo', async ({ page, request }) => {
  await buscar(request);
  await pedidoNovo(page);
  await page.getByRole('button', { name: 'Abrir meu ticket' }).click();
  await expect(page.getByText('Abrindo o seu ticket no Discord…')).toBeVisible();
  const [tarefa] = await buscar(request);
  await responder(request, { id: tarefa!.id, ok: false, erro: 'fora', definitivo: true });
  await expect(page.getByText('Você ainda não está no servidor do Discord.')).toBeVisible();
  await page.getByRole('button', { name: 'Tentar de novo' }).click();
  await expect(page.getByText('Abrindo o seu ticket no Discord…')).toBeVisible();
  expect(await buscar(request)).toHaveLength(1);
});

test('confirmar o Pix pede o cargo ao bot; se ele falhar, aparece o comando', async ({ page, request }) => {
  await buscar(request);
  const { conta, referencia } = await pedidoNovo(page);
  await tornarEquipe(conta.id);
  await page.goto(`/equipe/${referencia}`);
  await conferirPagamento(page);
  await page.getByRole('button', { name: 'Sim, o Pix entrou' }).click();
  await expect(page.getByText('O bot vai acertar o cargo de VIP em instantes.')).toBeVisible();
  await expect(page.getByTestId('comando')).toHaveCount(0);

  const [vip, pagamento] = await buscar(request);
  expect(vip).toMatchObject({ tipo: 'VIP', pessoa: conta.discordId, nivel: 'Guardião' });
  expect(Math.round((Number(vip!.venceEm) - Date.now()) / 864e5)).toBe(30);
  expect(pagamento).toMatchObject({ tipo: 'PAGAMENTO', referencia });
  await responder(request, { id: vip!.id, ok: false, erro: 'config', definitivo: true });
  await responder(request, { id: pagamento!.id, ok: true });
  await page.reload();
  await expect(page.getByText('O bot não sabe qual é o cargo VIP.')).toBeVisible();
  await expect(page.getByText('O bot avisou o jogador do pagamento')).toBeVisible();
  await expect(page.getByTestId('comando')).toHaveText([/^\/vip tirar membro:\d+$/, /^\/vip dar membro:\d+ dias:30$/]);

  await page.getByRole('button', { name: 'Pedir ao bot de novo' }).click();
  await expect(page.getByText('O bot vai acertar o cargo de VIP em instantes.')).toBeVisible();
  // Uma falha passageira aparece na tela enquanto o bot não tenta de novo.
  await responder(request, { id: (await buscar(request))[0]!.id, ok: false, erro: 'outro' });
  await page.reload();
  await expect(page.getByText('Ele vai tentar de novo sozinho.')).toBeVisible();
  await expect(page.getByTestId('comando')).toHaveCount(2);
  await page.getByRole('button', { name: 'Pedir ao bot de novo' }).click();
  await expect(page.getByText('O bot vai acertar o cargo de VIP em instantes.')).toBeVisible();
  await responder(request, { id: (await buscar(request))[0]!.id, ok: true });
  await page.reload();
  await expect(page.getByText('O bot acertou o cargo de VIP')).toBeVisible();
  await expect(page.getByTestId('comando')).toHaveCount(0);

  // Cancelado com o bot desligado: o que ele fez antes já não vale, e o comando volta.
  await sql(`update pedido set situacao = 'CANCELADO', cancelado_em = now() where usuario_id = $1`, [conta.id]);
  await page.reload();
  await expect(page.getByTestId('comando')).toHaveText([/^\/vip tirar membro:\d+$/]);
});

test('quem troca de Discord com um VIP valendo: a equipe passa o cargo sem dar a duas pessoas', async ({ page, request }) => {
  test.setTimeout(60_000);
  const conectar = async (pessoa: Pessoa) => {
    await page.context().unrouteAll();
    await simularDiscord(page, pessoa);
    await page.goto('/perfil');
    await page.getByRole('button', { name: 'Conectar o Discord' }).click();
    await page.getByRole('link', { name: 'Autorizar' }).click();
    await expect(page.getByText('com o Discord conectado')).toBeVisible();
  };
  const [antigo, novo] = [novaPessoa('antigo'), novaPessoa('novo')];
  await criarContaDeEmail(page, novoEmail());
  await conectar(antigo);
  await porNoCarrinho(page, { 'vip-3': 1 });
  const referencia = await fecharPedido(page);
  const [conta] = await sql<{ id: string }>('select usuario_id as id from conta where identificador = $1', [antigo.discordId]);
  await tornarEquipe(conta!.id);
  await page.goto(`/equipe/${referencia}`);
  await conferirPagamento(page);
  await page.getByRole('button', { name: 'Sim, o Pix entrou' }).click();
  await expect(page.getByText('O bot vai acertar o cargo de VIP em instantes.')).toBeVisible();
  for (const t of await buscar(request)) await responder(request, { id: t.id, ok: true });

  await page.goto('/perfil');
  await page.getByText('Desconectar o Discord').click();
  await expect(page.getByText('Você também sai da equipe')).toBeVisible();
  await page.getByRole('button', { name: 'Desconectar' }).click();
  await expect(page.getByRole('button', { name: 'Conectar o Discord' })).toBeVisible();
  expect((await page.goto(`/equipe/${referencia}`))!.status()).toBe(404);
  await conectar(novo);
  await expect(page.getByText(`O cargo do seu VIP está no Discord anterior, ${antigo.nick}.`)).toBeVisible();

  await tornarEquipe(conta!.id);
  await page.goto(`/equipe/${referencia}`);
  await expect(page.getByText('A pessoa trocou de Discord.')).toBeVisible();
  await expect(page.getByTestId('comando')).toHaveText([`/vip tirar membro:${antigo.discordId}`]);
  expect(await buscar(request)).toEqual([]);
  await page.getByRole('button', { name: 'Já tirei. Dar o cargo ao novo' }).click();
  await expect(page.getByText('O bot vai acertar o cargo de VIP em instantes.')).toBeVisible();
  await expect(page.getByText('A pessoa trocou de Discord.')).toHaveCount(0);
  expect(await buscar(request)).toMatchObject([{ tipo: 'VIP', pessoa: novo.discordId, nivel: 'Guardião' }]);
  await page.goto('/perfil');
  await expect(page.getByText('com o Discord conectado')).toBeVisible();
  await expect(page.getByText('O cargo do seu VIP está no Discord anterior')).toHaveCount(0);
});

test('uma novidade pode ser avisada no Discord uma vez', async ({ page, request }) => {
  await tornarEquipe((await entrar(page)).id);
  const titulo = `Aviso ${Date.now()}`;
  await page.goto('/equipe/novidades/nova');
  await page.getByLabel('Título', { exact: true }).fill(titulo);
  await page.getByLabel(/^Resumo/).fill('Resumo do aviso.');
  await page.getByLabel(/Pule uma linha/).fill('Texto do aviso.');
  await page.getByLabel(/^Avisar no Discord/).check();
  await page.getByRole('button', { name: 'Salvar' }).click();
  await expect(page.getByText('O bot vai avisar no Discord.')).toBeVisible();
  await expect(page.getByLabel(/^Avisar no Discord/)).toHaveCount(0);
  const [tarefa] = await buscar(request);
  expect(tarefa).toMatchObject({ tipo: 'NOVIDADE', titulo, resumo: 'Resumo do aviso.' });
  expect((await page.goto(new URL(String(tarefa!.endereco)).pathname))?.status()).toBe(200);
  await sql('delete from novidade where titulo = $1', [titulo]);
});
