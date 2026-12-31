import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { APIError, createAuthMiddleware } from 'better-auth/api';
import { betterAuth } from 'better-auth';
import { and, eq, lt, notExists, sql, type SQL } from 'drizzle-orm';
import { ambiente, emailLigado, type Ambiente } from '@/lib/ambiente';
import { problemaDoApelido } from '@/lib/apelido';
import { caminhoInterno } from '@/lib/caminho';
import { cartaDeConfirmacao, cartaDeContaExistente, cartaDeDiscordLigado, cartaDeSenha } from '@/lib/cartas';
import { confirmarEmail } from '@/lib/confirmar-email';
import { SEM_EMAIL } from '@/lib/conta';
import { banco, type Banco } from '@/lib/db';
import * as esquema from '@/lib/db/esquema';
import { comLimite, criarCarteiro, type Mandar } from '@/lib/email';
import { aoLigarDiscord, atualizarNickNosPedidos } from '@/lib/ligar-discord';
import { registrar } from '@/lib/registro';
import { MAXIMO_DA_SENHA, MINIMO_DA_SENHA, problemaDaSenha } from '@/lib/senha';

const HORA = 60 * 60;
const DIA = 24 * HORA;
const { account, pedido, user, verification } = esquema;

/** Os códigos de acesso do Discord só servem para ler a identidade na entrada. Não ficam guardados. */
const semTokens = {
  accessToken: null,
  refreshToken: null,
  idToken: null,
  accessTokenExpiresAt: null,
  refreshTokenExpiresAt: null,
};

type Variaveis = Pick<Ambiente, 'SITE_URL' | 'BETTER_AUTH_SECRET' | 'DISCORD_CLIENT_ID' | 'DISCORD_CLIENT_SECRET'>;

const temEmail = (email: string) => !email.toLowerCase().endsWith('.invalid');
const recusar = (code: string, message: string) => new APIError('BAD_REQUEST', { code, message });

const discordDe = (db: Banco, onde: ReturnType<typeof eq>) =>
  db.select({ id: account.id, email: user.email }).from(account).innerJoin(user, eq(user.id, account.userId)).where(and(eq(account.providerId, 'discord'), onde));

/** Quem informa o endereço de quem acessa é o Caddy. */
const ipDe = (pedido?: { headers: Headers } | null) => pedido?.headers.get('x-real-ip');

/** Cadastro que ninguém confirmou, então ninguém nunca entrou nele. Quem o fez pode não ser o dono do e-mail. */
const apagarNaoConfirmado = (db: Banco, onde: SQL) =>
  db.delete(user).where(
    and(
      onde,
      eq(user.emailVerified, false),
      sql`${user.email} not like '%.invalid'`,
      notExists(db.select({ um: sql`1` }).from(account).where(and(eq(account.userId, user.id), eq(account.providerId, 'discord')))),
      notExists(db.select({ um: sql`1` }).from(pedido).where(eq(pedido.usuarioId, user.id))),
    ),
  );

/** Sete dias contados do último link enviado, para nenhum link valer mais que o cadastro dele. */
export const limparCadastrosParados = (db: Banco, agora = new Date()) => apagarNaoConfirmado(db, lt(user.updatedAt, new Date(agora.getTime() - 7 * DIA * 1000)));

/** Sem `mandar`, não há como confirmar e-mail nem recuperar senha, então a entrada com e-mail fica desligada. */
export function criarAuth(db: Banco, env: Variaveis, mandar?: Mandar) {
  const enviar = mandar && comLimite(mandar);
  const pagina = (caminho: string) => `${env.SITE_URL}${caminho}`;
  return betterAuth({
    baseURL: env.SITE_URL,
    secret: env.BETTER_AUTH_SECRET,
    database: drizzleAdapter(db, { provider: 'pg', schema: esquema }),
    telemetry: { enabled: false },
    logger: { level: 'error', log: (_nivel, mensagem, ...detalhes) => registrar(mensagem, detalhes) },
    socialProviders: {
      discord: {
        clientId: env.DISCORD_CLIENT_ID,
        clientSecret: env.DISCORD_CLIENT_SECRET,
        disableDefaultScope: true,
        scope: ['identify'],
        overrideUserInfoOnSignIn: true,
        // A biblioteca exige um e-mail e o grava por cima do atual a cada entrada. Quem se cadastrou com e-mail e depois
        // ligou o Discord precisa continuar com o seu. Os outros ficam com um valor interno, que nunca recebe mensagem.
        mapProfileToUser: async (perfil) => {
          const [dona] = await discordDe(db, eq(account.accountId, perfil.id));
          return { email: dona?.email ?? `${perfil.id}${SEM_EMAIL}`, emailVerified: false };
        },
      },
    },
    emailAndPassword: {
      enabled: !!enviar,
      requireEmailVerification: true,
      minPasswordLength: MINIMO_DA_SENHA,
      maxPasswordLength: MAXIMO_DA_SENHA,
      resetPasswordTokenExpiresIn: HORA,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ user: { email }, token }, pedido) => {
        if (temEmail(email)) enviar?.(cartaDeSenha(email, pagina(`/entrar/nova-senha?token=${token}`)), ipDe(pedido));
      },
      onExistingUserSignUp: async ({ user: { email } }, pedido) => {
        if (temEmail(email)) enviar?.(cartaDeContaExistente(email, pagina('/entrar/senha')), ipDe(pedido));
      },
      // Quem recebeu o link da senha provou que o e-mail é seu. Os outros links de senha já enviados deixam de valer.
      onPasswordReset: async ({ user: { id } }) => {
        await db.update(user).set({ emailVerified: true }).where(eq(user.id, id));
        await db.delete(verification).where(eq(verification.value, id));
      },
    },
    emailVerification: {
      expiresIn: DIA,
      sendOnSignUp: true,
      sendOnSignIn: true,
      // O link abre uma página do site, que pede a senha do cadastro (lib/confirmar-email.ts). A rota da biblioteca, que confirma só com o clique, fica fechada.
      sendVerificationEmail: async ({ user: { id, email }, url, token }, pedido) => {
        if (!temEmail(email)) return;
        await db.update(user).set({ updatedAt: new Date() }).where(eq(user.id, id));
        const voltar = caminhoInterno(new URL(url).searchParams.get('callbackURL'));
        enviar?.(cartaDeConfirmacao(email, pagina(`/entrar/confirmar?${new URLSearchParams({ token, voltar })}`)), ipDe(pedido));
      },
    },
    plugins: [confirmarEmail],
    account: {
      accountLinking: {
        // Só liga o Discord quem já entrou e pediu. Nunca por coincidência de e-mail.
        disableImplicitLinking: true,
        trustedProviders: ['discord'],
        allowDifferentEmails: true,
        updateUserInfoOnLink: true,
      },
    },
    verification: { storeIdentifier: { default: 'plain', overrides: { 'reset-password': 'hashed' } } },
    user: {
      additionalFields: {
        nickJogo: { type: 'string', required: false, input: false },
        equipe: { type: 'boolean', required: false, input: false },
      },
    },
    session: { expiresIn: 30 * DIA, updateAge: DIA },
    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        const corpo = (ctx.body ?? {}) as Record<string, unknown>;
        // Vai dentro do link do e-mail.
        if (typeof corpo.callbackURL === 'string' && corpo.callbackURL.length > 300) throw recusar('INVALIDO', 'O endereço de volta é comprido demais.');
        if (ctx.path === '/sign-up/email') {
          const { name, email, password } = corpo;
          if (typeof name !== 'string' || typeof email !== 'string' || typeof password !== 'string') throw recusar('INVALIDO', 'Preencha todos os campos.');
          // Um cadastro com o valor interno de alguém do Discord impediria essa pessoa de entrar.
          if (!temEmail(email.trim()) || email.length > 254) throw recusar('INVALID_EMAIL', 'Confira o e-mail.');
          const apelido = problemaDoApelido(name);
          if (apelido) throw recusar('APELIDO', apelido);
          const senha = problemaDaSenha(password, email);
          if (senha) throw recusar('SENHA', senha);
          // Quem errou a senha ou desistiu pode se cadastrar de novo. Sem isto, o cadastro feito por outra pessoa seguraria o e-mail.
          await apagarNaoConfirmado(db, eq(user.email, email.trim().toLowerCase()));
        }
        if (ctx.path === '/reset-password') {
          const senha = problemaDaSenha(typeof corpo.newPassword === 'string' ? corpo.newPassword : '');
          if (senha) throw recusar('SENHA', senha);
        }
      }),
    },
    databaseHooks: {
      user: {
        create: {
          // No cadastro com e-mail, a foto e os outros campos viriam do navegador.
          before: async (nova) => (temEmail(nova.email) ? { data: { ...nova, name: nova.name.trim(), image: null, nickJogo: null, equipe: false } } : { data: nova }),
        },
        update: {
          after: async (mudada, ctx) => {
            if (ctx?.path?.startsWith('/callback')) await atualizarNickNosPedidos(db, mudada.id, mudada.name);
          },
        },
      },
      account: {
        create: {
          before: async (conta) => {
            if (conta.providerId === 'discord' && (await discordDe(db, eq(account.userId, conta.userId))).length) return false;
            return { data: { ...conta, ...semTokens } };
          },
          after: async (conta, ctx) => {
            if (conta.providerId !== 'discord') return;
            await aoLigarDiscord(db, conta.userId, conta.accountId);
            const [dona] = await db.select({ email: user.email }).from(user).where(eq(user.id, conta.userId));
            if (dona && temEmail(dona.email)) enviar?.(cartaDeDiscordLigado(dona.email, pagina('/perfil')), ipDe(ctx?.request));
          },
        },
        update: { before: async (conta) => ({ data: { ...conta, ...semTokens } }) },
      },
      session: {
        create: { before: async (sessao) => ({ data: { ...sessao, ipAddress: null, userAgent: null } }) },
      },
    },
    // Com `throw`, um erro inesperado chega a `atenderConta`. Sem ele, a biblioteca o escreveria inteiro no registro.
    onAPIError: { throw: true, errorURL: `${env.SITE_URL}/entrar` },
    rateLimit: {
      enabled: true,
      window: 60,
      max: 60,
      customRules: {
        '/sign-in/social': { window: 60, max: 10 },
        '/link-social': { window: 60, max: 10 },
        '/sign-in/email': { window: 60, max: 8 },
        '/sign-up/email': { window: 600, max: 5 },
        '/confirmar-email': { window: 600, max: 10 },
        '/request-password-reset': { window: 600, max: 5 },
        '/reset-password': { window: 600, max: 10 },
      },
    },
    advanced: {
      cookiePrefix: 'guara',
      // Explícito porque a biblioteca desliga esta proteção sozinha quando roda em testes.
      disableOriginCheck: false,
      // Quem define este cabeçalho é o Caddy, por cima do que o visitante mandar.
      ipAddress: { ipAddressHeaders: ['x-real-ip'] },
    },
  });
}

let guardado: ReturnType<typeof criarAuth> | undefined;

export function auth() {
  if (!guardado) {
    guardado = criarAuth(banco(), ambiente(), emailLigado() ? criarCarteiro(ambiente()) : undefined);
    const limpar = () => limparCadastrosParados(banco()).then(undefined, () => console.error('[contas] não deu para limpar os cadastros parados'));
    void limpar();
    setInterval(limpar, DIA * 1000).unref();
  }
  return guardado;
}
