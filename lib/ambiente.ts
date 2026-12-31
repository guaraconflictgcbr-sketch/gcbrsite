import { z } from 'zod';

const obrigatorio = z.string().trim().min(1);

const esquema = z.object({
  SITE_URL: z.url().transform((url) => new URL(url).origin),
  DATABASE_URL: z.string().regex(/^postgres(ql)?:\/\//),
  BETTER_AUTH_SECRET: z.string().min(32),
  DISCORD_CLIENT_ID: z.string().regex(/^\d{15,22}$/),
  DISCORD_CLIENT_SECRET: obrigatorio,
  PIX_CHAVE: obrigatorio.max(77),
  PIX_NOME: obrigatorio,
  PIX_CIDADE: obrigatorio,
  /** Opcional. Sem ele, o site funciona sem o bot e mostra o jeito manual. */
  BOT_SEGREDO: z.preprocess((v) => v || undefined, z.string().min(32).optional()),
});

export type Ambiente = z.infer<typeof esquema>;

const ajuda: Record<keyof Ambiente, string> = {
  SITE_URL: 'endereço completo do site, como https://exemplo.com.br',
  DATABASE_URL: 'endereço do Postgres, começando com postgres://',
  BETTER_AUTH_SECRET: 'pelo menos 32 caracteres (openssl rand -base64 32)',
  DISCORD_CLIENT_ID: 'o "Client ID" da aplicação no Discord, só números',
  DISCORD_CLIENT_SECRET: 'o "Client Secret" da aplicação no Discord',
  PIX_CHAVE: 'a chave Pix que recebe os pagamentos',
  PIX_NOME: 'o nome de quem recebe o Pix',
  PIX_CIDADE: 'a cidade de quem recebe o Pix',
  BOT_SEGREDO: 'pelo menos 32 caracteres, iguais aos do bot, ou deixe vazio para não usar o bot',
};

/** Confere as variáveis. A mensagem cita só os nomes, nunca os valores. */
export function lerAmbiente(origem: Record<string, string | undefined>): Ambiente {
  const resultado = esquema.safeParse(origem);
  if (resultado.success) return resultado.data;
  const nomes = [...new Set(resultado.error.issues.map((i) => i.path[0] as keyof Ambiente))];
  const linhas = nomes.map((nome) => `  - ${nome}: ${origem[nome] ? 'valor inválido' : 'falta preencher'}; use ${ajuda[nome]}`);
  throw new Error(`Configuração incompleta. Confira as variáveis (veja .env.example):\n${linhas.join('\n')}`);
}

let guardado: Ambiente | undefined;

export function ambiente(): Ambiente {
  guardado ??= lerAmbiente(process.env);
  return guardado;
}

export const botLigado = (): boolean => !!ambiente().BOT_SEGREDO;
