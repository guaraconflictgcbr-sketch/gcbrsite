# Spec Delta

## Purpose

Liga o site ao bot do Discord do servidor, para que ticket, cargo de VIP e avisos saiam sem trabalho manual, sem que um dependa do outro para continuar funcionando.

## ADDED Requirements

### Requirement: Só o bot conversa com o site
O site SHALL entregar tarefas e receber resultados só de quem apresenta o segredo combinado, e MUST NOT guardar o token do bot. Sem segredo configurado, o endereço SHALL responder como se não existisse.

#### Scenario: Pedido sem o segredo certo
- **WHEN** alguém chama o endereço do bot sem segredo ou com um errado
- **THEN** recebe 404 e nenhuma informação

### Requirement: Cargo de VIP igual ao do site
Quando a confirmação ou o cancelamento de um pedido muda o VIP de uma conta, o site SHALL pedir ao bot que deixe o cargo com o vencimento calculado pelo site.

#### Scenario: Pagamento confirmado
- **WHEN** a equipe confirma um pedido com VIP
- **THEN** a pessoa recebe o cargo no Discord, com o mesmo vencimento do perfil

#### Scenario: Pedido cancelado
- **WHEN** a equipe cancela o pedido que dava o único VIP da conta
- **THEN** o cargo é retirado

#### Scenario: VIP dado por comando
- **WHEN** a pessoa tem um VIP dado por comando no Discord que vence depois do VIP do site
- **THEN** o vencimento dado por comando é mantido, e o cancelamento no site não tira o cargo

### Requirement: Nada se perde nem se repete
Uma tarefa SHALL ficar na fila até o bot responder, e receber a mesma tarefa mais de uma vez MUST NOT criar outro ticket, repetir o aviso nem somar dias de VIP.

#### Scenario: Bot parado
- **WHEN** o bot está fora do ar na hora da confirmação
- **THEN** ele acerta o cargo quando voltar, com a situação do pedido naquele momento

#### Scenario: Resposta perdida
- **WHEN** o bot abre o ticket, mas a resposta não chega ao site
- **THEN** na tentativa seguinte ele informa o mesmo ticket, sem abrir outro

### Requirement: Falha explicada
Quando o bot não consegue concluir uma tarefa, o site SHALL dizer o motivo a quem pode resolver e oferecer uma nova tentativa.

#### Scenario: Cargo não configurado
- **WHEN** o bot não sabe qual é o cargo de VIP
- **THEN** o painel mostra o que configurar, o botão para tentar de novo e o comando para fazer à mão

### Requirement: Aviso de novidade
A equipe SHALL poder escolher se uma novidade é avisada no Discord. Cada novidade SHALL ser avisada no máximo uma vez.

#### Scenario: Novidade avisada
- **WHEN** a equipe publica uma novidade com o aviso marcado
- **THEN** o bot publica título, resumo e link no canal escolhido, sem marcar pessoas
