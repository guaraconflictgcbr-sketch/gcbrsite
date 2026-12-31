import { and, eq } from 'drizzle-orm';
import type { Banco } from '@/lib/db';
import { account, user } from '@/lib/db/esquema';
import { lerIdDoJogo } from '@/lib/id-do-jogo';

export type Conta = { id: string; nick: string; imagem: string | null; nickJogo: string | null; idJogo: string | null; equipe: boolean; /** null: a conta é de e-mail e ainda não foi ligada ao Discord. */ discordId: string | null; /** null: a conta foi criada pelo Discord. */ email: string | null };

/** Domínio que não existe, usado no lugar do e-mail de quem entra só pelo Discord. */
export const SEM_EMAIL = '@discord.invalid';

/** Lê a conta direto do banco, para que a marca de equipe retirada valha no próximo acesso. */
export async function buscarConta(db: Banco, usuarioId: string): Promise<Conta | null> {
  const [linha] = await db
    .select({
      id: user.id,
      nick: user.name,
      imagem: user.image,
      nickJogo: user.nickJogo,
      idJogo: user.idJogo,
      equipe: user.equipe,
      discordId: account.accountId,
      email: user.email,
    })
    .from(user)
    .leftJoin(account, and(eq(account.userId, user.id), eq(account.providerId, 'discord')))
    .where(eq(user.id, usuarioId));
  return linha ? { ...linha, email: linha.email.endsWith(SEM_EMAIL) ? null : linha.email } : null;
}

export const LIMITE_NICK = 40;

export type DadosDoJogo = { ok: true; nick: string; id: string } | { ok: false; erros: { nick?: string; id?: string } };

/** Só os dados do jogo podem ser mudados pelo site. O resto vem do Discord ou de quem administra o servidor. O ID pode ficar vazio. */
export async function salvarDadosDoJogo(db: Banco, usuarioId: string, dados: { nick: unknown; id: unknown }): Promise<DadosDoJogo> {
  const nick = typeof dados.nick === 'string' ? dados.nick.trim() : '';
  const vazio = typeof dados.id !== 'string' || !dados.id.trim();
  const lido = vazio ? null : lerIdDoJogo(dados.id);
  const erros: { nick?: string; id?: string } = {};
  if (!nick) erros.nick = 'Escreva o seu nick no jogo.';
  else if (nick.length > LIMITE_NICK) erros.nick = `O nick pode ter até ${LIMITE_NICK} letras.`;
  if (lido?.ok === false) erros.id = lido.erro;
  if (erros.nick || erros.id) return { ok: false, erros };
  const id = lido?.ok ? lido.id : null;
  await db.update(user).set({ nickJogo: nick, idJogo: id, updatedAt: new Date() }).where(eq(user.id, usuarioId));
  return { ok: true, nick, id: id ?? '' };
}
