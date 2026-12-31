import type { BetterAuthPlugin } from 'better-auth';
import { APIError, createAuthEndpoint } from 'better-auth/api';
import { setSessionCookie } from 'better-auth/cookies';
import { verifyJWT } from 'better-auth/crypto';
import { z } from 'zod';
import { MAXIMO_DA_SENHA } from '@/lib/senha';

/**
 * Confirma o e-mail com o link recebido e a senha do cadastro, e entra na conta.
 * O link sozinho não basta: quem fez o cadastro pode ter usado o e-mail de outra pessoa, e o clique dela valeria a senha dele.
 * Ele só prova quem recebe o e-mail, então vale também depois de um cadastro repetido, com a senha do último.
 */
export const confirmarEmail = {
  id: 'confirmar-email',
  endpoints: {
    confirmarEmail: createAuthEndpoint('/confirmar-email', { method: 'POST', body: z.object({ token: z.string().max(2000), password: z.string().max(MAXIMO_DA_SENHA) }) }, async (ctx) => {
      const { internalAdapter, password, secret } = ctx.context;
      const link = await verifyJWT<{ email?: string; updateTo?: string }>(ctx.body.token, secret);
      const achado = link?.email && !link.updateTo ? await internalAdapter.findUserByEmail(link.email, { includeAccounts: true }) : null;
      if (!achado) throw new APIError('BAD_REQUEST', { code: 'INVALID_TOKEN', message: 'O link venceu ou não vale mais.' });
      const hash = achado.accounts.find((a) => a.providerId === 'credential')?.password;
      if (!hash || !(await password.verify({ hash, password: ctx.body.password }))) throw new APIError('UNAUTHORIZED', { code: 'SENHA_ERRADA', message: 'A senha não é a do cadastro.' });
      if (!achado.user.emailVerified) await internalAdapter.updateUser(achado.user.id, { emailVerified: true });
      const session = await internalAdapter.createSession(achado.user.id);
      await setSessionCookie(ctx, { session, user: { ...achado.user, emailVerified: true } });
      return ctx.json({ ok: true });
    }),
  },
} satisfies BetterAuthPlugin;
