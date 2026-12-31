import { randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';
import { avisarNovidade, botAtivo, buscarTarefas, concluirTarefa, LIMITE_DE_TICKETS, marcarVisto, MAXIMO_DE_TENTATIVAS, pedirTicket, segredoConfere, SUMIU_MS, tarefaDaNovidade, tarefasDoPedido } from '@/lib/bot';
import type { Conta } from '@/lib/conta';
import { DIA_MS } from '@/lib/datas';
import type { Banco } from '@/lib/db';
import { novidade, tarefaDoBot, type Situacao } from '@/lib/db/esquema';
import { pedirAoBot } from '@/lib/fila-do-bot';
import { salvarNovidade } from '@/lib/novidades';
import { buscarPedido, criarPedido, mudarSituacao, type Pedido } from '@/lib/pedidos';
import { bancoDeTeste, ID_DO_JOGO, novaConta } from '../apoio/banco';

let db: Banco;
let equipe: Conta;
let conta: Conta;
beforeEach(async () => {
  db = await bancoDeTeste();
  equipe = await novaConta(db, { equipe: true });
  conta = await novaConta(db);
});

const SITE = 'https://exemplo.com.br';
const inicio = new Date('2027-01-10T15:00:00Z');
const em = (dias: number) => new Date(inicio.getTime() + dias * DIA_MS);
const minutos = (n: number) => new Date(inicio.getTime() + n * 60_000);

async function comprar(produto = 'vip-3', agora = inicio): Promise<Pedido> {
  const r = await criarPedido(db, conta, { chave: randomUUID(), itens: [{ id: produto, quantidade: 1 }], nomeReal: 'Maria', nickJogo: 'Falcão', idJogo: ID_DO_JOGO, discordNick: 'falcao.gc', aceitaTroca: true }, agora);
  if (!r.ok) throw new Error(JSON.stringify(r.erro));
  return (await buscarPedido(db, r.referencia))!;
}
async function mudar(p: Pedido, de: Situacao, para: Situacao, agora = inicio, comBot = true) {
  expect(await mudarSituacao(db, equipe, { referencia: p.referencia, de, para, motivo: 'Teste', comBot }, agora)).toEqual({ ok: true });
}
const fila = (agora = inicio) => buscarTarefas(db, SITE, agora);
const tipos = async (agora = inicio) => (await fila(agora)).map((t) => t.tipo).sort();

describe('segredo', () => {
  it('só aceita o segredo inteiro, no formato certo', () => {
    expect(segredoConfere('Bearer abc', 'abc')).toBe(true);
    for (const errado of [null, '', 'abc', 'Bearer ab', 'Bearer abcd', 'bearer abc']) expect(segredoConfere(errado, 'abc')).toBe(false);
  });
});

describe('sinal de vida', () => {
  it('o bot fica ativo por dois minutos depois de cada busca', async () => {
    expect(await botAtivo(db, inicio)).toBe(false);
    await marcarVisto(db, inicio);
    await marcarVisto(db, inicio);
    expect(await botAtivo(db, new Date(inicio.getTime() + SUMIU_MS - 1))).toBe(true);
    expect(await botAtivo(db, new Date(inicio.getTime() + SUMIU_MS))).toBe(false);
  });
});

describe('pagamento confirmado', () => {
  it('pede o cargo e o aviso, com o vencimento que o site calculou', async () => {
    const p = await comprar();
    expect(await fila()).toEqual([]);
    await mudar(p, 'AGUARDANDO', 'PAGO');
    const tarefas = await fila();
    const comum = { id: expect.any(String), pessoa: conta.discordId, referencia: expect.stringMatching(/^GC-/), nivel: 'Guardião', venceEm: em(30).getTime() };
    expect(tarefas).toHaveLength(2);
    expect(tarefas).toEqual(expect.arrayContaining([{ ...comum, tipo: 'VIP' }, { ...comum, tipo: 'PAGAMENTO' }]));
  });

  it('com a conta sem Discord, não pede nada ao bot, nem o ticket', async () => {
    conta = await novaConta(db, { discordId: null });
    const p = await comprar();
    expect(await pedirTicket(db, p.id, inicio)).toBe('semDiscord');
    await mudar(p, 'AGUARDANDO', 'PAGO');
    expect(await fila()).toEqual([]);
  });

  it('o cargo vem antes do aviso', async () => {
    await mudar(await comprar(), 'AGUARDANDO', 'PAGO');
    expect((await fila()).map((t) => t.tipo)).toEqual(['VIP', 'PAGAMENTO']);
  });

  it('sem VIP no pedido, só avisa; sem o bot ligado, não pede nada', async () => {
    await mudar(await comprar('patch-rhs'), 'AGUARDANDO', 'PAGO');
    expect(await tipos()).toEqual(['PAGAMENTO']);
    await db.delete(tarefaDoBot);
    await mudar(await comprar(), 'AGUARDANDO', 'PAGO', inicio, false);
    expect(await tipos()).toEqual([]);
  });

  it('marcar como entregue não refaz nada, e cancelar tira o VIP', async () => {
    const p = await comprar();
    await mudar(p, 'AGUARDANDO', 'PAGO');
    for (const t of await fila()) await concluirTarefa(db, { id: t.id, ok: true }, inicio);
    const outro = await comprar('vip-3', em(1));
    await mudar(outro, 'AGUARDANDO', 'PAGO', em(1));
    await db.delete(tarefaDoBot);
    await mudar(outro, 'PAGO', 'CANCELADO', em(2));
    // Sobra o primeiro VIP, que vale até o dia 30.
    expect(await fila(em(2))).toMatchObject([{ tipo: 'VIP', nivel: 'Guardião', venceEm: em(30).getTime() }]);
    await mudar(p, 'PAGO', 'CANCELADO', em(3));
    expect((await fila(em(3))).filter((t) => t.tipo === 'VIP').every((t) => t.tipo === 'VIP' && t.venceEm === null)).toBe(true);
  });

  it('cancelar antes de o bot buscar troca o pedido de cargo e desiste do aviso', async () => {
    const p = await comprar();
    await mudar(p, 'AGUARDANDO', 'PAGO');
    const antes = (await fila()).find((t) => t.tipo === 'VIP')!;
    await mudar(p, 'PAGO', 'CANCELADO');
    // A resposta da tarefa antiga, que já não existe, não pode dar a nova como feita.
    expect(await concluirTarefa(db, { id: antes.id, ok: true })).toBe(true);
    const depois = await fila();
    expect(depois).toMatchObject([{ tipo: 'VIP', nivel: null, venceEm: null }]);
    expect(depois[0]!.id).not.toBe(antes.id);
    expect((await tarefasDoPedido(db, p.id)).PAGAMENTO).toMatchObject({ situacao: 'FALHOU', erro: 'encerrado' });
  });

  it('marcar como entregue antes de o bot buscar mantém o cargo e o aviso', async () => {
    const p = await comprar();
    await mudar(p, 'AGUARDANDO', 'PAGO');
    await mudar(p, 'PAGO', 'ENTREGUE');
    expect(await tipos()).toEqual(['PAGAMENTO', 'VIP']);
  });
});

describe('ticket do jogador', () => {
  it('leva os dados do pedido e guarda o link do canal', async () => {
    const p = await comprar();
    expect(await pedirTicket(db, p.id, inicio)).toBe('pedido');
    expect(await pedirTicket(db, p.id, inicio)).toBe('pedido');
    const tarefas = await fila();
    expect(tarefas).toMatchObject([{ tipo: 'TICKET', pessoa: conta.discordId, mensagem: expect.stringContaining('VIP Guardião') }]);
    const link = 'https://discord.com/channels/1/2';
    expect(await concluirTarefa(db, { id: tarefas[0]!.id, ok: true, link })).toBe(true);
    expect((await tarefasDoPedido(db, p.id)).TICKET).toMatchObject({ situacao: 'FEITA', link });
    expect(await fila()).toEqual([]);
  });

  it('tem limite por pedido e não abre para pedido encerrado', async () => {
    const p = await comprar();
    for (let n = 0; n < LIMITE_DE_TICKETS; n++) {
      expect(await pedirTicket(db, p.id, minutos(n))).toBe('pedido');
      await concluirTarefa(db, { id: (await fila(minutos(n)))[0]!.id, ok: true });
    }
    expect(await pedirTicket(db, p.id, minutos(9))).toBe('limite');
    const outro = await comprar('patch-rhs');
    await pedirTicket(db, outro.id, inicio);
    await mudar(outro, 'AGUARDANDO', 'CANCELADO');
    expect(await fila()).toEqual([]);
    expect((await tarefasDoPedido(db, outro.id)).TICKET).toMatchObject({ situacao: 'FALHOU', erro: 'encerrado' });
    expect(await pedirTicket(db, outro.id, inicio)).toBe('situacao');
    expect(await pedirTicket(db, randomUUID(), inicio)).toBe('situacao');
  });
});

describe('falhas', () => {
  it('tenta de novo cada vez mais devagar e desiste na oitava', async () => {
    const p = await comprar();
    await pedirTicket(db, p.id, inicio);
    let agora = inicio;
    for (let n = 1; n <= MAXIMO_DE_TENTATIVAS; n++) {
      const [t] = await fila(agora);
      await concluirTarefa(db, { id: t!.id, ok: false, erro: 'outro' }, agora);
      expect(await fila(agora)).toEqual([]);
      agora = new Date(agora.getTime() + Math.min(2 ** n, 60) * 60_000);
    }
    expect((await tarefasDoPedido(db, p.id)).TICKET).toMatchObject({ situacao: 'FALHOU', tentativas: MAXIMO_DE_TENTATIVAS, erro: 'outro' });
    expect(await fila(em(5))).toEqual([]);
  });

  it('para na hora quando insistir não adianta, e pode ser pedido de novo', async () => {
    const p = await comprar();
    await pedirTicket(db, p.id, inicio);
    await concluirTarefa(db, { id: (await fila())[0]!.id, ok: false, erro: 'fora', definitivo: true });
    expect((await tarefasDoPedido(db, p.id)).TICKET).toMatchObject({ situacao: 'FALHOU', erro: 'fora' });
    expect(await pedirTicket(db, p.id, inicio)).toBe('pedido');
    expect(await tipos()).toEqual(['TICKET']);
  });

  it('recusa respostas malformadas', async () => {
    const p = await comprar();
    await pedirTicket(db, p.id, inicio);
    const { id } = (await fila())[0]!;
    for (const ruim of [null, {}, { id: 'x', ok: true }, { id, ok: true, link: 'https://exemplo.com/channels/1/2' }, { id, ok: true, link: 'javascript:alert(1)' }]) {
      expect(await concluirTarefa(db, ruim)).toBe(false);
    }
    expect(await tipos()).toEqual(['TICKET']);
    // Um código novo do bot não pode travar a fila.
    expect(await concluirTarefa(db, { id, ok: false, erro: 'novidade-do-bot', definitivo: true })).toBe(true);
    expect((await tarefasDoPedido(db, p.id)).TICKET).toMatchObject({ situacao: 'FALHOU', erro: 'outro' });
  });

  it('refazer uma tarefa já feita cria outra e mantém o registro da primeira', async () => {
    const p = await comprar();
    await mudar(p, 'AGUARDANDO', 'PAGO');
    for (const t of await fila()) await concluirTarefa(db, { id: t.id, ok: true }, inicio);
    await pedirAoBot(db, 'VIP', p.id, minutos(1));
    expect(await tipos(minutos(1))).toEqual(['VIP']);
    expect(await db.$count(tarefaDoBot, eq(tarefaDoBot.tipo, 'VIP'))).toBe(2);
    expect((await tarefasDoPedido(db, p.id)).VIP).toMatchObject({ situacao: 'PENDENTE' });
  });
});

describe('novidades', () => {
  async function criar(publicada = true) {
    await db.delete(novidade);
    const r = await salvarNovidade(db, equipe.id, null, { titulo: 'Mapa novo', data: '2027-01-10', resumo: 'Resumo.', texto: 'Texto.', linkTexto: '', linkEndereco: '', publicada });
    if (!r.ok) throw new Error();
    return r.id;
  }

  it('cada uma é avisada uma vez só', async () => {
    const id = await criar();
    expect(await avisarNovidade(db, id, inicio)).toBe(true);
    expect(await avisarNovidade(db, id, inicio)).toBe(false);
    const tarefas = await fila();
    expect(tarefas).toEqual([{ id: expect.any(String), tipo: 'NOVIDADE', titulo: 'Mapa novo', resumo: 'Resumo.', endereco: `${SITE}/novidades/mapa-novo` }]);
    await concluirTarefa(db, { id: tarefas[0]!.id, ok: true, link: 'https://discord.com/channels/1/2/3' });
    expect(await avisarNovidade(db, id, inicio)).toBe(false);
    expect(await tarefaDaNovidade(db, id)).toMatchObject({ situacao: 'FEITA' });
  });

  it('se saiu do site antes, não avisa; se falhou, dá para tentar de novo', async () => {
    const id = await criar(false);
    await avisarNovidade(db, id, inicio);
    expect(await fila()).toEqual([]);
    expect(await tarefaDaNovidade(db, id)).toMatchObject({ situacao: 'FALHOU', erro: 'despublicada' });
    expect(await avisarNovidade(db, id, minutos(1))).toBe(true);
    expect(await tarefaDaNovidade(db, id)).toMatchObject({ situacao: 'PENDENTE' });
    await db.delete(novidade);
    expect(await db.$count(tarefaDoBot)).toBe(0);
  });
});
