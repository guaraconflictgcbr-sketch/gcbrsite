import { createHash, timingSafeEqual } from 'node:crypto';
import { and, asc, desc, eq, lte } from 'drizzle-orm';
import { z } from 'zod';
import { vipDoNivel } from '@/content/produtos';
import type { Banco } from '@/lib/db';
import { botVisto, novidade, pedido, pedidoItem, tarefaDoBot, type TipoDeTarefa } from '@/lib/db/esquema';
import { mensagemDoTicket } from '@/lib/exibicao';
import { pedirAoBot } from '@/lib/fila-do-bot';
import { vipNoDiscord } from '@/lib/pedidos';
import { mostrarReferencia } from '@/lib/referencia';

// O bot busca tarefas no site e devolve o resultado. Ele nunca recebe conexões, e o site não guarda o token dele.

export type Tarefa = typeof tarefaDoBot.$inferSelect;

export const LIMITE_POR_BUSCA = 10;
export const MAXIMO_DE_TENTATIVAS = 8;
export const LIMITE_DE_TICKETS = 5;
/** Sem notícia do bot por este tempo, as telas voltam a mostrar o jeito manual. */
export const SUMIU_MS = 2 * 60_000;

export const errosDoBot = ['fora', 'config', 'servidor', 'permissao', 'manual', 'privado', 'outro'] as const;
export type ErroDoBot = (typeof errosDoBot)[number];

const resumo = (texto: string) => createHash('sha256').update(texto).digest();

/** Compara o segredo sem revelar, pelo tempo de resposta, quantas letras acertaram. */
export function segredoConfere(cabecalho: string | null, segredo: string): boolean {
  return timingSafeEqual(resumo(cabecalho ?? ''), resumo(`Bearer ${segredo}`));
}

export async function marcarVisto(db: Banco, agora = new Date()): Promise<void> {
  await db.insert(botVisto).values({ id: 1, em: agora }).onConflictDoUpdate({ target: botVisto.id, set: { em: agora } });
}

export async function botAtivo(db: Banco, agora = new Date()): Promise<boolean> {
  const [visto] = await db.select({ em: botVisto.em }).from(botVisto);
  return !!visto && agora.getTime() - visto.em.getTime() < SUMIU_MS;
}

/** Cada novidade é avisada uma vez só. Devolve false se ela já foi ou já está na fila. */
export async function avisarNovidade(db: Banco, novidadeId: string, agora = new Date()): Promise<boolean> {
  const nova = await db.insert(tarefaDoBot).values({ tipo: 'NOVIDADE', novidadeId, criadoEm: agora, tentarEm: agora }).onConflictDoNothing().returning({ id: tarefaDoBot.id });
  return nova.length > 0;
}

export type ResultadoDoTicket = 'pedido' | 'limite' | 'situacao' | 'semDiscord';

/** Quem chama precisa ter conferido que o pedido é da pessoa. */
export async function pedirTicket(db: Banco, pedidoId: string, agora = new Date()): Promise<ResultadoDoTicket> {
  return db.transaction(async (tx): Promise<ResultadoDoTicket> => {
    const [p] = await tx.select({ situacao: pedido.situacao, discordId: pedido.discordId }).from(pedido).where(eq(pedido.id, pedidoId)).for('update');
    if (p && !p.discordId) return 'semDiscord';
    if (p?.situacao !== 'AGUARDANDO' && p?.situacao !== 'PAGO') return 'situacao';
    const feitos = await tx.$count(tarefaDoBot, and(eq(tarefaDoBot.pedidoId, pedidoId), eq(tarefaDoBot.tipo, 'TICKET'), eq(tarefaDoBot.situacao, 'FEITA')));
    if (feitos >= LIMITE_DE_TICKETS) return 'limite';
    await pedirAoBot(tx, 'TICKET', pedidoId, agora);
    return 'pedido';
  });
}

/** A tarefa mais recente de cada tipo para um pedido. */
export async function tarefasDoPedido(db: Banco, pedidoId: string): Promise<Partial<Record<TipoDeTarefa, Tarefa>>> {
  const linhas = await db.select().from(tarefaDoBot).where(eq(tarefaDoBot.pedidoId, pedidoId)).orderBy(asc(tarefaDoBot.criadoEm));
  return Object.fromEntries(linhas.map((t) => [t.tipo, t]));
}

export async function tarefaDaNovidade(db: Banco, novidadeId: string): Promise<Tarefa | null> {
  const [t] = await db.select().from(tarefaDoBot).where(eq(tarefaDoBot.novidadeId, novidadeId)).orderBy(desc(tarefaDoBot.criadoEm)).limit(1);
  return t ?? null;
}

// Lado do bot

export type TarefaParaOBot = { id: string } & (
  | { tipo: 'VIP'; pessoa: string; referencia: string; nivel: string | null; /** Quando o VIP vence, em milissegundos. null: não tem VIP. */ venceEm: number | null }
  | { tipo: 'TICKET'; pessoa: string; referencia: string; mensagem: string }
  | { tipo: 'PAGAMENTO'; pessoa: string; referencia: string; nivel: string | null; venceEm: number | null }
  | { tipo: 'NOVIDADE'; titulo: string; resumo: string; endereco: string }
);

const desistir = (db: Banco, id: string, erro: string) =>
  db.update(tarefaDoBot).set({ situacao: 'FALHOU', erro }).where(and(eq(tarefaDoBot.id, id), eq(tarefaDoBot.situacao, 'PENDENTE')));

/** Os dados saem do banco na hora da busca. Uma tarefa que esperou leva a situação de agora, e não a de quando nasceu. */
export async function buscarTarefas(db: Banco, site: string, agora = new Date()): Promise<TarefaParaOBot[]> {
  const fila = await db
    .select()
    .from(tarefaDoBot)
    .where(and(eq(tarefaDoBot.situacao, 'PENDENTE'), lte(tarefaDoBot.tentarEm, agora)))
    .orderBy(asc(tarefaDoBot.criadoEm), asc(tarefaDoBot.tipo))
    .limit(LIMITE_POR_BUSCA);
  const prontas: TarefaParaOBot[] = [];
  for (const t of fila) {
    if (t.tipo === 'NOVIDADE') {
      const [n] = await db.select().from(novidade).where(eq(novidade.id, t.novidadeId!));
      if (n?.publicada) prontas.push({ id: t.id, tipo: 'NOVIDADE', titulo: n.titulo, resumo: n.resumo, endereco: `${site}/novidades/${n.slug}` });
      else await desistir(db, t.id, 'despublicada');
      continue;
    }
    const [p] = await db.select().from(pedido).where(eq(pedido.id, t.pedidoId!));
    if (!p) continue;
    if (!p.discordId) {
      await desistir(db, t.id, 'semDiscord');
      continue;
    }
    const base = { id: t.id, pessoa: p.discordId, referencia: mostrarReferencia(p.referencia) };
    if (t.tipo === 'TICKET') {
      if (p.situacao !== 'AGUARDANDO' && p.situacao !== 'PAGO') {
        await desistir(db, t.id, 'encerrado');
        continue;
      }
      const itens = await db.select({ nome: pedidoItem.nome, quantidade: pedidoItem.quantidade }).from(pedidoItem).where(eq(pedidoItem.pedidoId, p.id)).orderBy(asc(pedidoItem.ordem));
      prontas.push({ ...base, tipo: 'TICKET', mensagem: mensagemDoTicket({ ...p, itens }) });
      continue;
    }
    if (t.tipo === 'PAGAMENTO' && p.situacao === 'CANCELADO') {
      await desistir(db, t.id, 'encerrado');
      continue;
    }
    const vip = await vipNoDiscord(db, p.usuarioId, p.discordId, agora);
    const nivel = vip?.ativo ? (vipDoNivel(vip.nivel)?.titulo ?? null) : null;
    prontas.push({ ...base, tipo: t.tipo, nivel, venceEm: vip?.ativo ? vip.venceEm.getTime() : null });
  }
  return prontas;
}

const resposta = z.union([
  z.object({ id: z.uuid(), ok: z.literal(true), link: z.string().max(200).regex(/^https:\/\/discord\.com\/channels\/\d+\/\d+(\/\d+)?$/).nullish() }),
  z.object({ id: z.uuid(), ok: z.literal(false), /** Um código que este site ainda não conhece não pode travar a fila. */ erro: z.enum(errosDoBot).catch('outro'), definitivo: z.boolean().default(false) }),
]);

/** Guarda o que o bot respondeu. Resposta de tarefa que já saiu da fila é ignorada. */
export async function concluirTarefa(db: Banco, dados: unknown, agora = new Date()): Promise<boolean> {
  const lido = resposta.safeParse(dados);
  if (!lido.success) return false;
  const r = lido.data;
  const naFila = and(eq(tarefaDoBot.id, r.id), eq(tarefaDoBot.situacao, 'PENDENTE'));
  if (r.ok) {
    await db.update(tarefaDoBot).set({ situacao: 'FEITA', feitaEm: agora, link: r.link ?? null, erro: null }).where(naFila);
    return true;
  }
  const [t] = await db.select({ tentativas: tarefaDoBot.tentativas }).from(tarefaDoBot).where(naFila);
  if (!t) return true;
  const tentativas = t.tentativas + 1;
  const acabou = r.definitivo || tentativas >= MAXIMO_DE_TENTATIVAS;
  await db
    .update(tarefaDoBot)
    .set({ tentativas, erro: r.erro, situacao: acabou ? 'FALHOU' : 'PENDENTE', tentarEm: new Date(agora.getTime() + Math.min(2 ** tentativas, 60) * 60_000) })
    .where(naFila);
  return true;
}
