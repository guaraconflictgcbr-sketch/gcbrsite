# Spec Delta

## Purpose

Permite que o jogador entre no site com a conta do Discord, sem criar senha, mantendo uma identidade só para pedidos e VIP.

## ADDED Requirements

### Requirement: Entrada com Discord
O site SHALL permitir entrar com a conta do Discord, criando a conta no primeiro acesso e reconhecendo a pessoa pelo identificador do Discord nos seguintes.

#### Scenario: Primeiro acesso
- **WHEN** alguém autoriza o acesso pelo Discord pela primeira vez
- **THEN** a conta é criada, a pessoa entra e volta para a página em que estava

#### Scenario: Acesso seguinte
- **WHEN** a pessoa entra de novo com o mesmo Discord depois de trocar de nick
- **THEN** ela entra na mesma conta, que passa a mostrar o nick novo

#### Scenario: Autorização recusada
- **WHEN** a pessoa cancela na tela do Discord
- **THEN** ela volta para a tela de entrada com um aviso, sem conta criada

#### Scenario: Discord indisponível
- **WHEN** o Discord não responde durante a entrada
- **THEN** o site avisa e oferece tentar de novo, sem conta criada pela metade

### Requirement: Volta só para dentro do site
Depois da entrada, o site MUST NOT levar a pessoa a um endereço de fora dele.

#### Scenario: Endereço de volta externo
- **WHEN** o link de entrada traz um endereço de volta de outro site
- **THEN** a pessoa entra e vai para o próprio perfil

### Requirement: Só o necessário do Discord
O site SHALL pedir ao Discord apenas a identidade da pessoa e MUST NOT pedir e-mail, lista de servidores ou permissão para agir em nome dela.

#### Scenario: Tela de autorização
- **WHEN** a pessoa chega à tela de autorização do Discord
- **THEN** a única permissão pedida é a de ver a identidade dela

### Requirement: Perfil do jogador
O site SHALL oferecer a quem entrou uma página de perfil com o nick do Discord, o nick no jogo, o VIP e os pedidos.

#### Scenario: Nick no jogo salvo
- **WHEN** a pessoa salva o nick no jogo no perfil
- **THEN** ele já vem preenchido no próximo pedido

#### Scenario: Visitante sem conta
- **WHEN** alguém sem sessão abre o endereço do perfil
- **THEN** é levado à tela de entrada e, depois de entrar, ao perfil

### Requirement: Saída da conta
O site SHALL permitir sair da conta, encerrando a sessão no servidor.

#### Scenario: Sair
- **WHEN** a pessoa escolhe sair
- **THEN** a sessão deixa de valer, inclusive para quem tenha copiado o cookie dela
