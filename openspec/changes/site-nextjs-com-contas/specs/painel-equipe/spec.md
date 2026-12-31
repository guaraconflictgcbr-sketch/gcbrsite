# Spec Delta

## Purpose

Dá à equipe do Guará Conflict um lugar para conferir pedidos, confirmar pagamentos recebidos por Pix e registrar entregas, em conjunto com o ticket do Discord.

## ADDED Requirements

### Requirement: Acesso restrito à equipe
O painel e todas as suas ações SHALL ser permitidos só a contas marcadas como equipe, com a verificação feita no servidor a cada acesso.

#### Scenario: Jogador tenta abrir o painel
- **WHEN** uma conta comum abre o endereço do painel ou envia uma ação dele
- **THEN** o site responde como se a página não existisse e nada é alterado

#### Scenario: Pessoa sai da equipe
- **WHEN** a marca de equipe é retirada de uma conta que está com a sessão aberta
- **THEN** o próximo acesso dela ao painel já é recusado

### Requirement: Marca de equipe fora do site
A marca de equipe SHALL ser dada e retirada por quem administra o servidor, e MUST NOT poder ser alterada por nenhuma tela do site.

#### Scenario: Tentativa pelo perfil
- **WHEN** alguém envia a marca de equipe junto com a atualização do perfil
- **THEN** o perfil é salvo e a marca é ignorada

### Requirement: Fila e busca de pedidos
O painel SHALL abrir com os pedidos que aguardam pagamento, do mais antigo para o mais novo, e SHALL permitir filtrar por situação e buscar por referência, nick no Discord ou nick no jogo.

#### Scenario: Busca pela referência do ticket
- **WHEN** a equipe busca a referência que o jogador mandou no ticket
- **THEN** o pedido aparece com itens, valor, dados do jogador e situação

### Requirement: Mudanças de situação permitidas
O pedido SHALL seguir de aguardando pagamento para pago e de pago para entregue. O cancelamento SHALL ser possível antes da entrega e exigir um motivo.

#### Scenario: Confirmação do pagamento
- **WHEN** a equipe confirma o pagamento de um pedido que aguarda pagamento
- **THEN** ele passa a pago, com data e autor registrados

#### Scenario: Duas pessoas confirmam ao mesmo tempo
- **WHEN** duas pessoas da equipe confirmam o mesmo pedido quase juntas
- **THEN** só uma confirmação vale e a outra pessoa vê que o pedido já estava pago

#### Scenario: Mudança fora da ordem
- **WHEN** alguém tenta entregar um pedido que não foi pago ou reabrir um cancelado
- **THEN** a ação é recusada e a situação não muda

### Requirement: Conferência antes de confirmar
Antes de confirmar um pagamento, o painel SHALL mostrar o valor, a referência e o nome real para comparação com o extrato, e SHALL pedir a confirmação.

#### Scenario: Confirmar pagamento
- **WHEN** a equipe escolhe confirmar o pagamento
- **THEN** vê os dados a conferir e só depois conclui a ação

### Requirement: Apoio para dar o cargo no Discord
Em um pedido pago com VIP, o painel SHALL mostrar o comando do bot pronto para copiar, com a pessoa e os dias do VIP.

#### Scenario: Comando copiado
- **WHEN** a equipe copia o comando de um pedido pago com VIP
- **THEN** ele traz o identificador do Discord de quem comprou e 30 dias, mesmo que a pessoa tenha trocado de nick

### Requirement: Histórico de ações
O site SHALL registrar cada mudança de situação com autor, data e motivo quando houver, e MUST NOT permitir editar ou apagar esse registro pelo site.

#### Scenario: Consulta do histórico
- **WHEN** a equipe abre um pedido
- **THEN** vê todas as mudanças de situação em ordem, com quem fez cada uma
