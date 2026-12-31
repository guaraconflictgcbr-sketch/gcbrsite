import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import { buscarConta, type Conta } from '@/lib/conta';
import type { Banco } from '@/lib/db';
import * as esquema from '@/lib/db/esquema';

/** Um Postgres em memória, com as mesmas migrações do servidor. */
export async function bancoDeTeste(): Promise<Banco> {
  const db = drizzle(new PGlite(), { schema: esquema });
  await migrate(db, { migrationsFolder: 'drizzle' });
  return db;
}

/** Tem o formato certo e não é de ninguém. */
export const ID_DO_JOGO = '0f3c9a7e-5b21-4d68-9e04-7ac1d2b38f56';

let numero = 0;

/** Com `discordId: null`, é uma conta de e-mail que ainda não foi ligada ao Discord. */
export async function novaConta(db: Banco, dados: Partial<Conta> = {}): Promise<Conta> {
  numero += 1;
  const id = dados.id ?? `conta-${numero}`;
  const discordId = dados.discordId === undefined ? String(100000000000000000n + BigInt(numero)) : dados.discordId;
  await db.insert(esquema.user).values({
    id,
    name: dados.nick ?? `jogador${numero}`,
    email: dados.email ?? (discordId ? `${discordId}@discord.invalid` : `conta${numero}@exemplo.com`),
    nickJogo: dados.nickJogo ?? null,
    idJogo: dados.idJogo ?? null,
    equipe: dados.equipe ?? false,
  });
  if (discordId) await db.insert(esquema.account).values({ id: `acesso-${id}`, accountId: discordId, providerId: 'discord', userId: id });
  return (await buscarConta(db, id))!;
}
