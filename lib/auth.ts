import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { betterAuth } from 'better-auth';
import { ambiente, type Ambiente } from '@/lib/ambiente';
import { banco, type Banco } from '@/lib/db';
import * as esquema from '@/lib/db/esquema';

const DIA = 60 * 60 * 24;

/** Os códigos de acesso do Discord só servem para ler a identidade na entrada. Não ficam guardados. */
const semTokens = {
  accessToken: null,
  refreshToken: null,
  idToken: null,
  accessTokenExpiresAt: null,
  refreshTokenExpiresAt: null,
};

type Variaveis = Pick<Ambiente, 'SITE_URL' | 'BETTER_AUTH_SECRET' | 'DISCORD_CLIENT_ID' | 'DISCORD_CLIENT_SECRET'>;

export function criarAuth(db: Banco, env: Variaveis) {
  return betterAuth({
    baseURL: env.SITE_URL,
    secret: env.BETTER_AUTH_SECRET,
    database: drizzleAdapter(db, { provider: 'pg', schema: esquema }),
    telemetry: { enabled: false },
    logger: { level: 'error' },
    socialProviders: {
      discord: {
        clientId: env.DISCORD_CLIENT_ID,
        clientSecret: env.DISCORD_CLIENT_SECRET,
        disableDefaultScope: true,
        scope: ['identify'],
        overrideUserInfoOnSignIn: true,
        // A biblioteca exige um e-mail por conta. Este é interno e nunca recebe mensagem.
        mapProfileToUser: (perfil) => ({ email: `${perfil.id}@discord.invalid`, emailVerified: false }),
      },
    },
    user: {
      additionalFields: {
        nickJogo: { type: 'string', required: false, input: false },
        equipe: { type: 'boolean', required: false, input: false },
      },
    },
    session: { expiresIn: 30 * DIA, updateAge: DIA },
    databaseHooks: {
      account: {
        create: { before: async (conta) => ({ data: { ...conta, ...semTokens } }) },
        update: { before: async (conta) => ({ data: { ...conta, ...semTokens } }) },
      },
      session: {
        create: { before: async (sessao) => ({ data: { ...sessao, ipAddress: null, userAgent: null } }) },
      },
    },
    onAPIError: { errorURL: `${env.SITE_URL}/entrar` },
    rateLimit: {
      enabled: true,
      window: 60,
      max: 60,
      customRules: { '/sign-in/social': { window: 60, max: 10 } },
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
  guardado ??= criarAuth(banco(), ambiente());
  return guardado;
}
