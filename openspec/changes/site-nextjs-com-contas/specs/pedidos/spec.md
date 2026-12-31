# Spec Delta

## Purpose

Leva o jogador da escolha do produto até o pagamento por Pix e a entrega, com o pedido salvo e acompanhável do começo ao fim.

## ADDED Requirements

### Requirement: Catálogo da loja
O site SHALL mostrar os 5 níveis de VIP, os patches e a camiseta virtual com preço em reais e o que cada um inclui, deixando claro que são itens virtuais.

#### Scenario: Comparação dos VIPs
- **WHEN** alguém abre a loja
- **THEN** consegue comparar o que cada nível de VIP inclui, o preço e a validade de 30 dias

### Requirement: Carrinho sem conta
O site SHALL permitir montar e alterar o carrinho sem ter entrado, e SHALL manter o carrinho no mesmo navegador entre visitas.

#### Scenario: Volta depois de fechar
- **WHEN** a pessoa fecha o site com itens no carrinho e volta no mesmo navegador
- **THEN** os itens continuam lá

#### Scenario: Entrar para fechar o pedido
- **WHEN** alguém sem sessão escolhe fechar o pedido
- **THEN** é levado à tela de entrada e volta com o carrinho intacto

### Requirement: Um VIP por pedido
O site SHALL aceitar no máximo um item de VIP por pedido, com quantidade 1.

#### Scenario: Troca de nível no carrinho
- **WHEN** há um VIP no carrinho e a pessoa adiciona outro nível
- **THEN** o novo nível substitui o anterior e o site avisa da troca

### Requirement: Dados para a entrega
O site SHALL exigir nome real e nick no jogo para fechar o pedido, e SHALL gravar nele o nick e o identificador do Discord da conta.

#### Scenario: Discord vem da conta
- **WHEN** a pessoa vai fechar o pedido
- **THEN** vê o nick do Discord com que entrou, sem precisar digitá-lo

#### Scenario: Campo em branco
- **WHEN** o nome real ou o nick no jogo está vazio
- **THEN** o pedido não é criado e o site indica qual campo falta

### Requirement: Preço definido pelo servidor
O valor do pedido SHALL ser calculado no servidor pelo catálogo vigente, sem usar preços enviados pelo navegador, e SHALL ficar gravado no pedido.

#### Scenario: Preço adulterado
- **WHEN** o navegador envia um pedido com preço diferente do catálogo
- **THEN** o pedido usa o preço do catálogo

#### Scenario: Preço muda depois
- **WHEN** o preço de um produto muda depois de um pedido criado
- **THEN** o pedido antigo mantém os itens e o valor de quando foi feito

#### Scenario: Produto que não existe mais
- **WHEN** o carrinho tem um produto que saiu do catálogo
- **THEN** o pedido não é criado e o site avisa qual item remover

### Requirement: Pedido salvo com referência única
O site SHALL salvar o pedido antes de mostrar o Pix e SHALL dar a ele uma referência única, curta e que não permita adivinhar a de outros pedidos.

#### Scenario: Página fechada depois do pedido
- **WHEN** a pessoa fecha a página logo depois de fechar o pedido
- **THEN** encontra o pedido no perfil, com o mesmo Pix para pagar

#### Scenario: Clique duplo
- **WHEN** a pessoa clica duas vezes em fechar o pedido
- **THEN** só um pedido é criado

#### Scenario: Pedidos demais em aberto
- **WHEN** a conta já tem 5 pedidos aguardando pagamento
- **THEN** o site recusa um novo e mostra os que estão em aberto

### Requirement: Pix do pedido
Enquanto o pedido aguarda pagamento, o site SHALL mostrar o Pix copia e cola e o QR code com o valor exato e a referência do pedido, no padrão do Banco Central.

#### Scenario: Pagamento no banco
- **WHEN** a pessoa cola o código no aplicativo do banco
- **THEN** o banco mostra o valor do pedido e o recebedor cadastrado

#### Scenario: Pedido pago ou cancelado
- **WHEN** o pedido não está mais aguardando pagamento
- **THEN** o código Pix deixa de ser exibido

### Requirement: Continuação no ticket do Discord
Depois do pedido, o site SHALL orientar a abrir um ticket no Discord e SHALL oferecer uma mensagem pronta para copiar com a referência, os itens e o valor.

#### Scenario: Mensagem copiada
- **WHEN** a pessoa escolhe copiar a mensagem do ticket
- **THEN** o texto copiado traz referência, itens, valor e nicks, sem o nome real

### Requirement: Acompanhamento pelo jogador
O jogador SHALL ver a lista dos seus pedidos e a situação de cada um: aguardando pagamento, pago, entregue ou cancelado.

#### Scenario: Pagamento confirmado
- **WHEN** a equipe confirma o pagamento
- **THEN** o pedido aparece como pago para o jogador, com a data

#### Scenario: Pedido de outra pessoa
- **WHEN** alguém abre o endereço de um pedido que não é seu
- **THEN** o site responde como se o pedido não existisse
