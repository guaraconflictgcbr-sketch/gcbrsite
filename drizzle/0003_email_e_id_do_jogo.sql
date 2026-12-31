DROP INDEX "conta_usuario";--> statement-breakpoint
ALTER TABLE "pedido" ALTER COLUMN "discord_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "pedido" ADD COLUMN "id_jogo" text;--> statement-breakpoint
ALTER TABLE "usuario" ADD COLUMN "id_jogo" text;--> statement-breakpoint
CREATE UNIQUE INDEX "conta_uma_por_provedor" ON "conta" USING btree ("usuario_id","provedor");--> statement-breakpoint
ALTER TABLE "pedido" ADD CONSTRAINT "pedido_id_jogo_valido" CHECK ("pedido"."id_jogo" ~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$');