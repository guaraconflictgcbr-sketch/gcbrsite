import { sql } from 'drizzle-orm';
import { boolean, check, date, index, integer, pgEnum, pgTable, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core';

const instante = (nome: string) => timestamp(nome, { withTimezone: true });
const criado = () => instante('criado_em').notNull().defaultNow();

// Contas. Os nomes em inglês são os que a biblioteca de login espera.

export const user = pgTable('usuario', {
  id: text('id').primaryKey(),
  /** Nick do Discord, atualizado a cada entrada. */
  name: text('nome').notNull(),
  /** Valor interno derivado do Discord. O site não pede nem guarda o e-mail da pessoa. */
  email: text('email').notNull().unique(),
  emailVerified: boolean('email_verificado').notNull().default(false),
  image: text('imagem'),
  nickJogo: text('nick_jogo'),
  equipe: boolean('equipe').notNull().default(false),
  createdAt: criado(),
  updatedAt: instante('atualizado_em').notNull().defaultNow(),
});

export const session = pgTable(
  'sessao',
  {
    id: text('id').primaryKey(),
    token: text('token').notNull().unique(),
    userId: text('usuario_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
    expiresAt: instante('expira_em').notNull(),
    ipAddress: text('ip'),
    userAgent: text('navegador'),
    createdAt: criado(),
    updatedAt: instante('atualizado_em').notNull().defaultNow(),
  },
  (t) => [index('sessao_usuario').on(t.userId)],
);

export const account = pgTable(
  'conta',
  {
    id: text('id').primaryKey(),
    /** Identificador da pessoa no Discord. Não muda quando ela troca de nick. */
    accountId: text('identificador').notNull(),
    providerId: text('provedor').notNull(),
    userId: text('usuario_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
    accessToken: text('token_acesso'),
    refreshToken: text('token_renovacao'),
    idToken: text('token_identidade'),
    accessTokenExpiresAt: instante('token_acesso_expira_em'),
    refreshTokenExpiresAt: instante('token_renovacao_expira_em'),
    scope: text('permissoes'),
    password: text('senha'),
    createdAt: criado(),
    updatedAt: instante('atualizado_em').notNull().defaultNow(),
  },
  (t) => [uniqueIndex('conta_provedor').on(t.providerId, t.accountId), index('conta_usuario').on(t.userId)],
);

export const verification = pgTable(
  'verificacao',
  {
    id: text('id').primaryKey(),
    identifier: text('identificador').notNull(),
    value: text('valor').notNull(),
    expiresAt: instante('expira_em').notNull(),
    createdAt: criado(),
    updatedAt: instante('atualizado_em').notNull().defaultNow(),
  },
  (t) => [index('verificacao_identificador').on(t.identifier)],
);

// Temporadas

/** Início escolhido no painel. Sem linha aqui, vale a data de content/temporadas.ts. */
export const temporadaInicio = pgTable('temporada_inicio', {
  numero: integer('numero').primaryKey(),
  inicio: date('inicio', { mode: 'string' }).notNull(),
  autorId: text('autor_id').references(() => user.id, { onDelete: 'set null' }),
  atualizadoEm: instante('atualizado_em').notNull(),
});

// Pedidos

export const situacoes = ['AGUARDANDO', 'PAGO', 'ENTREGUE', 'CANCELADO'] as const;
export type Situacao = (typeof situacoes)[number];
export const situacao = pgEnum('situacao', situacoes);

export const pedido = pgTable(
  'pedido',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    referencia: text('referencia').notNull().unique(),
    usuarioId: text('usuario_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
    /** Gerada ao abrir o fechamento. Impede que um clique duplo crie dois pedidos. */
    chave: uuid('chave').notNull(),
    situacao: situacao('situacao').notNull().default('AGUARDANDO'),
    totalCentavos: integer('total_centavos').notNull(),
    nomeReal: text('nome_real').notNull(),
    nickJogo: text('nick_jogo').notNull(),
    discordId: text('discord_id').notNull(),
    discordNick: text('discord_nick').notNull(),
    criadoEm: criado(),
    pagoEm: instante('pago_em'),
    entregueEm: instante('entregue_em'),
    canceladoEm: instante('cancelado_em'),
  },
  (t) => [
    uniqueIndex('pedido_chave').on(t.usuarioId, t.chave),
    index('pedido_fila').on(t.situacao, t.criadoEm),
    check('pedido_total_positivo', sql`${t.totalCentavos} > 0`),
    check('pedido_referencia_valida', sql`${t.referencia} ~ '^GC[A-HJ-NP-Z2-9]{8}$'`),
    check('pedido_pago_tem_data', sql`${t.situacao} not in ('PAGO', 'ENTREGUE') or ${t.pagoEm} is not null`),
  ],
);

export const pedidoItem = pgTable(
  'pedido_item',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    pedidoId: uuid('pedido_id').notNull().references(() => pedido.id, { onDelete: 'cascade' }),
    ordem: integer('ordem').notNull(),
    produtoId: text('produto_id').notNull(),
    nome: text('nome').notNull(),
    precoCentavos: integer('preco_centavos').notNull(),
    quantidade: integer('quantidade').notNull(),
    /** Preenchido só em item de VIP. */
    vipNivel: integer('vip_nivel'),
  },
  (t) => [
    index('pedido_item_pedido').on(t.pedidoId),
    uniqueIndex('pedido_item_um_vip').on(t.pedidoId).where(sql`${t.vipNivel} is not null`),
    check('pedido_item_preco_positivo', sql`${t.precoCentavos} > 0`),
    check('pedido_item_quantidade_valida', sql`${t.quantidade} between 1 and 20`),
    check('pedido_item_vip_valido', sql`${t.vipNivel} is null or (${t.vipNivel} between 1 and 5 and ${t.quantidade} = 1)`),
  ],
);

export const pedidoEvento = pgTable(
  'pedido_evento',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    pedidoId: uuid('pedido_id').notNull().references(() => pedido.id, { onDelete: 'cascade' }),
    autorId: text('autor_id').references(() => user.id, { onDelete: 'set null' }),
    autorNome: text('autor_nome').notNull(),
    de: situacao('de').notNull(),
    para: situacao('para').notNull(),
    motivo: text('motivo'),
    criadoEm: criado(),
  },
  (t) => [
    index('pedido_evento_pedido').on(t.pedidoId, t.criadoEm),
    check('pedido_evento_cancelado_tem_motivo', sql`${t.para} <> 'CANCELADO' or (${t.motivo} is not null and length(trim(${t.motivo})) > 0)`),
  ],
);
