import { randomUUID } from 'node:crypto';
import { beforeEach, describe, expect, it } from 'vitest';
import { buscarTarefas, concluirTarefa, tarefasDoPedido } from '@/lib/bot';
import { buscarConta, type Conta } from '@/lib/conta';
import { DIA_MS } from '@/lib/datas';
import type { Banco } from '@/lib/db';
import { account, type Situacao } from '@/lib/db/esquema';
import { aoLigarDiscord, atualizarNickNosPedidos, desligarDiscord, passarVip, trocaDeDiscord } from '@/lib/ligar-discord';
import { buscarPedido, comandosDoBot, criarPedido, mudarSituacao, vipDaConta, type Pedido } from '@/lib/pedidos';
import { bancoDeTeste, ID_DO_JOGO, novaConta } from '../apoio/banco';

const D1 = '111111111111111111';
const D2 = '222222222222222222';
const inicio = new Date('2027-01-10T15:00:00Z');
const em = (dias: number) => new Date(inicio.getTime() + dias * DIA_MS);

let db: Banco;
let equipe: Conta;
let id: string;
beforeEach(async () => {
  db = await bancoDeTeste();
  equipe = await novaConta(db, { equipe: true });
  ({ id } = await novaConta(db, { discordId: null, nick: 'Lobo' }));
  await db.insert(account).values({ id: 'senha', accountId: id, providerId: 'credential', userId: id, password: 'x' });
});

const conta = async () => (await buscarConta(db, id))!;
const ver = async (p: Pedido) => (await buscarPedido(db, p.referencia))!;
const troca = async (agora = inicio) => trocaDeDiscord(db, await conta(), agora);
const desligar = () => desligarDiscord(db, id, 'sessao');
async function ligar(discordId: string, agora = inicio) {
  await db.insert(account).values({ id: `d-${discordId}`, accountId: discordId, providerId: 'discord', userId: id });
  await aoLigarDiscord(db, id, discordId, agora);
}
async function comprar(produto = 'vip-3', agora = inicio, quem?: Conta): Promise<Pedido> {
  const r = await criarPedido(db, quem ?? (await conta()), { chave: randomUUID(), itens: [{ id: produto, quantidade: 1 }], nomeReal: 'Maria', nickJogo: 'Lobo', idJogo: ID_DO_JOGO, discordNick: 'lobo.gc', aceitaTroca: true }, agora);
  if (!r.ok) throw new Error(JSON.stringify(r.erro));
  return (await buscarPedido(db, r.referencia))!;
}
const mudar = async (p: Pedido, de: Situacao, para: Situacao, agora = inicio, comBot = true) =>
  expect(await mudarSituacao(db, equipe, { referencia: p.referencia, de, para, motivo: 'Teste', comBot }, agora)).toEqual({ ok: true });
/** O que o bot recebe sobre o cargo. Ele responde que deu certo. */
async function cargos(agora = inicio) {
  const fila = await buscarTarefas(db, 'https://exemplo.com.br', agora);
  for (const t of fila) await concluirTarefa(db, { id: t.id, ok: true }, agora);
  return fila.flatMap((t) => (t.tipo === 'VIP' ? [[t.pessoa, t.venceEm]] : []));
}
async function vipPago(produto?: string, agora = inicio, quem?: Conta) {
  const p = await comprar(produto, agora, quem);
  await mudar(p, 'AGUARDANDO', 'PAGO', agora);
  return p;
}

describe('desconectar', () => {
  it('tira a marca de equipe, que foi dada pelo Discord', async () => {
    const pessoa = await novaConta(db, { equipe: true, email: 'equipe@exemplo.com' });
    await db.insert(account).values({ id: 'senha-2', accountId: pessoa.id, providerId: 'credential', userId: pessoa.id, password: 'x' });
    expect(await desligarDiscord(db, pessoa.id, 'sessao')).toBe(true);
    expect(await buscarConta(db, pessoa.id)).toMatchObject({ equipe: false, discordId: null });
  });

  it('se o bot já deu o cargo, cancelar o pedido ainda tira de quem recebeu', async () => {
    await ligar(D1);
    const p = await vipPago();
    expect(await cargos()).toEqual([[D1, em(30).getTime()]]);
    await desligar();
    expect((await ver(p)).discordId).toBe(D1);
    await mudar(p, 'PAGO', 'CANCELADO');
    expect(await cargos()).toEqual([[D1, null]]);
  });

  it('solta o que ainda não virou cargo', async () => {
    await ligar(D1);
    const aberto = await comprar('patch-rhs');
    const patch = await vipPago('patch-rhs');
    const naFila = await vipPago();
    await desligar();
    for (const p of [aberto, patch, naFila]) expect((await ver(p)).discordId).toBeNull();
    expect(await cargos()).toEqual([]);
    await ligar(D2);
    for (const p of [aberto, patch, naFila]) expect((await ver(p)).discordId).toBe(D2);
    expect((await tarefasDoPedido(db, naFila.id)).VIP).toMatchObject({ situacao: 'FALHOU', erro: 'ligouDepois' });
    expect(await troca()).toBeNull();
  });
});

describe('trocar de Discord com um VIP valendo', () => {
  it.each([['PAGO'], ['ENTREGUE']] as const)('no pedido %s, o cargo continua no antigo até a equipe passar', async (situacao) => {
    await ligar(D1);
    const p = await vipPago();
    await cargos();
    if (situacao === 'ENTREGUE') await mudar(p, 'PAGO', 'ENTREGUE');
    await desligar();
    expect(await troca()).toBeNull();
    await ligar(D2);
    await atualizarNickNosPedidos(db, id, 'Novo');
    // O bot não dá o mesmo VIP a duas pessoas, e o painel ainda sabe quem tem o cargo.
    expect(await cargos()).toEqual([]);
    expect(await ver(p)).toMatchObject({ discordId: D1, discordNick: 'Lobo' });
    expect(await troca()).toEqual({ antigo: { id: D1, nick: 'Lobo' }, pedidos: [p.id], comandos: { antigo: [`/vip tirar membro:${D1}`], novo: [`/vip dar membro:${D2} dias:30`] } });

    expect(await passarVip(db, p.id, true, inicio)).toBe(true);
    expect(await cargos()).toEqual([[D2, em(30).getTime()]]);
    expect(await ver(p)).toMatchObject({ discordId: D2, situacao });
    expect(await troca()).toBeNull();
    expect(await passarVip(db, p.id, true, inicio)).toBe(false);
  });

  it('renovar no novo não conta de novo os dias que estão no antigo', async () => {
    await ligar(D1);
    const primeiro = await vipPago();
    await cargos();
    await desligar();
    await ligar(D2);
    const segundo = await vipPago('vip-3', em(10));
    expect(await vipDaConta(db, id, em(10))).toMatchObject({ faltam: 50 });
    expect(await cargos(em(10))).toEqual([[D2, em(40).getTime()]]);
    expect((await troca(em(10)))!.comandos).toEqual({ antigo: [`/vip tirar membro:${D1}`], novo: [`/vip tirar membro:${D2}`, `/vip dar membro:${D2} dias:50`] });
    // Cancelar o do antigo tira dele, mesmo com outro VIP valendo no novo.
    await mudar(primeiro, 'PAGO', 'CANCELADO', em(10));
    expect(await cargos(em(10))).toEqual([[D1, null]]);
    expect(await troca(em(10))).toBeNull();
    expect((await ver(segundo)).discordId).toBe(D2);
  });

  it('passar o VIP a partir do pedido novo deixa os dias todos nele', async () => {
    await ligar(D1);
    await vipPago();
    await cargos();
    await desligar();
    await ligar(D2);
    const segundo = await vipPago('vip-3', em(10));
    await cargos(em(10));
    await passarVip(db, segundo.id, true, em(10));
    expect(await cargos(em(10))).toEqual([[D2, em(60).getTime()]]);
    expect((await tarefasDoPedido(db, segundo.id)).VIP).toMatchObject({ situacao: 'FEITA' });
  });

  it('sem o bot, mostra os comandos e some quando a equipe diz que passou', async () => {
    await ligar(D1);
    const p = await comprar();
    await mudar(p, 'AGUARDANDO', 'PAGO', inicio, false);
    await desligar();
    await ligar(D2);
    expect((await troca(em(8)))!.comandos).toEqual({ antigo: [`/vip tirar membro:${D1}`], novo: [`/vip dar membro:${D2} dias:22`] });
    await passarVip(db, p.id, false, em(8));
    expect(await troca(em(8))).toBeNull();
    // O painel não trata o pedido como recém-pago: daria mais 30 dias.
    const { VIP } = await tarefasDoPedido(db, p.id);
    expect(VIP).toMatchObject({ situacao: 'FALHOU', erro: 'passadoAMao' });
    expect(await comandosDoBot(db, await ver(p), em(8), !!VIP)).toEqual([`/vip tirar membro:${D2}`, `/vip dar membro:${D2} dias:22`]);
  });

  it('um VIP vencido no antigo não incomoda ninguém', async () => {
    await ligar(D1);
    await vipPago();
    await cargos();
    await desligar();
    await ligar(D2);
    expect(await troca(em(31))).toBeNull();
    await vipPago('vip-2', em(31));
    expect(await troca(em(31))).toBeNull();
  });

  it('se o VIP da conta já acabou, só tira do antigo', async () => {
    await ligar(D1);
    await vipPago();
    await vipPago('vip-3', em(1));
    await cargos(em(1));
    await desligar();
    await ligar(D2);
    await vipPago('vip-2', em(2));
    expect(await vipDaConta(db, id, em(40))).toMatchObject({ ativo: false });
    expect((await troca(em(40)))!.comandos).toEqual({ antigo: [`/vip tirar membro:${D1}`], novo: [] });
  });

  it('se o cargo do antigo venceu antes de a equipe passar, os dias da renovação não se perdem', async () => {
    await ligar(D1);
    await vipPago();
    await cargos();
    await desligar();
    await ligar(D2);
    const segundo = await vipPago('vip-3', em(10));
    await cargos(em(10));
    expect(await vipDaConta(db, id, em(35))).toMatchObject({ faltam: 25 });
    expect((await troca(em(35)))!.antigo.id).toBe(D1);
    await passarVip(db, segundo.id, true, em(35));
    expect(await cargos(em(35))).toEqual([[D2, em(60).getTime()]]);
    expect(await troca(em(35))).toBeNull();
  });

  it('se o bot falhou e a equipe deu o cargo à mão, o painel continua sabendo a quem', async () => {
    await ligar(D1);
    const p = await vipPago();
    const [vip] = (await buscarTarefas(db, 'https://exemplo.com.br', inicio)).filter((t) => t.tipo === 'VIP');
    await concluirTarefa(db, { id: vip!.id, ok: false, erro: 'config', definitivo: true }, inicio);
    await desligar();
    expect((await ver(p)).discordId).toBe(D1);
    await ligar(D2);
    expect((await troca())!.comandos.antigo).toEqual([`/vip tirar membro:${D1}`]);
  });
});

describe('o mesmo Discord com VIP em duas contas do site', () => {
  it('a compra ou o cancelamento em uma não mexe nos dias pagos na outra', async () => {
    await ligar(D1);
    await vipPago();
    await vipPago('vip-3', em(1));
    await cargos(em(1));
    await desligar();
    // Livre, o mesmo Discord entra no site e abre outra conta.
    const outra = await novaConta(db, { discordId: D1 });
    const dela = await vipPago('vip-3', em(2), outra);
    expect(await cargos(em(2))).toEqual([[D1, em(90).getTime()]]);
    await ligar(D2);
    // Na troca, o antigo fica só com o que pagou na conta dele.
    expect((await troca(em(2)))!.comandos).toEqual({ antigo: [`/vip tirar membro:${D1}`, `/vip dar membro:${D1} dias:30`], novo: [`/vip dar membro:${D2} dias:58`] });
    await mudar(dela, 'PAGO', 'CANCELADO', em(2));
    expect(await cargos(em(2))).toEqual([[D1, em(60).getTime()]]);
  });
});
