import { connection } from 'next/server';
import { ambiente } from '@/lib/ambiente';
import { buscarTarefas, concluirTarefa, marcarVisto, segredoConfere } from '@/lib/bot';
import { banco } from '@/lib/db';

/** Sem segredo configurado, ou com o segredo errado, é como se este endereço não existisse. */
function autorizado(pedido: Request): boolean {
  const { BOT_SEGREDO } = ambiente();
  return !!BOT_SEGREDO && segredoConfere(pedido.headers.get('authorization'), BOT_SEGREDO);
}
const nada = () => new Response(null, { status: 404 });

export async function GET(pedido: Request) {
  await connection();
  if (!autorizado(pedido)) return nada();
  const db = banco();
  await marcarVisto(db);
  return Response.json({ tarefas: await buscarTarefas(db, ambiente().SITE_URL) }, { headers: { 'cache-control': 'no-store' } });
}

export async function POST(pedido: Request) {
  if (!autorizado(pedido)) return nada();
  const dados: unknown = await pedido.json().catch(() => null);
  return new Response(null, { status: (await concluirTarefa(banco(), dados)) ? 204 : 400 });
}
