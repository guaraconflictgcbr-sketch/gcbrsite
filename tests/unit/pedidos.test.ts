import { randomUUID } from 'node:crypto';
import { eq, sql } from 'drizzle-orm';
import { beforeAll, describe, expect, it } from 'vitest';
import { buscarConta, salvarDadosDoJogo, type Conta } from '@/lib/conta';
import { DIA_MS } from '@/lib/datas';
import type { Banco } from '@/lib/db';
import { pedido, pedidoEvento, pedidoItem, type Situacao } from '@/lib/db/esquema';
import { buscarPedido, comandosDoBot, contarPorSituacao, criarPedido, eventosDoPedido, listarPedidos, mudarSituacao, pedidosDaConta, vipDaConta } from '@/lib/pedidos';
import { bancoDeTeste, ID_DO_JOGO, novaConta } from '../apoio/banco';

let db: Banco;
let equipe: Conta;
beforeAll(async () => {
  db = await bancoDeTeste();
  equipe = await novaConta(db, { nick: 'capitao', equipe: true });
});

const inicio = new Date('2027-01-10T15:00:00Z');
const em = (dias: number) => new Date(inicio.getTime() + dias * DIA_MS);
const dados = (itens: { id: string; quantidade: number; preco?: number }[], resto = {}) => ({
  chave: randomUUID(),
  itens,
  nomeReal: 'Maria da Silva',
  nickJogo: '[GC] Falcão',
  idJogo: ID_DO_JOGO,
  aceitaTroca: false,
  ...resto,
});
const vip = (nivel: number, resto = {}) => dados([{ id: `vip-${nivel}`, quantidade: 1 }], resto);

async function comprar(conta: Conta, entrada: unknown, agora = inicio) {
  const r = await criarPedido(db, conta, entrada, agora);
  if (!r.ok) throw new Error(JSON.stringify(r.erro));
  return (await buscarPedido(db, r.referencia))!;
}
const mudar = (referencia: string, de: Situacao, para: Situacao, agora = inicio, motivo?: string) =>
  mudarSituacao(db, equipe, { referencia, de, para, motivo }, agora);
async function comprarVip(conta: Conta, nivel: number, dia: number) {
  const p = await comprar(conta, vip(nivel, { aceitaTroca: true }), em(dia));
  expect(await mudar(p.referencia, 'AGUARDANDO', 'PAGO', em(dia))).toEqual({ ok: true });
  return (await buscarPedido(db, p.referencia))!;
}

describe('criar pedido', () => {
  it('usa nome e preço do catálogo, mesmo que o navegador mande outro preço', async () => {
    const conta = await novaConta(db);
    const p = await comprar(conta, dados([{ id: 'vip-3', quantidade: 1, preco: 1 }, { id: 'patch-rhs', quantidade: 2, preco: 1 }]));
    expect(p).toMatchObject({ situacao: 'AGUARDANDO', totalCentavos: 10500, discordId: conta.discordId, discordNick: conta.nick });
    expect(p.itens.map((i) => [i.nome, i.precoCentavos, i.quantidade, i.vipNivel])).toEqual([['VIP Guardião', 7500, 1, 3], ['Patch RHS', 1500, 2, null]]);
  });

  it('guarda o nick no jogo na conta só se ela ainda não tem um', async () => {
    const conta = await novaConta(db);
    await comprar(conta, vip(1));
    expect((await buscarConta(db, conta.id))!.nickJogo).toBe('[GC] Falcão');
    const outra = await novaConta(db, { nickJogo: 'Antigo' });
    await comprar(outra, vip(1));
    expect((await buscarConta(db, outra.id))!.nickJogo).toBe('Antigo');
  });

  it('guarda o ID do jogo no pedido e na conta, onde vale sempre o último', async () => {
    const conta = await novaConta(db, { idJogo: ID_DO_JOGO });
    const outro = ID_DO_JOGO.replace('0f', '1f');
    expect(await comprar(conta, vip(1, { idJogo: ` ${outro.toUpperCase()} ` }))).toMatchObject({ idJogo: outro });
    expect((await buscarConta(db, conta.id))!.idJogo).toBe(outro);
  });

  it.each([undefined, '', '76561198000000000', 'abc'])('sem um ID do jogo válido (%j), não fecha', async (idJogo) => {
    expect(await criarPedido(db, await novaConta(db), vip(1, { idJogo }))).toEqual({ ok: false, erro: { tipo: 'campos', campos: { idJogo: expect.any(String) } } });
  });

  it('quem não ligou o Discord escreve o nick; de quem ligou, o que vier do navegador não conta', async () => {
    const semDiscord = await novaConta(db, { discordId: null });
    expect(await criarPedido(db, semDiscord, vip(1))).toEqual({ ok: false, erro: { tipo: 'campos', campos: { discordNick: expect.any(String) } } });
    expect(await criarPedido(db, semDiscord, vip(1, { nomeReal: '', discordNick: ' @ ' }))).toMatchObject({ erro: { campos: { nomeReal: expect.any(String), discordNick: expect.any(String) } } });
    const p = await comprar(semDiscord, vip(1, { discordNick: ' @lobo.gc ' }));
    expect(p).toMatchObject({ discordId: null, discordNick: 'lobo.gc' });
    await mudar(p.referencia, 'AGUARDANDO', 'PAGO');
    expect(await comandosDoBot(db, (await buscarPedido(db, p.referencia))!, inicio)).toEqual(['/vip dar dias:30']);
    for (const discordNick of ['lobo\u200b', 'a\nb', 'x'.repeat(33)]) expect((await criarPedido(db, semDiscord, vip(1, { discordNick }))).ok).toBe(false);
    const comDiscord = await novaConta(db);
    expect(await comprar(comDiscord, vip(1, { discordNick: 'impostor', discordId: '1' }))).toMatchObject({ discordId: comDiscord.discordId, discordNick: comDiscord.nick });
  });

  it('diz qual campo falta', async () => {
    const conta = await novaConta(db);
    expect(await criarPedido(db, conta, vip(1, { nomeReal: '   ' }))).toEqual({ ok: false, erro: { tipo: 'campos', campos: { nomeReal: expect.any(String) } } });
    expect(await criarPedido(db, conta, vip(1, { nomeReal: '', nickJogo: '' }))).toMatchObject({ erro: { campos: { nomeReal: expect.any(String), nickJogo: expect.any(String) } } });
    expect(await pedidosDaConta(db, conta.id)).toEqual([]);
  });

  it('avisa qual produto saiu do catálogo', async () => {
    const conta = await novaConta(db);
    expect(await criarPedido(db, conta, dados([{ id: 'vip-1', quantidade: 1 }, { id: 'patch-antigo', quantidade: 1 }]))).toEqual({
      ok: false,
      erro: { tipo: 'indisponivel', ids: ['patch-antigo'] },
    });
  });

  it.each([
    ['carrinho vazio', []],
    ['dois VIPs', [{ id: 'vip-1', quantidade: 1 }, { id: 'vip-2', quantidade: 1 }]],
    ['VIP em dobro', [{ id: 'vip-1', quantidade: 2 }]],
    ['produto repetido', [{ id: 'patch-rhs', quantidade: 1 }, { id: 'patch-rhs', quantidade: 1 }]],
    ['quantidade zero', [{ id: 'patch-rhs', quantidade: 0 }]],
    ['quantidade negativa', [{ id: 'patch-rhs', quantidade: -3 }]],
    ['quantidade quebrada', [{ id: 'patch-rhs', quantidade: 1.5 }]],
    ['quantidade enorme', [{ id: 'patch-rhs', quantidade: 21 }]],
  ])('recusa %s', async (_, itens) => {
    expect((await criarPedido(db, await novaConta(db), dados(itens))).ok).toBe(false);
  });

  it('com clique duplo, cria um pedido só', async () => {
    const conta = await novaConta(db);
    const mesmo = vip(2);
    const [a, b] = await Promise.all([criarPedido(db, conta, mesmo), criarPedido(db, conta, mesmo)]);
    expect(a).toEqual(b);
    expect(await pedidosDaConta(db, conta.id)).toHaveLength(1);
  });

  it('recusa o sexto pedido em aberto e libera depois de um cancelamento', async () => {
    const conta = await novaConta(db);
    const feitos = await Promise.all(Array.from({ length: 6 }, () => criarPedido(db, conta, dados([{ id: 'patch-grs', quantidade: 1 }]))));
    expect(feitos.filter((r) => r.ok)).toHaveLength(5);
    expect(feitos.find((r) => !r.ok)).toEqual({ ok: false, erro: { tipo: 'limite' } });
    const primeiro = feitos.find((r) => r.ok)!;
    if (primeiro.ok) await mudar(primeiro.referencia, 'AGUARDANDO', 'CANCELADO', inicio, 'desistiu');
    expect((await criarPedido(db, conta, dados([{ id: 'patch-grs', quantidade: 1 }]))).ok).toBe(true);
  });
});

describe('ler pedido', () => {
  it('só mostra o pedido para quem é dono', async () => {
    const [dona, outra] = [await novaConta(db), await novaConta(db)];
    const p = await comprar(dona, vip(1));
    expect((await buscarPedido(db, p.referencia, dona.id))?.id).toBe(p.id);
    expect(await buscarPedido(db, p.referencia, outra.id)).toBeNull();
    expect(await buscarPedido(db, "' or 1=1 --")).toBeNull();
  });

  it('acha por referência, com ou sem traços, por nick no Discord e por nick no jogo', async () => {
    const conta = await novaConta(db, { nick: 'zeca_100%' });
    const p = await comprar(conta, vip(1, { nickJogo: 'Sombra Única', idJogo: 'abcdef12-0000-4000-8000-000000000001' }));
    const buscas = [p.referencia, p.referencia.toLowerCase(), `${p.referencia.slice(0, 2)}-${p.referencia.slice(2, 6)}-${p.referencia.slice(6)}`, 'ZECA_100%', 'sombra ú', 'ABCDEF12-0000'];
    for (const busca of buscas) expect((await listarPedidos(db, { busca })).map((x) => x.id), busca).toEqual([p.id]);
    expect(await listarPedidos(db, { busca: '100_' })).toEqual([]);
  });

  it('abre a fila pelo pedido mais antigo', async () => {
    const fila = await listarPedidos(db, { situacao: 'AGUARDANDO' });
    expect(fila.length).toBe((await contarPorSituacao(db)).AGUARDANDO);
    const datas = fila.map((p) => p.criadoEm.getTime());
    expect(datas).toEqual(datas.toSorted((a, b) => a - b));
  });
});

describe('mudar situação', () => {
  it('vai de aguardando a pago e a entregue, com registro de quem fez', async () => {
    const p = await comprar(await novaConta(db), vip(1));
    expect(await mudar(p.referencia, 'AGUARDANDO', 'PAGO', em(1))).toEqual({ ok: true });
    expect(await mudar(p.referencia, 'PAGO', 'ENTREGUE', em(2))).toEqual({ ok: true });
    expect(await buscarPedido(db, p.referencia)).toMatchObject({ situacao: 'ENTREGUE', pagoEm: em(1), entregueEm: em(2) });
    expect((await eventosDoPedido(db, p.id)).map((e) => [e.autorNome, e.de, e.para])).toEqual([['capitao', 'AGUARDANDO', 'PAGO'], ['capitao', 'PAGO', 'ENTREGUE']]);
  });

  it('com duas confirmações ao mesmo tempo, só uma vale', async () => {
    const p = await comprar(await novaConta(db), vip(1));
    const r = await Promise.all([mudar(p.referencia, 'AGUARDANDO', 'PAGO'), mudar(p.referencia, 'AGUARDANDO', 'PAGO')]);
    expect(r).toContainEqual({ ok: true });
    expect(r).toContainEqual({ ok: false, erro: 'situacao', atual: 'PAGO' });
    expect(await eventosDoPedido(db, p.id)).toHaveLength(1);
  });

  it('recusa mudança fora da ordem', async () => {
    const p = await comprar(await novaConta(db), vip(1));
    expect(await mudar(p.referencia, 'AGUARDANDO', 'ENTREGUE')).toMatchObject({ ok: false, atual: 'AGUARDANDO' });
    expect(await mudar(p.referencia, 'PAGO', 'ENTREGUE')).toMatchObject({ ok: false, atual: 'AGUARDANDO' });
    await mudar(p.referencia, 'AGUARDANDO', 'CANCELADO', inicio, 'não pagou');
    for (const para of ['AGUARDANDO', 'PAGO', 'ENTREGUE'] as const) expect(await mudar(p.referencia, 'CANCELADO', para)).toMatchObject({ ok: false, atual: 'CANCELADO' });
    expect(await eventosDoPedido(db, p.id)).toHaveLength(1);
  });

  it('não cancela sem motivo, nem depois da entrega, nem se o pedido mudou enquanto a pessoa olhava', async () => {
    const p = await comprar(await novaConta(db), vip(1));
    expect(await mudar(p.referencia, 'AGUARDANDO', 'CANCELADO', inicio, '  ')).toEqual({ ok: false, erro: 'motivo' });
    await mudar(p.referencia, 'AGUARDANDO', 'PAGO');
    expect(await mudar(p.referencia, 'AGUARDANDO', 'CANCELADO', inicio, 'x')).toMatchObject({ ok: false, atual: 'PAGO' });
    await mudar(p.referencia, 'PAGO', 'ENTREGUE');
    expect(await mudar(p.referencia, 'ENTREGUE', 'CANCELADO', inicio, 'x')).toMatchObject({ ok: false, atual: 'ENTREGUE' });
  });
});

describe('VIP pelos pedidos', () => {
  it('pedido em aberto não dá VIP; pago dá; cancelado tira', async () => {
    const conta = await novaConta(db);
    const p = await comprar(conta, vip(3));
    expect(await vipDaConta(db, conta.id, inicio)).toBeNull();
    await mudar(p.referencia, 'AGUARDANDO', 'PAGO');
    expect(await vipDaConta(db, conta.id, inicio)).toMatchObject({ nivel: 3, faltam: 30 });
    await mudar(p.referencia, 'PAGO', 'CANCELADO', inicio, 'estorno');
    expect(await vipDaConta(db, conta.id, inicio)).toBeNull();
  });

  it('cancelar uma renovação volta ao vencimento anterior', async () => {
    const conta = await novaConta(db);
    await comprarVip(conta, 3, 0);
    const renovacao = await comprarVip(conta, 3, 20);
    expect(await vipDaConta(db, conta.id, em(20))).toMatchObject({ faltam: 40 });
    await mudar(renovacao.referencia, 'PAGO', 'CANCELADO', em(20), 'estorno');
    expect(await vipDaConta(db, conta.id, em(20))).toMatchObject({ nivel: 3, faltam: 10 });
  });

  it('pede para confirmar a troca de nível e diz quantos dias se perdem', async () => {
    const conta = await novaConta(db);
    await comprarVip(conta, 3, 0);
    expect(await criarPedido(db, conta, vip(5), em(8))).toEqual({ ok: false, erro: { tipo: 'troca', nivel: 3, faltam: 22 } });
    expect((await criarPedido(db, conta, vip(3), em(8))).ok).toBe(true);
    expect((await criarPedido(db, conta, vip(5, { aceitaTroca: true }), em(8))).ok).toBe(true);
    expect((await criarPedido(db, conta, vip(5), em(31))).ok).toBe(true);
  });

  it('entrega o comando do bot certo em cada caso', async () => {
    const conta = await novaConta(db);
    const dar = `/vip dar membro:${conta.discordId} dias:30`;
    const tirar = `/vip tirar membro:${conta.discordId}`;
    const aberto = await comprar(conta, vip(3), em(0));
    expect(await comandosDoBot(db, aberto)).toEqual([]);
    expect(await comandosDoBot(db, await comprarVip(conta, 3, 0))).toEqual([dar]);
    const renovado = await comprarVip(conta, 3, 5);
    expect(await comandosDoBot(db, renovado)).toEqual([dar]);
    // Com o bot já chamado, os comandos levam ao total do site, sem somar de novo.
    expect(await comandosDoBot(db, renovado, em(5), true)).toEqual([tirar, `/vip dar membro:${conta.discordId} dias:55`]);
    const troca = await comprarVip(conta, 5, 10);
    expect(await comandosDoBot(db, troca)).toEqual([tirar, dar]);
    await mudar(troca.referencia, 'PAGO', 'CANCELADO', em(11), 'estorno');
    expect(await comandosDoBot(db, (await buscarPedido(db, troca.referencia))!, em(11))).toEqual([tirar, `/vip dar membro:${conta.discordId} dias:49`]);
    expect(await comandosDoBot(db, await comprar(conta, dados([{ id: 'patch-rhs', quantidade: 1 }])))).toEqual([]);
  });
});

describe('conta', () => {
  it('salva só o nick no jogo e recusa vazio ou comprido', async () => {
    const conta = await novaConta(db);
    expect(await salvarDadosDoJogo(db, conta.id, { nick: '  Lobo  ', id: ID_DO_JOGO.toUpperCase() })).toEqual({ ok: true, nick: 'Lobo', id: ID_DO_JOGO });
    for (const nick of [' ', 'x'.repeat(41), { equipe: true }]) expect(await salvarDadosDoJogo(db, conta.id, { nick, id: '' })).toEqual({ ok: false, erros: { nick: expect.any(String) } });
    expect(await salvarDadosDoJogo(db, conta.id, { nick: 'Outro', id: '123' })).toEqual({ ok: false, erros: { id: expect.any(String) } });
    expect(await buscarConta(db, conta.id)).toMatchObject({ nickJogo: 'Lobo', idJogo: ID_DO_JOGO, equipe: false });
    // O ID é opcional no perfil e pode ser apagado.
    expect(await salvarDadosDoJogo(db, conta.id, { nick: 'Lobo', id: ' ' })).toEqual({ ok: true, nick: 'Lobo', id: '' });
    expect((await buscarConta(db, conta.id))!.idJogo).toBeNull();
  });
});

describe('proteções no banco', () => {
  let base: typeof pedido.$inferInsert;
  beforeAll(async () => {
    const conta = await novaConta(db);
    base = { referencia: 'GCAAAAAAAA', usuarioId: conta.id, chave: randomUUID(), totalCentavos: 100, nomeReal: 'x', nickJogo: 'x', discordId: '1', discordNick: 'x' };
    await db.insert(pedido).values(base);
  });
  const novo = (muda: Partial<typeof pedido.$inferInsert>) => db.insert(pedido).values({ ...base, referencia: 'GCBBBBBBBB', chave: randomUUID(), ...muda });

  it('recusa referência repetida ou inválida, chave repetida, valor não positivo e situação inventada', async () => {
    await expect(novo({ referencia: base.referencia })).rejects.toThrow();
    await expect(novo({ referencia: 'GC1' })).rejects.toThrow();
    await expect(novo({ chave: base.chave })).rejects.toThrow();
    await expect(novo({ totalCentavos: 0 })).rejects.toThrow();
    await expect(novo({ totalCentavos: -5 })).rejects.toThrow();
    await expect(novo({ situacao: 'QUALQUER' as Situacao })).rejects.toThrow();
    await expect(novo({ situacao: 'PAGO' })).rejects.toThrow();
  });

  it('recusa item inválido e dois VIPs no mesmo pedido', async () => {
    const [p] = await db.select().from(pedido).where(eq(pedido.referencia, base.referencia));
    const item = { pedidoId: p!.id, ordem: 0, produtoId: 'vip-1', nome: 'VIP', precoCentavos: 100, quantidade: 1, vipNivel: 1 };
    for (const ruim of [{ quantidade: 0 }, { quantidade: 2 }, { precoCentavos: 0 }, { vipNivel: 6 }]) await expect(db.insert(pedidoItem).values({ ...item, ...ruim })).rejects.toThrow();
    await db.insert(pedidoItem).values(item);
    await expect(db.insert(pedidoItem).values({ ...item, vipNivel: 2 })).rejects.toThrow();
    await expect(db.insert(pedidoEvento).values({ pedidoId: p!.id, autorNome: 'x', de: 'PAGO', para: 'CANCELADO' })).rejects.toThrow();
  });

  it('apagar a conta leva junto os dados pessoais dela', async () => {
    await db.execute(sql`delete from usuario where id = ${base.usuarioId}`);
    expect(await buscarPedido(db, base.referencia)).toBeNull();
  });
});
