# Ligação com o bot do Discord

O bot pergunta ao site, a cada 5 segundos, se há algo para fazer. O site nunca acessa o bot e não conhece o token dele. Se um dos dois parar, os pedidos esperam na fila e nada se perde.

| Quando | O que o bot faz |
|---|---|
| O jogador clica em **Abrir meu ticket** | Cria o ticket já com os dados do pedido, ou manda os dados no ticket que ele já tem aberto |
| A equipe confirma o Pix | Dá o cargo de VIP com a data de vencimento do site e avisa o jogador no ticket ou no privado |
| A equipe cancela um pedido pago com VIP | Acerta ou retira o cargo |
| A equipe marca **Avisar no Discord** em uma novidade | Publica o título, o resumo e o link no canal escolhido |

Sem o bot, o site continua funcionando: o jogador abre o ticket à mão e o painel mostra os comandos para copiar.

## Ligar

1. Gere um segredo com `openssl rand -base64 32`.
2. Coloque o segredo nas variáveis do site, em `BOT_SEGREDO`, e nas do bot, em `SITE_SECRET`. No bot, preencha também `SITE_URL` com o endereço do site. Se o bot estiver em mais de um servidor do Discord, preencha `SITE_GUILD_ID` com o identificador do servidor.
3. Reinicie os dois.
4. No Discord, use `/site configurar novidades:#canal`. O mesmo comando, sem opções, mostra se a ligação está funcionando.

Os tickets e o cargo de VIP usam o que já está em `/tickets` e `/vip configurar`.

## Desligar

Apague `BOT_SEGREDO` das variáveis do site e reinicie. As telas voltam ao jeito manual.

## VIP dado por comando

O `/vip dar` continua valendo. Os dias dele não somam com os do site: fica a data que vencer por último. Cancelar um pedido no site não tira um VIP dado por comando: os dias dele voltam a valer, e o painel avisa. Se aquele VIP era do pedido cancelado, tire com `/vip tirar`.

## Conta sem Discord

O bot só recebe pedidos de contas conectadas ao Discord. Nas outras, o jogador abre o ticket à mão e a equipe usa os comandos do painel. Quando a pessoa conecta o Discord, os pedidos dela passam a valer para o bot.

O cargo de um VIP que já estava pago não sai sozinho, porque a equipe pode ter dado à mão, e a outra pessoa. A página do pedido avisa, e o botão **Pedir ao bot de novo** libera.

Se a pessoa troca de Discord, os dias já pagos continuam no antigo até a equipe passar. Cada Discord só recebe os dias pagos com ele, para o mesmo VIP não valer para duas pessoas.

## Quando algo falha

O bot tenta de novo sozinho, cada vez mais devagar, por cerca de 3 horas. Depois disso, ou quando insistir não adianta, a página do pedido no painel explica o motivo e mostra **Pedir ao bot de novo**.

## Para quem programa

O bot chama `/api/bot/tarefas` com `Authorization: Bearer SEGREDO`. `GET` devolve até 10 tarefas e `POST` recebe o resultado de cada uma. Uma tarefa pode ser entregue mais de uma vez, então o bot guarda o identificador das que já fez. O formato está em `lib/bot.ts`.
