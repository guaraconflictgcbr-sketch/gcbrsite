import { and, asc, desc, eq, ilike, inArray, isNotNull, or, sql } from 'drizzle-orm';
import { z } from 'zod';
import { MAXIMO_POR_ITEM, produto, type Produto } from '@/content/produtos';
import { pedirAoBot } from '@/lib/fila-do-bot';
import type { Conta } from '@/lib/conta';
import type { Banco } from '@/lib/db';
import { pedido, pedidoEvento, pedidoItem, user, type Situacao } from '@/lib/db/esquema';
import { lerReferencia, novaReferencia } from '@/lib/referencia';
import { calcularVip, type Vip } from '@/lib/vip';

export const LIMITE_EM_ABERTO = 5;

const texto = (falta: string, limite: number) => z.string().trim().min(1, falta).max(limite, `Use até ${limite} letras.`);

const entrada = z.object({
  chave: z.uuid(),
  itens: z.array(z.object({ id: z.string().max(40), quantidade: z.int().min(1).max(MAXIMO_POR_ITEM) })).max(20),
  nomeReal: texto('Escreva o seu nome real, como está no banco.', 80),
  nickJogo: texto('Escreva o seu nick no jogo.', 40),
  aceitaTroca: z.boolean(),
});

export type ErroDoPedido =
  | { tipo: 'campos'; campos: { nomeReal?: string; nickJogo?: string } }
  | { tipo: 'invalido' }
  | { tipo: 'vazio' }
  | { tipo: 'indisponivel'; ids: string[] }
  | { tipo: 'limite' }
  | { tipo: 'troca'; nivel: number; faltam: number };

export type ResultadoDoPedido = { ok: true; referencia: string } | { ok: false; erro: ErroDoPedido };

const recusa = (erro: ErroDoPedido): ResultadoDoPedido => ({ ok: false, erro });

/** Cria o pedido com nomes e preços do catálogo. O que o navegador disser sobre preço é ignorado. */
export async function criarPedido(db: Banco, conta: Conta, dados: unknown, agora = new Date()): Promise<ResultadoDoPedido> {
  const lido = entrada.safeParse(dados);
  if (!lido.success) {
    const campos: { nomeReal?: string; nickJogo?: string } = {};
    for (const { path, message } of lido.error.issues) {
      if (path[0] === 'nomeReal' || path[0] === 'nickJogo') campos[path[0]] ??= message;
      else return recusa({ tipo: 'invalido' });
    }
    return recusa({ tipo: 'campos', campos });
  }
  const { chave, itens, nomeReal, nickJogo, aceitaTroca } = lido.data;
  if (!itens.length) return recusa({ tipo: 'vazio' });

  const linhas: { produto: Produto; quantidade: number }[] = [];
  const indisponiveis: string[] = [];
  for (const item of itens) {
    const encontrado = produto(item.id);
    if (encontrado) linhas.push({ produto: encontrado, quantidade: item.quantidade });
    else indisponiveis.push(item.id);
  }
  if (indisponiveis.length) return recusa({ tipo: 'indisponivel', ids: indisponiveis });

  const vips = linhas.filter((l) => l.produto.tipo === 'vip');
  const repetido = new Set(linhas.map((l) => l.produto.id)).size < linhas.length;
  if (repetido || vips.length > 1 || vips.some((l) => l.quantidade !== 1)) return recusa({ tipo: 'invalido' });

  return db.transaction(async (tx): Promise<ResultadoDoPedido> => {
    // Trava a conta para que pedidos simultâneos dela passem um de cada vez.
    await tx.select({ id: user.id }).from(user).where(eq(user.id, conta.id)).for('update');

    const [mesmo] = await tx
      .select({ referencia: pedido.referencia })
      .from(pedido)
      .where(and(eq(pedido.usuarioId, conta.id), eq(pedido.chave, chave)));
    if (mesmo) return { ok: true, referencia: mesmo.referencia };

    const abertos = await tx.$count(pedido, and(eq(pedido.usuarioId, conta.id), eq(pedido.situacao, 'AGUARDANDO')));
    if (abertos >= LIMITE_EM_ABERTO) return recusa({ tipo: 'limite' });

    const novoVip = vips[0]?.produto;
    if (novoVip?.tipo === 'vip' && !aceitaTroca) {
      const atual = await vipDaConta(tx, conta.id, agora);
      if (atual?.ativo && atual.nivel !== novoVip.nivel) return recusa({ tipo: 'troca', nivel: atual.nivel, faltam: atual.faltam });
    }

    const referencia = novaReferencia();
    const [criado] = await tx
      .insert(pedido)
      .values({
        referencia,
        chave,
        usuarioId: conta.id,
        totalCentavos: linhas.reduce((soma, l) => soma + l.produto.precoCentavos * l.quantidade, 0),
        nomeReal,
        nickJogo,
        discordId: conta.discordId,
        discordNick: conta.nick,
        criadoEm: agora,
      })
      .returning({ id: pedido.id });
    await tx.insert(pedidoItem).values(
      linhas.map(({ produto: p, quantidade }, ordem) => ({
        pedidoId: criado!.id,
        ordem,
        produtoId: p.id,
        nome: p.nome,
        precoCentavos: p.precoCentavos,
        quantidade,
        vipNivel: p.tipo === 'vip' ? p.nivel : null,
      })),
    );
    if (!conta.nickJogo) await tx.update(user).set({ nickJogo }).where(eq(user.id, conta.id));
    return { ok: true, referencia };
  });
}

// Leitura

export type Pedido = typeof pedido.$inferSelect & { itens: (typeof pedidoItem.$inferSelect)[] };
export type Evento = typeof pedidoEvento.$inferSelect;

async function comItens(db: Banco, pedidos: (typeof pedido.$inferSelect)[]): Promise<Pedido[]> {
  if (!pedidos.length) return [];
  const itens = await db
    .select()
    .from(pedidoItem)
    .where(inArray(pedidoItem.pedidoId, pedidos.map((p) => p.id)))
    .orderBy(asc(pedidoItem.ordem));
  return pedidos.map((p) => ({ ...p, itens: itens.filter((i) => i.pedidoId === p.id) }));
}

export async function pedidosDaConta(db: Banco, usuarioId: string): Promise<Pedido[]> {
  return comItens(db, await db.select().from(pedido).where(eq(pedido.usuarioId, usuarioId)).orderBy(desc(pedido.criadoEm)));
}

/** Com `usuarioId`, só encontra o pedido se ele for dessa conta. */
export async function buscarPedido(db: Banco, referencia: string, usuarioId?: string): Promise<Pedido | null> {
  const ref = lerReferencia(referencia);
  if (!ref) return null;
  const dono = usuarioId === undefined ? undefined : eq(pedido.usuarioId, usuarioId);
  const [achado] = await comItens(db, await db.select().from(pedido).where(and(eq(pedido.referencia, ref), dono)));
  return achado ?? null;
}

export const eventosDoPedido = (db: Banco, pedidoId: string): Promise<Evento[]> =>
  db.select().from(pedidoEvento).where(eq(pedidoEvento.pedidoId, pedidoId)).orderBy(asc(pedidoEvento.criadoEm));

export const LIMITE_DA_LISTA = 100;

/** Pedidos do painel. Quem espera pagamento há mais tempo vem primeiro; o resto, do mais novo para o mais antigo. */
export async function listarPedidos(db: Banco, filtro: { situacao?: Situacao; busca?: string }): Promise<Pedido[]> {
  const busca = filtro.busca?.trim();
  const condicoes = [filtro.situacao && eq(pedido.situacao, filtro.situacao)];
  if (busca) {
    const contem = `%${busca.replace(/[\\%_]/g, '\\$&')}%`;
    const pedaco = busca.toUpperCase().replace(/[^A-Z0-9]/g, '');
    condicoes.push(
      or(ilike(pedido.discordNick, contem), ilike(pedido.nickJogo, contem), pedaco.length >= 3 ? ilike(pedido.referencia, `%${pedaco}%`) : undefined),
    );
  }
  const ordem = filtro.situacao === 'AGUARDANDO' ? asc(pedido.criadoEm) : desc(pedido.criadoEm);
  return comItens(db, await db.select().from(pedido).where(and(...condicoes.filter((c) => !!c))).orderBy(ordem).limit(LIMITE_DA_LISTA));
}

export async function contarPorSituacao(db: Banco): Promise<Record<Situacao, number>> {
  const linhas = await db.select({ situacao: pedido.situacao, total: sql<number>`count(*)::int` }).from(pedido).groupBy(pedido.situacao);
  const contagem: Record<Situacao, number> = { AGUARDANDO: 0, PAGO: 0, ENTREGUE: 0, CANCELADO: 0 };
  for (const l of linhas) contagem[l.situacao] = l.total;
  return contagem;
}

// VIP

async function comprasDeVip(db: Banco, usuarioId: string) {
  const linhas = await db
    .select({ pedidoId: pedido.id, nivel: pedidoItem.vipNivel, pagoEm: pedido.pagoEm })
    .from(pedido)
    .innerJoin(pedidoItem, eq(pedidoItem.pedidoId, pedido.id))
    .where(and(eq(pedido.usuarioId, usuarioId), inArray(pedido.situacao, ['PAGO', 'ENTREGUE']), isNotNull(pedidoItem.vipNivel)));
  return linhas.flatMap((l) => (l.nivel && l.pagoEm ? [{ pedidoId: l.pedidoId, nivel: l.nivel, pagoEm: l.pagoEm }] : []));
}

export const vipDaConta = async (db: Banco, usuarioId: string, agora = new Date()): Promise<Vip | null> =>
  calcularVip(await comprasDeVip(db, usuarioId), agora);

/**
 * Comandos do bot que deixam o Discord igual ao site depois de confirmar ou cancelar um VIP.
 * No bot, `/vip dar` soma os dias de quem já é VIP. Por isso a troca de nível tira antes de dar.
 */
export async function comandosDoBot(db: Banco, p: Pedido, agora = new Date(), jaPedido = false): Promise<string[]> {
  const nivel = p.itens.find((i) => i.vipNivel)?.vipNivel;
  if (!nivel || !p.pagoEm) return [];
  const tirar = `/vip tirar membro:${p.discordId}`;
  const dar = (dias: number) => `/vip dar membro:${p.discordId} dias:${dias}`;
  // Se o bot já foi chamado, ele pode ter dado o VIP. Recomeçar do que o site calcula evita somar os dias duas vezes.
  if (p.situacao === 'CANCELADO' || jaPedido) {
    const resta = await vipDaConta(db, p.usuarioId, agora);
    if (resta?.ativo) return [tirar, dar(Math.max(1, resta.faltam))];
    return p.situacao === 'CANCELADO' ? [tirar] : [];
  }
  const pago = p.pagoEm;
  const antes = calcularVip((await comprasDeVip(db, p.usuarioId)).filter((c) => c.pedidoId !== p.id && c.pagoEm < pago), pago);
  return antes?.ativo && antes.nivel !== nivel ? [tirar, dar(30)] : [dar(30)];
}

// Mudança de situação

const permitidas: Record<Situacao, Situacao[]> = {
  AGUARDANDO: ['PAGO', 'CANCELADO'],
  PAGO: ['ENTREGUE', 'CANCELADO'],
  ENTREGUE: [],
  CANCELADO: [],
};

export type ResultadoDaMudanca = { ok: true } | { ok: false; erro: 'inexistente' | 'motivo' } | { ok: false; erro: 'situacao'; atual: Situacao };

/**
 * `de` é a situação que a pessoa estava vendo. Se o pedido já mudou, nada acontece.
 * Quem chama precisa ter conferido que o autor é da equipe.
 */
export async function mudarSituacao(
  db: Banco,
  autor: { id: string; nick: string },
  mudanca: { referencia: string; de: Situacao; para: Situacao; motivo?: string; /** Pede ao bot que acerte o cargo e avise o jogador. */ comBot?: boolean },
  agora = new Date(),
): Promise<ResultadoDaMudanca> {
  const { de, para } = mudanca;
  const referencia = lerReferencia(mudanca.referencia);
  const motivo = mudanca.motivo?.trim().slice(0, 300) || null;
  if (!referencia) return { ok: false, erro: 'inexistente' };
  if (para === 'CANCELADO' && !motivo) return { ok: false, erro: 'motivo' };

  return db.transaction(async (tx): Promise<ResultadoDaMudanca> => {
    const datas = { PAGO: { pagoEm: agora }, ENTREGUE: { entregueEm: agora }, CANCELADO: { canceladoEm: agora }, AGUARDANDO: {} }[para];
    const [mudou] = permitidas[de].includes(para)
      ? await tx
          .update(pedido)
          .set({ situacao: para, ...datas })
          .where(and(eq(pedido.referencia, referencia), eq(pedido.situacao, de)))
          .returning({ id: pedido.id })
      : [];
    if (!mudou) {
      const [atual] = await tx.select({ situacao: pedido.situacao }).from(pedido).where(eq(pedido.referencia, referencia));
      return atual ? { ok: false, erro: 'situacao', atual: atual.situacao } : { ok: false, erro: 'inexistente' };
    }
    await tx.insert(pedidoEvento).values({
      pedidoId: mudou.id,
      autorId: autor.id,
      autorNome: autor.nick,
      de,
      para,
      motivo: para === 'CANCELADO' ? motivo : null,
      criadoEm: agora,
    });
    if (mudanca.comBot && (para === 'PAGO' || de === 'PAGO')) {
      const temVip = await tx.$count(pedidoItem, and(eq(pedidoItem.pedidoId, mudou.id), isNotNull(pedidoItem.vipNivel)));
      if (temVip && para !== 'ENTREGUE') await pedirAoBot(tx, 'VIP', mudou.id, agora);
      if (para === 'PAGO') await pedirAoBot(tx, 'PAGAMENTO', mudou.id, agora);
    }
    return { ok: true };
  });
}
