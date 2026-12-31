import { and, eq } from 'drizzle-orm';
import type { Banco } from '@/lib/db';
import { account, user } from '@/lib/db/esquema';

export type Conta = { id: string; nick: string; imagem: string | null; nickJogo: string | null; equipe: boolean; discordId: string };

/** Lê a conta direto do banco, para que a marca de equipe retirada valha no próximo acesso. */
export async function buscarConta(db: Banco, usuarioId: string): Promise<Conta | null> {
  const [linha] = await db
    .select({
      id: user.id,
      nick: user.name,
      imagem: user.image,
      nickJogo: user.nickJogo,
      equipe: user.equipe,
      discordId: account.accountId,
    })
    .from(user)
    .innerJoin(account, and(eq(account.userId, user.id), eq(account.providerId, 'discord')))
    .where(eq(user.id, usuarioId));
  return linha ?? null;
}

export const LIMITE_NICK = 40;

/** Só o nick no jogo pode ser mudado pelo site. O resto vem do Discord ou de quem administra o servidor. */
export async function salvarNickJogo(db: Banco, usuarioId: string, valor: unknown): Promise<{ ok: true; nick: string } | { ok: false; erro: string }> {
  const nick = typeof valor === 'string' ? valor.trim() : '';
  if (!nick) return { ok: false, erro: 'Escreva o seu nick no jogo.' };
  if (nick.length > LIMITE_NICK) return { ok: false, erro: `O nick pode ter até ${LIMITE_NICK} letras.` };
  await db.update(user).set({ nickJogo: nick, updatedAt: new Date() }).where(eq(user.id, usuarioId));
  return { ok: true, nick };
}
