import { and, eq, exists, inArray, isNotNull, isNull, ne, not, or, sql, type SQL } from 'drizzle-orm';
import { buscarConta, type Conta } from '@/lib/conta';
import type { Banco } from '@/lib/db';
import { account, pedido, pedidoItem, session, tarefaDoBot, user } from '@/lib/db/esquema';
import { pedirAoBot } from '@/lib/fila-do-bot';
import { comprasDeVip, vipNoDiscord } from '@/lib/pedidos';
import { calcularVip } from '@/lib/vip';

/**
 * Uma conta de e-mail acabou de ser ligada ao Discord, e os pedidos dela passam a ter dono lá.
 * O cargo de um VIP que já estava pago não sai sozinho: a equipe pode ter dado à mão, e a outra pessoa.
 * Fica uma tarefa parada, que explica isso no painel e pode ser liberada.
 */
export async function aoLigarDiscord(db: Banco, usuarioId: string, discordId: string, agora = new Date()): Promise<void> {
  await db.transaction(async (tx) => {
    const mudou = await tx
      .update(pedido)
      // Nos pedidos em aberto, o nick de verdade entra logo depois. Nos encerrados, fica claro que ele foi só escrito.
      .set({ discordId, discordNick: sql`case when ${pedido.situacao} in ('ENTREGUE', 'CANCELADO') then ${pedido.discordNick} || ' (escrito pela pessoa)' else ${pedido.discordNick} end` })
      .where(and(eq(pedido.usuarioId, usuarioId), isNull(pedido.discordId)))
      .returning({ id: pedido.id });
    if (!mudou.length || !(await vipNoDiscord(tx, usuarioId, discordId, agora))?.ativo) return;
    const comVip = await tx
      .select({ id: pedido.id })
      .from(pedido)
      .innerJoin(pedidoItem, eq(pedidoItem.pedidoId, pedido.id))
      .where(and(inArray(pedido.id, mudou.map((p) => p.id)), inArray(pedido.situacao, ['PAGO', 'ENTREGUE']), isNotNull(pedidoItem.vipNivel)));
    if (!comVip.length) return;
    // O que ficou na fila era para um Discord que já não está nesta conta.
    await tx.delete(tarefaDoBot).where(and(eq(tarefaDoBot.tipo, 'VIP'), inArray(tarefaDoBot.pedidoId, comVip.map((p) => p.id))));
    await tx.insert(tarefaDoBot).values(comVip.map((p) => ({ tipo: 'VIP' as const, pedidoId: p.id, situacao: 'FALHOU' as const, erro: 'ligouDepois', criadoEm: agora, tentarEm: agora })));
  });
}

/** O nick de agora ajuda a equipe a achar a pessoa no ticket. Pedido encerrado, ou de um Discord anterior, fica como estava. */
export async function atualizarNickNosPedidos(db: Banco, usuarioId: string, nick: string): Promise<void> {
  const atual = db.select({ id: account.accountId }).from(account).where(and(eq(account.userId, usuarioId), eq(account.providerId, 'discord')));
  await db
    .update(pedido)
    .set({ discordNick: nick })
    .where(and(eq(pedido.usuarioId, usuarioId), inArray(pedido.discordId, atual), inArray(pedido.situacao, ['AGUARDANDO', 'PAGO']), ne(pedido.discordNick, nick)));
}

/**
 * Só para quem tem senha, senão a pessoa ficaria sem como entrar. As outras entradas acabam, porque podem ser de quem ligou o Discord errado.
 * A marca de equipe é dada pelo Discord, então sai com ele.
 */
export async function desligarDiscord(db: Banco, usuarioId: string, sessaoId: string): Promise<boolean> {
  return db.transaction(async (tx) => {
    const temSenha = await tx.$count(account, and(eq(account.userId, usuarioId), eq(account.providerId, 'credential')));
    if (!temSenha) return false;
    await tx.delete(account).where(and(eq(account.userId, usuarioId), eq(account.providerId, 'discord')));
    await tx.update(user).set({ equipe: false }).where(eq(user.id, usuarioId));
    const comTarefa = (onde: SQL) => exists(tx.select({ um: sql`1` }).from(tarefaDoBot).where(and(eq(tarefaDoBot.pedidoId, pedido.id), eq(tarefaDoBot.tipo, 'VIP'), onde)));
    const comVip = exists(tx.select({ um: sql`1` }).from(pedidoItem).where(and(eq(pedidoItem.pedidoId, pedido.id), isNotNull(pedidoItem.vipNivel))));
    // Um VIP que já pode ter virado cargo, pelo bot ou à mão, continua com este Discord no pedido. Sem isso, ninguém saberia de quem tirar.
    const intocada = and(eq(tarefaDoBot.situacao, 'PENDENTE'), eq(tarefaDoBot.tentativas, 0))!;
    await tx
      .update(pedido)
      .set({ discordId: null })
      .where(
        and(
          eq(pedido.usuarioId, usuarioId),
          or(
            eq(pedido.situacao, 'AGUARDANDO'),
            and(eq(pedido.situacao, 'PAGO'), not(comVip)),
            and(inArray(pedido.situacao, ['PAGO', 'ENTREGUE']), comTarefa(intocada), not(comTarefa(not(intocada)))),
          ),
        ),
      );
    await tx.delete(session).where(and(eq(session.userId, usuarioId), ne(session.id, sessaoId)));
    return true;
  });
}

export type TrocaDeDiscord = {
  antigo: { id: string; nick: string };
  /** Os pedidos de VIP que ainda estão no Discord antigo. */
  pedidos: string[];
  /** Deixam cada Discord com o cargo certo. Os do antigo são sempre da equipe; os do novo, só quando o bot não está ligado. */
  comandos: { antigo: string[]; novo: string[] };
};

/** Quando a conta mudou de Discord e os dias de VIP que ainda valem ficaram no anterior. */
export async function trocaDeDiscord(db: Banco, { id: usuarioId, discordId: novo }: Pick<Conta, 'id' | 'discordId'>, agora = new Date()): Promise<TrocaDeDiscord | null> {
  if (!novo) return null;
  const compras = await comprasDeVip(db, { usuarioId });
  const vipDe = (discordId: string | null) => calcularVip(compras.filter((c) => c.discordId === discordId), agora);
  const outras = compras.filter((c) => c.discordId && c.discordId !== novo);
  if (!outras.length) return null;
  // O cargo do antigo pode já ter vencido e os dias somados na renovação ainda faltarem no novo.
  const total = calcularVip(compras, agora);
  const faltaSomar = !!total?.ativo && total.venceEm.getTime() > (vipDe(novo)?.venceEm.getTime() ?? 0);
  const antiga = outras.find((c) => vipDe(c.discordId)?.ativo) ?? (faltaSomar ? outras.at(-1) : undefined);
  if (!antiga) return null;
  const antigo = antiga.discordId!;

  // No bot, `/vip dar` soma os dias de quem já é VIP. Por isso ele vem sempre depois de tirar.
  const dar = (discordId: string, dias: number) => `/vip dar membro:${discordId} dias:${Math.max(1, dias)}`;
  const tirar = (discordId: string) => `/vip tirar membro:${discordId}`;
  // O antigo pode ter um VIP próprio, pago em outra conta do site.
  const [doAntigo, doNovo] = [await comprasDeVip(db, { discordId: antigo }), await comprasDeVip(db, { discordId: novo })];
  const sobra = calcularVip(doAntigo.filter((c) => c.usuarioId !== usuarioId), agora);
  const depois = calcularVip([...compras, ...doNovo.filter((c) => c.usuarioId !== usuarioId)], agora);
  return {
    antigo: { id: antigo, nick: antiga.discordNick },
    pedidos: outras.filter((c) => c.discordId === antigo).map((c) => c.pedidoId),
    comandos: {
      antigo: [tirar(antigo), ...(sobra?.ativo ? [dar(antigo, sobra.faltam)] : [])],
      novo: depois?.ativo ? [...(calcularVip(doNovo, agora)?.ativo ? [tirar(novo)] : []), dar(novo, depois.faltam)] : [],
    },
  };
}

/** Passa os pedidos de VIP para o Discord de agora. `pedidoId` é o que a equipe está vendo, e nele aparece o que o bot fizer. */
export async function passarVip(db: Banco, pedidoId: string, comBot: boolean, agora = new Date()): Promise<boolean> {
  return db.transaction(async (tx) => {
    const [visto] = await tx.select({ usuarioId: pedido.usuarioId }).from(pedido).where(eq(pedido.id, pedidoId));
    const conta = visto && (await buscarConta(tx, visto.usuarioId));
    const troca = conta && (await trocaDeDiscord(tx, conta, agora));
    if (!troca) return false;
    await tx.update(pedido).set({ discordId: conta.discordId, discordNick: conta.nick }).where(inArray(pedido.id, troca.pedidos));
    if (comBot) {
      const [doNovo] = await tx.select({ id: pedido.id }).from(pedido).where(and(eq(pedido.id, pedidoId), eq(pedido.discordId, conta.discordId!)));
      await pedirAoBot(tx, 'VIP', doNovo?.id ?? troca.pedidos.at(-1)!, agora);
      return true;
    }
    // Sem esta marca, o painel trataria o pedido como recém-pago e mandaria dar mais 30 dias.
    await tx.delete(tarefaDoBot).where(and(eq(tarefaDoBot.tipo, 'VIP'), inArray(tarefaDoBot.pedidoId, troca.pedidos), ne(tarefaDoBot.situacao, 'FEITA')));
    await tx.insert(tarefaDoBot).values(troca.pedidos.map((id) => ({ tipo: 'VIP' as const, pedidoId: id, situacao: 'FALHOU' as const, erro: 'passadoAMao', criadoEm: agora, tentarEm: agora })));
    return true;
  });
}
