import { drizzle } from 'drizzle-orm/node-postgres';
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';
import { Pool } from 'pg';
import { ambiente } from '@/lib/ambiente';
import * as esquema from './esquema';

/** Serve tanto para o Postgres do servidor quanto para o banco em memória dos testes. */
export type Banco = PgDatabase<PgQueryResultHKT, typeof esquema>;

const global = globalThis as { guaraBanco?: Banco };

export function banco(): Banco {
  global.guaraBanco ??= drizzle(new Pool({ connectionString: ambiente().DATABASE_URL, max: 5 }), { schema: esquema });
  return global.guaraBanco;
}
