# Spec Delta

## Purpose

Permite que o jogador entre no site com a conta do Discord ou com e-mail e senha, mantendo uma identidade só para pedidos e VIP.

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

### Requirement: Cadastro com e-mail e senha
O site SHALL permitir criar conta com apelido, e-mail e senha quando houver um serviço de envio configurado, e SHALL exigir a confirmação do e-mail antes da primeira entrada.

#### Scenario: Confirmação
- **WHEN** a pessoa abre o link recebido e escreve a senha do cadastro
- **THEN** o e-mail fica confirmado e ela entra na conta

#### Scenario: Cadastro feito por outra pessoa
- **WHEN** alguém se cadastra com o e-mail de outra pessoa e ela abre o link sem saber a senha
- **THEN** a conta não é confirmada e quem fez o cadastro continua sem acesso

#### Scenario: Cadastro repetido antes de confirmar
- **WHEN** alguém se cadastra de novo com um e-mail que ainda não foi confirmado
- **THEN** vale a senha do último cadastro, com qualquer link que ainda esteja no prazo

#### Scenario: Cadastros ao mesmo tempo
- **WHEN** dois cadastros com o mesmo e-mail chegam juntos
- **THEN** as duas respostas são iguais, exista a conta ou não

#### Scenario: Entrada antes de confirmar
- **WHEN** a pessoa tenta entrar sem ter confirmado
- **THEN** não entra e vê o mesmo aviso de senha errada, que também lembra de confirmar o e-mail

#### Scenario: E-mail que já tem conta
- **WHEN** alguém se cadastra com um e-mail que já tem conta
- **THEN** a tela responde como em um cadastro novo, a conta não muda e o dono é avisado por e-mail

#### Scenario: Senha fácil
- **WHEN** a senha é curta ou fácil de adivinhar
- **THEN** a conta não é criada e o site explica o que mudar

#### Scenario: Sem serviço de envio
- **WHEN** o serviço de e-mail não está configurado
- **THEN** só a entrada com Discord aparece e as rotas de e-mail não existem

### Requirement: Senha nova por e-mail
O site SHALL permitir criar uma senha nova por um link enviado ao e-mail da conta, válido por 1 hora e uma única vez, e MUST NOT revelar se um e-mail tem conta.

#### Scenario: Troca
- **WHEN** a pessoa abre o link e cria a senha nova
- **THEN** a senha antiga e os outros links de senha deixam de valer e as outras entradas são encerradas

#### Scenario: E-mail sem conta
- **WHEN** alguém pede a troca para um e-mail sem conta
- **THEN** a resposta é a mesma e nenhuma mensagem é enviada

### Requirement: Limite de mensagens
O site SHALL limitar as mensagens por endereço, por conexão e no total. Cadastros falsos MUST NOT impedir o dono de um e-mail de receber o link de senha.

#### Scenario: Muitos cadastros com o mesmo e-mail
- **WHEN** alguém repete o cadastro com o e-mail de outra pessoa até atingir o limite
- **THEN** as mensagens de cadastro param e o dono ainda recebe o link de senha quando pede

### Requirement: Ligação do Discord a uma conta de e-mail
Quem entrou com e-mail SHALL poder conectar o próprio Discord. O site MUST NOT juntar contas sozinho nem aceitar um Discord que já tem conta.

#### Scenario: Conectar
- **WHEN** a pessoa autoriza o Discord a partir da conta dela
- **THEN** passa a entrar dos dois jeitos na mesma conta, os pedidos dela ficam ligados a esse Discord e o dono do e-mail recebe um aviso

#### Scenario: VIP que já valia
- **WHEN** a pessoa conecta o Discord com um VIP ativo já pago
- **THEN** o bot não dá o cargo sozinho e o painel pede que a equipe confira se ele já foi dado a alguém antes de liberar

#### Scenario: Desconectar
- **WHEN** a pessoa desconecta o Discord no perfil de uma conta com e-mail e senha
- **THEN** aquele Discord deixa de entrar na conta, as entradas em outros aparelhos são encerradas e, se ela era da equipe, deixa de ser

#### Scenario: Discord de outra conta
- **WHEN** o Discord escolhido já tem conta no site
- **THEN** nada muda e o site explica o que fazer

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
O site SHALL oferecer a quem entrou uma página de perfil com o nome da conta, o nick e o ID no jogo, o VIP e os pedidos.

#### Scenario: Dados do jogo salvos
- **WHEN** a pessoa salva o nick e o ID do jogo no perfil
- **THEN** eles já vêm preenchidos no próximo pedido

#### Scenario: Visitante sem conta
- **WHEN** alguém sem sessão abre o endereço do perfil
- **THEN** é levado à tela de entrada e, depois de entrar, ao perfil

### Requirement: Saída da conta
O site SHALL permitir sair da conta, encerrando a sessão no servidor.

#### Scenario: Sair
- **WHEN** a pessoa escolhe sair
- **THEN** a sessão deixa de valer, inclusive para quem tenha copiado o cookie dela
