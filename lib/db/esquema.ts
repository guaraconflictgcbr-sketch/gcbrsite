import { sql } from 'drizzle-orm';
import { boolean, check, date, index, integer, pgEnum, pgTable, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core';

const instante = (nome: string) => timestamp(nome, { withTimezone: true });
const criado = () => instante('criado_em').notNull().defaultNow();

// Contas. Os nomes em inglês são os que a biblioteca de login espera.

export const user = pgTable('usuario', {
  id: text('id').primaryKey(),
  /** Nick do Discord, atualizado a cada entrada. Em conta de e-mail sem Discord, o apelido escolhido no cadastro. */
  name: text('nome').notNull(),
  /** O e-mail de quem se cadastrou com ele. Em conta criada pelo Discord, um valor interno que nunca recebe mensagem. */
  email: text('email').notNull().unique(),
  emailVerified: boolean('email_verificado').notNull().default(false),
  image: text('imagem'),
  nickJogo: text('nick_jogo'),
  /** O "Identity ID" do Arma Reforger. */
  idJogo: text('id_jogo'),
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
    /** Identificador da pessoa no Discord, que não muda quando ela troca de nick. Em conta de senha, o id do usuário. */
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
  // Uma pessoa tem no máximo um Discord e uma senha.
  (t) => [uniqueIndex('conta_provedor').on(t.providerId, t.accountId), uniqueIndex('conta_uma_por_provedor').on(t.userId, t.providerId)],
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

// Novidades e mods, escritos pela equipe no painel

export const novidade = pgTable(
  'novidade',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    /** Parte final do endereço. Sai do título na criação e não muda depois, para não quebrar links. */
    slug: text('slug').notNull().unique(),
    data: date('data', { mode: 'string' }).notNull(),
    titulo: text('titulo').notNull(),
    resumo: text('resumo').notNull(),
    /** Texto simples: linha em branco separa parágrafos, "- " faz lista e "## " faz subtítulo. */
    texto: text('texto').notNull(),
    linkTexto: text('link_texto'),
    linkEndereco: text('link_endereco'),
    publicada: boolean('publicada').notNull().default(false),
    autorId: text('autor_id').references(() => user.id, { onDelete: 'set null' }),
    criadoEm: criado(),
    atualizadoEm: instante('atualizado_em').notNull().defaultNow(),
  },
  (t) => [
    index('novidade_lista').on(t.publicada, t.data),
    check('novidade_slug_valido', sql`${t.slug} ~ '^[a-z0-9]+(-[a-z0-9]+)*$'`),
    check('novidade_link_completo', sql`(${t.linkTexto} is null) = (${t.linkEndereco} is null)`),
  ],
);

export const gruposDeMod = ['ADICIONADO', 'ATUALIZADO', 'REMOVIDO', 'EM_TESTE'] as const;
export type GrupoDeMod = (typeof gruposDeMod)[number];
export const grupoDeMod = pgEnum('grupo_de_mod', gruposDeMod);

export const mod = pgTable(
  'mod',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    nome: text('nome').notNull(),
    grupo: grupoDeMod('grupo').notNull(),
    data: date('data', { mode: 'string' }),
    autorId: text('autor_id').references(() => user.id, { onDelete: 'set null' }),
    criadoEm: criado(),
    atualizadoEm: instante('atualizado_em').notNull().defaultNow(),
  },
  (t) => [uniqueIndex('mod_nome').on(sql`lower(${t.nome})`), check('mod_nome_preenchido', sql`length(trim(${t.nome})) > 0`)],
);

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
    /** Vazio em pedido antigo. */
    idJogo: text('id_jogo'),
    /** Vazio enquanto a conta não estiver ligada ao Discord. */
    discordId: text('discord_id'),
    /** Sem `discordId`, é só o que a pessoa escreveu. */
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
    check('pedido_id_jogo_valido', sql`${t.idJogo} ~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$'`),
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

// Conversa com o bot do Discord

export const tiposDeTarefa = ['VIP', 'TICKET', 'PAGAMENTO', 'NOVIDADE'] as const;
export type TipoDeTarefa = (typeof tiposDeTarefa)[number];
export const tipoDeTarefa = pgEnum('tipo_de_tarefa', tiposDeTarefa);

export const situacoesDaTarefa = ['PENDENTE', 'FEITA', 'FALHOU'] as const;
export type SituacaoDaTarefa = (typeof situacoesDaTarefa)[number];
export const situacaoDaTarefa = pgEnum('situacao_da_tarefa', situacoesDaTarefa);

/**
 * O que o site pede ao bot. Nasce na mesma transação da mudança que a causou, então nada se perde
 * se o bot estiver desligado: ele busca a lista quando voltar.
 */
export const tarefaDoBot = pgTable(
  'tarefa_do_bot',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    tipo: tipoDeTarefa('tipo').notNull(),
    pedidoId: uuid('pedido_id').references(() => pedido.id, { onDelete: 'cascade' }),
    novidadeId: uuid('novidade_id').references(() => novidade.id, { onDelete: 'cascade' }),
    situacao: situacaoDaTarefa('situacao').notNull().default('PENDENTE'),
    tentativas: integer('tentativas').notNull().default(0),
    tentarEm: instante('tentar_em').notNull().defaultNow(),
    /** Link do canal ou da mensagem que o bot criou. */
    link: text('link'),
    /** Código curto do problema, traduzido na tela. */
    erro: text('erro'),
    criadoEm: criado(),
    feitaEm: instante('feita_em'),
  },
  (t) => [
    index('tarefa_fila').on(t.situacao, t.tentarEm),
    index('tarefa_pedido').on(t.pedidoId),
    // Um clique repetido não cria duas tarefas iguais na fila.
    uniqueIndex('tarefa_pendente_do_pedido').on(t.pedidoId, t.tipo).where(sql`${t.situacao} = 'PENDENTE'`),
    uniqueIndex('tarefa_da_novidade').on(t.novidadeId).where(sql`${t.situacao} <> 'FALHOU'`),
    check('tarefa_tem_assunto', sql`(${t.tipo} = 'NOVIDADE') = (${t.novidadeId} is not null) and (${t.tipo} <> 'NOVIDADE') = (${t.pedidoId} is not null)`),
  ],
);

/** Uma linha só, com a última vez que o bot falou com o site. */
export const botVisto = pgTable('bot_visto', { id: integer('id').primaryKey(), em: instante('em').notNull() }, (t) => [check('bot_visto_uma_linha', sql`${t.id} = 1`)]);
