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
A marca de equipe SHALL ser dada e retirada por quem administra o servidor, e MUST NOT poder ser dada por nenhuma tela do site. Desconectar o Discord SHALL retirar a marca, porque ela é dada pelo identificador dele.

#### Scenario: Tentativa pelo perfil
- **WHEN** alguém envia a marca de equipe junto com a atualização do perfil
- **THEN** o perfil é salvo e a marca é ignorada

### Requirement: Fila e busca de pedidos
O painel SHALL abrir com os pedidos que aguardam pagamento, do mais antigo para o mais novo, e SHALL permitir filtrar por situação e buscar por referência, nick no Discord, nick no jogo ou ID do jogo.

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
Em um pedido pago com VIP, o painel SHALL mostrar o que o bot já fez. Enquanto o bot não tiver acertado o cargo e não estiver respondendo, ou se ele falhar, o painel SHALL mostrar o comando pronto para copiar, com a pessoa e os dias do VIP.

#### Scenario: Bot acertou o cargo
- **WHEN** o bot responde que o cargo está certo
- **THEN** o painel mostra quando isso aconteceu e esconde o comando

#### Scenario: Comando copiado
- **WHEN** a equipe copia o comando de um pedido pago com VIP
- **THEN** ele traz o identificador do Discord de quem comprou e 30 dias, mesmo que a pessoa tenha trocado de nick

#### Scenario: Conta sem Discord
- **WHEN** o pedido é de uma conta que não está ligada ao Discord
- **THEN** o painel avisa que o nick foi só escrito, mostra o ID do jogo e traz o comando sem a pessoa, para a equipe escolher quem está no ticket

#### Scenario: Troca de Discord com VIP valendo
- **WHEN** a conta passa a usar outro Discord e o cargo de um VIP ativo ficou no anterior
- **THEN** o painel mostra de quem tirar e, depois que a equipe confirma, o cargo vai para o novo com os dias que faltam, sem valer para os dois

#### Scenario: ID trocado depois da compra
- **WHEN** o ID do perfil é diferente do que está no pedido
- **THEN** o painel mostra os dois e pede para confirmar no ticket

### Requirement: Histórico de ações
O site SHALL registrar cada mudança de situação com autor, data e motivo quando houver, e MUST NOT permitir editar ou apagar esse registro pelo site.

#### Scenario: Consulta do histórico
- **WHEN** a equipe abre um pedido
- **THEN** vê todas as mudanças de situação em ordem, com quem fez cada uma

### Requirement: Dias até as próximas temporadas
O painel SHALL permitir que a equipe defina quantos dias faltam para cada temporada que ainda não começou. O site SHALL guardar a data correspondente no horário de Brasília, para a contagem diminuir sozinha.

#### Scenario: Equipe muda os dias
- **WHEN** a equipe informa que falta 1 dia para a próxima temporada
- **THEN** as páginas do site mostram essa contagem na hora, sem publicar o site de novo, e a temporada vira à meia-noite seguinte

#### Scenario: Começar hoje
- **WHEN** a equipe informa 0 dias
- **THEN** a temporada passa a ser a atual na hora e ainda pode ser adiada no mesmo dia

#### Scenario: Valor que não serve
- **WHEN** o valor não é um número inteiro de 0 a 365, ou deixa uma temporada começar antes da anterior
- **THEN** o painel explica o problema e nenhuma data muda

### Requirement: Edição de novidades
O painel SHALL permitir criar, alterar, esconder e apagar novidades, com título, data, resumo, texto e um botão opcional. O endereço de uma novidade MUST NOT mudar depois de criada.

#### Scenario: Novidade publicada
- **WHEN** a equipe salva uma novidade marcada para aparecer no site
- **THEN** ela aparece na hora no início, na lista e na própria página, sem publicar o site de novo

#### Scenario: Novidade escondida
- **WHEN** a equipe desmarca "Mostrar no site" e salva
- **THEN** a página dela responde 404 para visitantes e o texto continua guardado no painel

#### Scenario: Campo que não serve
- **WHEN** falta um campo obrigatório ou o botão aponta para um endereço que não é do site nem começa com `https://`
- **THEN** nada é gravado, o painel diz o que corrigir e o texto digitado continua na tela

#### Scenario: Texto com HTML
- **WHEN** o texto contém HTML
- **THEN** ele aparece como foi digitado, sem ser interpretado

### Requirement: Edição de mods
O painel SHALL permitir incluir vários mods de uma vez, mudar nome, grupo e data, e tirar da lista. Um mod MUST NOT aparecer duas vezes, mesmo com diferença de maiúsculas.

#### Scenario: Mod que já está na lista
- **WHEN** a equipe inclui em "Removidos" um mod que está em "Adicionados"
- **THEN** ele sai de "Adicionados" e passa a "Removidos"
