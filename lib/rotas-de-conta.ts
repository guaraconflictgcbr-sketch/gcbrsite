import type { criarAuth } from '@/lib/auth';
import { registrar } from '@/lib/registro';

/** Só o que o site usa. A biblioteca traz outras rotas, como a de mudar o próprio nome, que não devem existir aqui. */
const DISCORD = new Set(['sign-in/social', 'callback/discord', 'link-social']);
const EMAIL = new Set(['sign-in/email', 'sign-up/email', 'confirmar-email', 'request-password-reset', 'reset-password']);

/**
 * Repassa o pedido à biblioteca e esconde o que a resposta dela contaria sobre a conta de outra pessoa:
 * um cadastro responde igual com e-mail novo ou repetido, e uma conta ainda não confirmada responde como senha errada.
 */
export async function atenderConta(auth: ReturnType<typeof criarAuth>, comEmail: boolean, rota: string, pedido: Request): Promise<Response> {
  if (!DISCORD.has(rota) && !(comEmail && EMAIL.has(rota))) return new Response(null, { status: 404 });
  let r: Response;
  try {
    r = await auth.handler(pedido);
  } catch (erro) {
    registrar(`${rota} falhou`, [erro]);
    return new Response(null, { status: 500 });
  }
  // 422: outro cadastro com o mesmo e-mail chegou junto e foi gravado antes. Só acontece com e-mail livre, então também contaria.
  if (rota === 'sign-up/email' && (r.ok || r.status === 422)) return Response.json({ ok: true });
  if (rota === 'sign-in/email' && (r.status === 401 || r.status === 403)) {
    const { code } = (await r.clone().json().catch(() => ({}))) as { code?: string };
    if (code === 'EMAIL_NOT_VERIFIED' || code === 'INVALID_EMAIL_OR_PASSWORD') return Response.json({ code: 'INVALID_EMAIL_OR_PASSWORD' }, { status: 401 });
  }
  return r;
}
