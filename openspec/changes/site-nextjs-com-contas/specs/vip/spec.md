# Spec Delta

## Purpose

Define como o VIP comprado no site começa, é renovado, muda de nível e vence, para que jogador e equipe vejam a mesma validade.

## ADDED Requirements

### Requirement: Ativação na confirmação do pagamento
O VIP SHALL começar quando a equipe confirma o pagamento do pedido e SHALL valer 30 dias a partir desse momento.

#### Scenario: Primeiro VIP
- **WHEN** a equipe confirma o pagamento de um VIP para uma conta sem VIP ativo
- **THEN** a conta passa a ter aquele nível, com vencimento 30 dias depois da confirmação

#### Scenario: Pedido ainda não pago
- **WHEN** o pedido aguarda pagamento
- **THEN** a conta não tem VIP por causa dele

### Requirement: Renovação soma os dias
A compra do mesmo nível com o VIP ainda ativo SHALL somar 30 dias ao vencimento atual.

#### Scenario: Renovação antecipada
- **WHEN** faltam 10 dias para vencer e a equipe confirma a compra do mesmo nível
- **THEN** o novo vencimento fica 40 dias à frente

#### Scenario: Compra depois de vencer
- **WHEN** o VIP já venceu e a equipe confirma uma nova compra
- **THEN** o novo prazo de 30 dias conta a partir da confirmação

### Requirement: Troca de nível substitui o atual
A compra de um nível diferente com o VIP ativo SHALL substituir o nível e recomeçar o prazo em 30 dias, e o site SHALL avisar isso antes de fechar o pedido.

#### Scenario: Aviso antes de comprar
- **WHEN** alguém com VIP ativo vai fechar pedido de outro nível
- **THEN** o site informa quantos dias do nível atual serão perdidos e pede confirmação

#### Scenario: Troca confirmada
- **WHEN** a equipe confirma o pagamento do outro nível
- **THEN** a conta passa ao novo nível, com 30 dias a partir da confirmação

### Requirement: Vencimento sem intervenção
O VIP SHALL deixar de valer no site no momento do vencimento, sem depender de ação da equipe.

#### Scenario: Dia do vencimento
- **WHEN** o horário de vencimento passa
- **THEN** o perfil mostra que o VIP venceu e oferece renovar

### Requirement: Cancelamento de pedido pago desfaz o VIP
O cancelamento de um pedido pago com VIP SHALL retirar da conta o efeito daquele pedido.

#### Scenario: Cancelamento do único VIP
- **WHEN** a equipe cancela o pedido pago que ativou o VIP da conta
- **THEN** a conta fica sem VIP

#### Scenario: Cancelamento de uma renovação
- **WHEN** a equipe cancela um pedido de renovação do mesmo nível
- **THEN** o vencimento volta ao que era antes dele

### Requirement: VIP visível no perfil
O jogador SHALL ver no perfil o nível, a data de vencimento e quantos dias faltam, no horário de Brasília.

#### Scenario: VIP perto de vencer
- **WHEN** faltam 3 dias ou menos para vencer
- **THEN** o perfil destaca o prazo e oferece renovar
