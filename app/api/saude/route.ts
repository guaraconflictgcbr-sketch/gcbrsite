import { sql } from 'drizzle-orm';
import { connection } from 'next/server';
import { banco } from '@/lib/db';

/** Usada na publicação para saber se a versão nova subiu e alcança o banco. */
export async function GET() {
  await connection();
  try {
    await banco().execute(sql`select 1`);
    return Response.json({ ok: true });
  } catch {
    return Response.json({ ok: false }, { status: 503 });
  }
}
