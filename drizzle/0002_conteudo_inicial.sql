-- O que já estava no site quando as novidades e os mods passaram a ser editados no painel.
INSERT INTO "novidade" ("slug", "data", "titulo", "resumo", "texto", "link_texto", "link_endereco", "publicada") VALUES
('mod-de-estatisticas', '2026-12-23', 'Estamos fazendo um mod próprio de estatísticas', 'Ele vai registrar tiros, precisão e abates de cada jogador e publicar o resultado no Discord depois das missões.', 'O Guará Conflict está desenvolvendo um mod próprio para acompanhar o desempenho de todo mundo que joga no servidor.

Depois de cada missão, o resumo vai direto para o Discord, com o ranking da partida. O mod ainda está em desenvolvimento e não tem data para entrar no servidor.

## O que ele vai contar

- Tiros certos, tiros errados e a precisão de cada jogador
- Abates por tipo de inimigo e por arma
- Números por jogador, por esquadrão e por missão', NULL, NULL, true),
('loja-no-ar', '2026-12-22', 'A loja do servidor está no ar', 'VIP em cinco níveis, patches e camiseta, com pagamento por Pix e entrega por ticket no Discord.', 'Agora dá para apoiar o servidor pelo site. São cinco níveis de VIP, os patches RHS e GRS e uma camiseta personalizada. Tudo é virtual e usado dentro do jogo.

O pagamento é por Pix. Depois de pagar, abra um ticket no Discord com a referência do pedido e a equipe faz a entrega por lá.', 'Abrir a loja', '/loja', true),
('troca-de-mods', '2026-12-20', 'Troca de mods e servidor mais estável', 'Dois veículos novos, pacotes RHS e GRS atualizados e menos atraso nos comboios.', 'Atualizamos os pacotes do servidor para aguentar melhor as áreas de combate intenso. Os comboios ficaram com menos atraso e o inventário sincroniza melhor.

## O que mudou

- Entraram o ACM A-10 Black Viper e o ACM BMP-3
- Foram atualizados o RHS e o GRS - Modular Vests & Rigs
- Um pacote de interface está em avaliação', 'Ver a lista de mods', '/mods', true);
--> statement-breakpoint
INSERT INTO "mod" ("nome", "grupo", "data") VALUES
('ACM A-10 Black Viper', 'ADICIONADO', NULL),
('ACM BMP-3', 'ADICIONADO', NULL),
('ACM NIGHTSTALKER PACK', 'ADICIONADO', NULL),
('GRS - Modular Vests & Rigs', 'ATUALIZADO', NULL),
('RHS - Content Pack 1', 'ATUALIZADO', NULL),
('RHS - Content Pack 2', 'ATUALIZADO', NULL),
('RHS - Status Quo', 'ATUALIZADO', NULL),
('ACM HH-60W Jolly Green II', 'REMOVIDO', '2026-12-25'),
('ACM MH-6J', 'REMOVIDO', '2026-12-25'),
('ACM VT-22 NightRunner', 'REMOVIDO', '2026-12-25'),
('Driftusy F-35', 'REMOVIDO', '2026-12-25'),
('WCS BMP-3', 'REMOVIDO', '2026-12-25');
