# Atendimento da equipe

O painel fica em **Equipe**, no topo do site. Só aparece para quem tem a marca de equipe.

## Quando chega um ticket

1. O ticket traz a referência do pedido (exemplo: `GC-7KQ4-M2XD`). O jogador manda nele dois comprovantes: o **do pedido**, uma imagem do site com os itens e o valor, e o **do Pix**, do banco.
2. Em **Equipe, Pedidos**, busque pela referência. Também dá para buscar pelo nick no Discord, pelo nick no jogo ou pelo ID do jogo.
3. Abra o extrato do banco e procure o Pix. Compare o **valor**, o **nome de quem pagou** e, se o banco mostrar, a **referência**. Os comprovantes sozinhos não bastam, porque imagens podem ser alteradas.
4. Clique em **Confirmar pagamento**, confira os dados na janela e clique em **Sim, o Pix entrou**. O VIP começa a contar neste momento.
5. Em **No Discord**, veja se o bot deu o cargo de VIP e avisou o jogador. Isso leva alguns segundos. Se aparecer um comando para copiar, o bot não conseguiu: cole o comando no servidor. Se aparecerem dois, use os dois, na ordem.
6. Entregue os itens usando o **ID do Arma Reforger** que está no pedido, com um botão para copiar. O nick no jogo pode ser copiado por outra pessoa; o ID, não.
7. Depois, clique em **Marcar como entregue**.

### Quando a conta não está conectada ao Discord

Quem entra com e-mail e senha pode comprar sem conectar o Discord. A página do pedido mostra **Conta não conectada**, e o nick é só o que a pessoa escreveu.

- O bot não abre o ticket nem dá o cargo. A pessoa abre o ticket à mão.
- O comando do painel vem sem a pessoa. Cole e escolha no campo `membro` quem está **no ticket**. Não procure pelo nick do pedido, que pode ser de outra pessoa.
- Se ela conectar o Discord depois de pagar, o bot **não** dá o cargo sozinho, porque você pode já ter dado à mão. O painel explica isso. Se o cargo foi para outra pessoa, tire dela, e então clique em **Pedir ao bot de novo**.

### Quando a pessoa troca de Discord

O perfil deixa desconectar um Discord e conectar outro. Se havia um VIP valendo, o cargo continua no antigo, e a página do pedido mostra **A pessoa trocou de Discord**.

1. Confirme a troca no ticket.
2. Use o comando mostrado para tirar o cargo do Discord antigo.
3. Clique em **Já tirei. Dar o cargo ao novo**. O bot dá o cargo com os dias que faltam. Com o bot desligado, aparecem todos os comandos, e o botão é **Já passei o cargo**.

### Quando o ID do pedido e o do perfil são diferentes

O painel mostra os dois se a pessoa trocou o ID depois de comprar. Pergunte no ticket qual é o certo antes de entregar.

### Quando a pessoa tem duas contas

Acontece quando ela entrou uma vez com o Discord e depois criou uma conta com e-mail. Ao tentar conectar, o site diz que aquele Discord já tem conta. Se os pedidos estão na conta do Discord, basta ela sair e entrar com ele. Se estão na conta de e-mail:

1. Peça que ela entre no site com o Discord e veja se há pedidos lá. Com pedidos nas duas contas, não apague nada: ela usa cada conta para os pedidos dela.
2. Sem pedidos na conta do Discord, quem cuida do servidor apaga essa conta vazia, como está no `README.md`.
3. Ela entra com o e-mail e conecta o Discord.

## Cancelar

Clique em **Cancelar pedido** e escreva o motivo. O jogador também vê esse texto.

- Um pedido cancelado não reabre. Se foi engano, o jogador faz outro.
- Se o pedido já estava pago, o VIP dele sai do site e o bot acerta o cargo no Discord. A devolução do Pix é feita no banco.
- Depois de entregue, o pedido não pode mais ser cancelado pelo site.

## Renovação e troca de nível

- Mesmo nível antes de vencer: soma 30 dias.
- Outro nível: recomeça em 30 dias, e os dias que restavam se perdem. O jogador é avisado antes de fechar o pedido.

## Mudar os dias até a próxima temporada

1. Em **Equipe, Temporadas**, digite quantos dias faltam. O site mostra a data que isso dá.
2. Clique em **Salvar dias**.

A contagem desce sozinha todo dia, e a temporada vira à meia-noite de Brasília. Com `0`, a temporada começa na hora. A temporada atual vai até o dia em que a próxima começa.

## Escrever uma novidade

1. Em **Equipe, Novidades**, clique em **Escrever novidade**.
2. Preencha título, data, resumo e texto. Ao lado (ou embaixo, no celular) aparece como vai ficar.
3. Para fazer uma lista, comece cada linha com `- `. Para um subtítulo, comece com `## `.
4. Marque **Avisar no Discord** se quiser que o bot publique no canal de novidades. Isso acontece uma vez só por novidade.
5. Clique em **Salvar**.

Para tirar do site sem perder o texto, desmarque **Mostrar no site** e salve.

## Atualizar a lista de mods

Em **Equipe, Mods**, escreva os nomes, um por linha, escolha o grupo e clique em **Adicionar mods**. Um mod que já está na lista só muda de grupo. Para corrigir ou tirar um mod, clique em **Editar** ao lado dele.
