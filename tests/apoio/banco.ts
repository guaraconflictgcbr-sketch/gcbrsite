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

let numero = 0;

export async function novaConta(db: Banco, dados: Partial<Conta> = {}): Promise<Conta> {
  numero += 1;
  const id = dados.id ?? `conta-${numero}`;
  const discordId = dados.discordId ?? String(100000000000000000n + BigInt(numero));
  await db.insert(esquema.user).values({
    id,
    name: dados.nick ?? `jogador${numero}`,
    email: `${discordId}@discord.invalid`,
    nickJogo: dados.nickJogo ?? null,
    equipe: dados.equipe ?? false,
  });
  await db.insert(esquema.account).values({ id: `acesso-${id}`, accountId: discordId, providerId: 'discord', userId: id });
  return (await buscarConta(db, id))!;
}
