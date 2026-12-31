import { auth } from '@/lib/auth';

/** Só o que o site usa. A biblioteca traz outras rotas, como a de mudar o próprio nome, que não devem existir aqui. */
const LIBERADAS = new Set(['sign-in/social', 'callback/discord', 'sign-out']);

type Contexto = { params: Promise<{ tudo: string[] }> };

async function atender(pedido: Request, { params }: Contexto) {
  const { tudo } = await params;
  if (!LIBERADAS.has(tudo.join('/'))) return new Response(null, { status: 404 });
  return auth().handler(pedido);
}

export { atender as GET, atender as POST };
