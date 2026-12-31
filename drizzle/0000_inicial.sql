CREATE TYPE "public"."situacao" AS ENUM('AGUARDANDO', 'PAGO', 'ENTREGUE', 'CANCELADO');--> statement-breakpoint
CREATE TABLE "conta" (
	"id" text PRIMARY KEY NOT NULL,
	"identificador" text NOT NULL,
	"provedor" text NOT NULL,
	"usuario_id" text NOT NULL,
	"token_acesso" text,
	"token_renovacao" text,
	"token_identidade" text,
	"token_acesso_expira_em" timestamp with time zone,
	"token_renovacao_expira_em" timestamp with time zone,
	"permissoes" text,
	"senha" text,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL,
	"atualizado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "pedido" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"referencia" text NOT NULL,
	"usuario_id" text NOT NULL,
	"chave" uuid NOT NULL,
	"situacao" "situacao" DEFAULT 'AGUARDANDO' NOT NULL,
	"total_centavos" integer NOT NULL,
	"nome_real" text NOT NULL,
	"nick_jogo" text NOT NULL,
	"discord_id" text NOT NULL,
	"discord_nick" text NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL,
	"pago_em" timestamp with time zone,
	"entregue_em" timestamp with time zone,
	"cancelado_em" timestamp with time zone,
	CONSTRAINT "pedido_referencia_unique" UNIQUE("referencia"),
	CONSTRAINT "pedido_total_positivo" CHECK ("pedido"."total_centavos" > 0),
	CONSTRAINT "pedido_referencia_valida" CHECK ("pedido"."referencia" ~ '^GC[A-HJ-NP-Z2-9]{8}$'),
	CONSTRAINT "pedido_pago_tem_data" CHECK ("pedido"."situacao" not in ('PAGO', 'ENTREGUE') or "pedido"."pago_em" is not null)
);
--> statement-breakpoint
CREATE TABLE "pedido_evento" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"pedido_id" uuid NOT NULL,
	"autor_id" text,
	"autor_nome" text NOT NULL,
	"de" "situacao" NOT NULL,
	"para" "situacao" NOT NULL,
	"motivo" text,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "pedido_evento_cancelado_tem_motivo" CHECK ("pedido_evento"."para" <> 'CANCELADO' or ("pedido_evento"."motivo" is not null and length(trim("pedido_evento"."motivo")) > 0))
);
--> statement-breakpoint
CREATE TABLE "pedido_item" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"pedido_id" uuid NOT NULL,
	"ordem" integer NOT NULL,
	"produto_id" text NOT NULL,
	"nome" text NOT NULL,
	"preco_centavos" integer NOT NULL,
	"quantidade" integer NOT NULL,
	"vip_nivel" integer,
	CONSTRAINT "pedido_item_preco_positivo" CHECK ("pedido_item"."preco_centavos" > 0),
	CONSTRAINT "pedido_item_quantidade_valida" CHECK ("pedido_item"."quantidade" between 1 and 20),
	CONSTRAINT "pedido_item_vip_valido" CHECK ("pedido_item"."vip_nivel" is null or ("pedido_item"."vip_nivel" between 1 and 5 and "pedido_item"."quantidade" = 1))
);
--> statement-breakpoint
CREATE TABLE "sessao" (
	"id" text PRIMARY KEY NOT NULL,
	"token" text NOT NULL,
	"usuario_id" text NOT NULL,
	"expira_em" timestamp with time zone NOT NULL,
	"ip" text,
	"navegador" text,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL,
	"atualizado_em" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "sessao_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "temporada_inicio" (
	"numero" integer PRIMARY KEY NOT NULL,
	"inicio" date NOT NULL,
	"autor_id" text,
	"atualizado_em" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "usuario" (
	"id" text PRIMARY KEY NOT NULL,
	"nome" text NOT NULL,
	"email" text NOT NULL,
	"email_verificado" boolean DEFAULT false NOT NULL,
	"imagem" text,
	"nick_jogo" text,
	"equipe" boolean DEFAULT false NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL,
	"atualizado_em" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "usuario_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "verificacao" (
	"id" text PRIMARY KEY NOT NULL,
	"identificador" text NOT NULL,
	"valor" text NOT NULL,
	"expira_em" timestamp with time zone NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL,
	"atualizado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "conta" ADD CONSTRAINT "conta_usuario_id_usuario_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."usuario"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pedido" ADD CONSTRAINT "pedido_usuario_id_usuario_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."usuario"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pedido_evento" ADD CONSTRAINT "pedido_evento_pedido_id_pedido_id_fk" FOREIGN KEY ("pedido_id") REFERENCES "public"."pedido"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pedido_evento" ADD CONSTRAINT "pedido_evento_autor_id_usuario_id_fk" FOREIGN KEY ("autor_id") REFERENCES "public"."usuario"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pedido_item" ADD CONSTRAINT "pedido_item_pedido_id_pedido_id_fk" FOREIGN KEY ("pedido_id") REFERENCES "public"."pedido"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessao" ADD CONSTRAINT "sessao_usuario_id_usuario_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."usuario"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "temporada_inicio" ADD CONSTRAINT "temporada_inicio_autor_id_usuario_id_fk" FOREIGN KEY ("autor_id") REFERENCES "public"."usuario"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "conta_provedor" ON "conta" USING btree ("provedor","identificador");--> statement-breakpoint
CREATE INDEX "conta_usuario" ON "conta" USING btree ("usuario_id");--> statement-breakpoint
CREATE UNIQUE INDEX "pedido_chave" ON "pedido" USING btree ("usuario_id","chave");--> statement-breakpoint
CREATE INDEX "pedido_fila" ON "pedido" USING btree ("situacao","criado_em");--> statement-breakpoint
CREATE INDEX "pedido_evento_pedido" ON "pedido_evento" USING btree ("pedido_id","criado_em");--> statement-breakpoint
CREATE INDEX "pedido_item_pedido" ON "pedido_item" USING btree ("pedido_id");--> statement-breakpoint
CREATE UNIQUE INDEX "pedido_item_um_vip" ON "pedido_item" USING btree ("pedido_id") WHERE "pedido_item"."vip_nivel" is not null;--> statement-breakpoint
CREATE INDEX "sessao_usuario" ON "sessao" USING btree ("usuario_id");--> statement-breakpoint
CREATE INDEX "verificacao_identificador" ON "verificacao" USING btree ("identificador");