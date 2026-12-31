CREATE TYPE "public"."grupo_de_mod" AS ENUM('ADICIONADO', 'ATUALIZADO', 'REMOVIDO', 'EM_TESTE');--> statement-breakpoint
CREATE TYPE "public"."situacao_da_tarefa" AS ENUM('PENDENTE', 'FEITA', 'FALHOU');--> statement-breakpoint
CREATE TYPE "public"."tipo_de_tarefa" AS ENUM('VIP', 'TICKET', 'PAGAMENTO', 'NOVIDADE');--> statement-breakpoint
CREATE TABLE "bot_visto" (
	"id" integer PRIMARY KEY NOT NULL,
	"em" timestamp with time zone NOT NULL,
	CONSTRAINT "bot_visto_uma_linha" CHECK ("bot_visto"."id" = 1)
);
--> statement-breakpoint
CREATE TABLE "mod" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"nome" text NOT NULL,
	"grupo" "grupo_de_mod" NOT NULL,
	"data" date,
	"autor_id" text,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL,
	"atualizado_em" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "mod_nome_preenchido" CHECK (length(trim("mod"."nome")) > 0)
);
--> statement-breakpoint
CREATE TABLE "novidade" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"data" date NOT NULL,
	"titulo" text NOT NULL,
	"resumo" text NOT NULL,
	"texto" text NOT NULL,
	"link_texto" text,
	"link_endereco" text,
	"publicada" boolean DEFAULT false NOT NULL,
	"autor_id" text,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL,
	"atualizado_em" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "novidade_slug_unique" UNIQUE("slug"),
	CONSTRAINT "novidade_slug_valido" CHECK ("novidade"."slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
	CONSTRAINT "novidade_link_completo" CHECK (("novidade"."link_texto" is null) = ("novidade"."link_endereco" is null))
);
--> statement-breakpoint
CREATE TABLE "tarefa_do_bot" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tipo" "tipo_de_tarefa" NOT NULL,
	"pedido_id" uuid,
	"novidade_id" uuid,
	"situacao" "situacao_da_tarefa" DEFAULT 'PENDENTE' NOT NULL,
	"tentativas" integer DEFAULT 0 NOT NULL,
	"tentar_em" timestamp with time zone DEFAULT now() NOT NULL,
	"link" text,
	"erro" text,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL,
	"feita_em" timestamp with time zone,
	CONSTRAINT "tarefa_tem_assunto" CHECK (("tarefa_do_bot"."tipo" = 'NOVIDADE') = ("tarefa_do_bot"."novidade_id" is not null) and ("tarefa_do_bot"."tipo" <> 'NOVIDADE') = ("tarefa_do_bot"."pedido_id" is not null))
);
--> statement-breakpoint
ALTER TABLE "mod" ADD CONSTRAINT "mod_autor_id_usuario_id_fk" FOREIGN KEY ("autor_id") REFERENCES "public"."usuario"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "novidade" ADD CONSTRAINT "novidade_autor_id_usuario_id_fk" FOREIGN KEY ("autor_id") REFERENCES "public"."usuario"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tarefa_do_bot" ADD CONSTRAINT "tarefa_do_bot_pedido_id_pedido_id_fk" FOREIGN KEY ("pedido_id") REFERENCES "public"."pedido"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tarefa_do_bot" ADD CONSTRAINT "tarefa_do_bot_novidade_id_novidade_id_fk" FOREIGN KEY ("novidade_id") REFERENCES "public"."novidade"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "mod_nome" ON "mod" USING btree (lower("nome"));--> statement-breakpoint
CREATE INDEX "novidade_lista" ON "novidade" USING btree ("publicada","data");--> statement-breakpoint
CREATE INDEX "tarefa_fila" ON "tarefa_do_bot" USING btree ("situacao","tentar_em");--> statement-breakpoint
CREATE INDEX "tarefa_pedido" ON "tarefa_do_bot" USING btree ("pedido_id");--> statement-breakpoint
CREATE UNIQUE INDEX "tarefa_pendente_do_pedido" ON "tarefa_do_bot" USING btree ("pedido_id","tipo") WHERE "tarefa_do_bot"."situacao" = 'PENDENTE';--> statement-breakpoint
CREATE UNIQUE INDEX "tarefa_da_novidade" ON "tarefa_do_bot" USING btree ("novidade_id") WHERE "tarefa_do_bot"."situacao" <> 'FALHOU';