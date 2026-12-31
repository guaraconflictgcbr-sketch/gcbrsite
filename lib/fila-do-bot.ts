import { and, eq, inArray } from 'drizzle-orm';
import type { Banco } from '@/lib/db';
import { tarefaDoBot, type TipoDeTarefa } from '@/lib/db/esquema';

/**
 * Coloca um pedido na fila do bot. Uma tarefa igual que ainda espera é trocada por outra, com identificador novo:
 * se o bot já tinha buscado a antiga, a resposta dela não conta como resposta desta.
 */
export async function pedirAoBot(db: Banco, tipo: Exclude<TipoDeTarefa, 'NOVIDADE'>, pedidoId: string, agora = new Date()): Promise<void> {
  await db.delete(tarefaDoBot).where(and(eq(tarefaDoBot.pedidoId, pedidoId), eq(tarefaDoBot.tipo, tipo), inArray(tarefaDoBot.situacao, ['PENDENTE', 'FALHOU'])));
  await db.insert(tarefaDoBot).values({ tipo, pedidoId, criadoEm: agora, tentarEm: agora }).onConflictDoNothing();
}
