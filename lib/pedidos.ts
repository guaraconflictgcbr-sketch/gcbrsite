import { and, asc, desc, eq, ilike, inArray, isNotNull, or, sql } from 'drizzle-orm';
import { z } from 'zod';
import { MAXIMO_POR_ITEM, produto, type Produto } from '@/content/produtos';
import { problemaDoApelido } from '@/lib/apelido';
import { pedirAoBot } from '@/lib/fila-do-bot';
import { lerIdDoJogo } from '@/lib/id-do-jogo';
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
  idJogo: z.unknown().transform((valor, ctx) => {
    const lido = lerIdDoJogo(valor);
    if (lido.ok) return lido.id;
    ctx.addIssue({ code: 'custom', message: lido.erro });
    return z.NEVER;
  }),
  aceitaTroca: z.boolean(),
});

/** Só quem não ligou o Discord à conta escreve o nick. Dos outros, ele vem da conta. */
const nickEscrito = z.object({ discordNick: z.string().trim().transform((nick) => nick.replace(/^@+/, '')).refine((nick) => !problemaDoApelido(nick), 'Escreva o seu nick no Discord, com 2 a 32 letras.') });

const camposDoPedido = ['nomeReal', 'nickJogo', 'idJogo', 'discordNick'] as const;
export type CamposDoPedido = Partial<Record<(typeof camposDoPedido)[number], string>>;

export type ErroDoPedido =
  | { tipo: 'campos'; campos: CamposDoPedido }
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
  const nick = conta.discordId ? null : nickEscrito.safeParse(dados);
  if (!lido.success || nick?.success === false) {
    const campos: CamposDoPedido = {};
    for (const { path, message } of [...(lido.error?.issues ?? []), ...(nick?.error?.issues ?? [])]) {
      const campo = camposDoPedido.find((c) => c === path[0]);
      if (!campo) return recusa({ tipo: 'invalido' });
      campos[campo] ??= message;
    }
    return recusa({ tipo: 'campos', campos });
  }
  const { chave, itens, nomeReal, nickJogo, idJogo, aceitaTroca } = lido.data;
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
        idJogo,
        discordId: conta.discordId,
        discordNick: nick?.data.discordNick ?? conta.nick,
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
    // O ID vale sempre o último, porque é aqui que a pessoa corrige um que digitou errado.
    await tx.update(user).set({ idJogo, ...(conta.nickJogo ? {} : { nickJogo }) }).where(eq(user.id, conta.id));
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
      or(ilike(pedido.discordNick, contem), ilike(pedido.nickJogo, contem), ilike(pedido.idJogo, contem), pedaco.length >= 3 ? ilike(pedido.referencia, `%${pedaco}%`) : undefined),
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

/** As compras pagas de uma conta ou, com `discordId`, as pagas com aquele Discord em qualquer conta. */
export async function comprasDeVip(db: Banco, de: { usuarioId: string } | { discordId: string }) {
  const linhas = await db
    .select({ pedidoId: pedido.id, usuarioId: pedido.usuarioId, nivel: pedidoItem.vipNivel, pagoEm: pedido.pagoEm, discordId: pedido.discordId, discordNick: pedido.discordNick })
    .from(pedido)
    .innerJoin(pedidoItem, eq(pedidoItem.pedidoId, pedido.id))
    .where(and('usuarioId' in de ? eq(pedido.usuarioId, de.usuarioId) : eq(pedido.discordId, de.discordId), inArray(pedido.situacao, ['PAGO', 'ENTREGUE']), isNotNull(pedidoItem.vipNivel)))
    .orderBy(asc(pedido.pagoEm));
  return linhas.flatMap(({ nivel, pagoEm, ...l }) => (nivel && pagoEm ? [{ ...l, nivel, pagoEm }] : []));
}

export const vipDaConta = async (db: Banco, usuarioId: string, agora = new Date()): Promise<Vip | null> =>
  calcularVip(await comprasDeVip(db, { usuarioId }), agora);

/**
 * As compras que viram o cargo de um Discord. Se a conta trocou de Discord, contar o VIP inteiro nos dois daria os mesmos dias a duas pessoas.
 * O mesmo Discord também pode ter compras em duas contas do site. Sem Discord ligado, valem as da conta que também não têm.
 */
const comprasDoCargo = async (db: Banco, usuarioId: string, discordId: string | null) =>
  discordId ? comprasDeVip(db, { discordId }) : (await comprasDeVip(db, { usuarioId })).filter((c) => !c.discordId);

export const vipNoDiscord = async (db: Banco, usuarioId: string, discordId: string | null, agora = new Date()): Promise<Vip | null> =>
  calcularVip(await comprasDoCargo(db, usuarioId, discordId), agora);

/**
 * Comandos do bot que deixam o Discord igual ao site depois de confirmar ou cancelar um VIP.
 * No bot, `/vip dar` soma os dias de quem já é VIP. Por isso a troca de nível tira antes de dar.
 * Sem o Discord ligado, o comando sai sem a pessoa: o nick é só o que ela escreveu e pode ser o de outra.
 */
export async function comandosDoBot(db: Banco, p: Pedido, agora = new Date(), jaPedido = false): Promise<string[]> {
  const nivel = p.itens.find((i) => i.vipNivel)?.vipNivel;
  if (!nivel || !p.pagoEm) return [];
  const membro = p.discordId ? ` membro:${p.discordId}` : '';
  const tirar = `/vip tirar${membro}`;
  const dar = (dias: number) => `/vip dar${membro} dias:${dias}`;
  // Se o bot já foi chamado, ele pode ter dado o VIP. Recomeçar do que o site calcula evita somar os dias duas vezes.
  if (p.situacao === 'CANCELADO' || jaPedido) {
    const resta = await vipNoDiscord(db, p.usuarioId, p.discordId, agora);
    if (resta?.ativo) return [tirar, dar(Math.max(1, resta.faltam))];
    return p.situacao === 'CANCELADO' ? [tirar] : [];
  }
  const pago = p.pagoEm;
  const antes = calcularVip((await comprasDoCargo(db, p.usuarioId, p.discordId)).filter((c) => c.pedidoId !== p.id && c.pagoEm < pago), pago);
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
          .returning({ id: pedido.id, discordId: pedido.discordId })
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
    // Sem o Discord ligado, o bot não sabe de quem se trata. A equipe resolve pelo ticket.
    if (mudanca.comBot && mudou.discordId && (para === 'PAGO' || de === 'PAGO')) {
      const temVip = await tx.$count(pedidoItem, and(eq(pedidoItem.pedidoId, mudou.id), isNotNull(pedidoItem.vipNivel)));
      if (temVip && para !== 'ENTREGUE') await pedirAoBot(tx, 'VIP', mudou.id, agora);
      if (para === 'PAGO') await pedirAoBot(tx, 'PAGAMENTO', mudou.id, agora);
    }
    return { ok: true };
  });
}
