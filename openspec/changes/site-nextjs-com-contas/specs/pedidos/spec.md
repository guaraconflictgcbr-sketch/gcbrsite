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
O site SHALL exigir nome real, nick no jogo e ID do Arma Reforger para fechar o pedido, e SHALL gravar nele o nick e o identificador do Discord da conta. Quem não ligou o Discord à conta SHALL escrever o nick.

#### Scenario: Discord vem da conta
- **WHEN** a pessoa vai fechar o pedido
- **THEN** vê o nick do Discord com que entrou, sem precisar digitá-lo

#### Scenario: Conta sem Discord
- **WHEN** a conta é de e-mail e não está ligada ao Discord
- **THEN** a pessoa escreve o nick ou conecta o Discord ali mesmo, e o pedido registra que o nick foi só escrito

#### Scenario: Onde achar o ID do jogo
- **WHEN** a pessoa ainda não tem um ID salvo
- **THEN** o passo a passo para achá-lo no PC, no Xbox e no PlayStation aparece aberto junto do campo

#### Scenario: ID errado
- **WHEN** o ID tem o formato errado, como o da Steam
- **THEN** o pedido não é criado e o site explica o engano, sem apagar o que foi digitado

#### Scenario: Campo em branco
- **WHEN** o nome real, o nick no jogo ou o ID está vazio
- **THEN** o pedido não é criado e o site indica qual campo falta

#### Scenario: Correção depois de uma queda de internet
- **WHEN** a resposta do pedido se perde, a pessoa corrige um dado e envia de novo
- **THEN** o pedido que ela vê tem o dado corrigido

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

### Requirement: Comprovante do pedido
Depois de fechar o pedido, o site SHALL gerar uma imagem com a referência, os itens, as quantidades, o valor de cada item, o total, os nicks e a data, a partir do pedido salvo. A imagem SHALL dizer que não prova o pagamento e SHALL não levar o nome real.

#### Scenario: Salvar o comprovante
- **WHEN** o jogador abre o pedido que acabou de fechar
- **THEN** vê o comprovante e pode baixar a imagem ou copiá-la para colar no Discord

#### Scenario: Orientações de compra
- **WHEN** o pedido aguarda pagamento
- **THEN** o passo a passo manda enviar no ticket o comprovante do pedido e o do Pix

#### Scenario: Comprovante de outra pessoa
- **WHEN** alguém abre o endereço do comprovante de um pedido que não é seu
- **THEN** o site responde como se ele não existisse

#### Scenario: Pedido cancelado
- **WHEN** o pedido foi cancelado
- **THEN** a página não oferece mais o comprovante

### Requirement: Continuação no ticket do Discord
Depois do pedido, o site SHALL orientar a abrir um ticket no Discord. Com o bot respondendo, SHALL oferecer um botão que abre o ticket com os dados do pedido. SHALL sempre oferecer uma mensagem pronta para copiar com a referência, os itens e o valor, enquanto o ticket não estiver aberto.

#### Scenario: Ticket aberto pelo site
- **WHEN** o jogador escolhe abrir o ticket
- **THEN** a página mostra o link do canal assim que o bot responde, sem precisar recarregar

#### Scenario: Jogador fora do servidor
- **WHEN** a conta não está no servidor do Discord
- **THEN** a página explica que é preciso entrar nele e permite tentar de novo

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
