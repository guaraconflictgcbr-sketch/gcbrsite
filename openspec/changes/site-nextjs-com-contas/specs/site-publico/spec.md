# Spec Delta

## Purpose

Apresenta o servidor Guará Conflict a qualquer visitante, com páginas próprias para temporada, novidades, mods e histórias, sem exigir conta.

## ADDED Requirements

### Requirement: Cada assunto tem página própria
O site SHALL oferecer endereço, título e descrição próprios para início, temporada, novidades, loja, mods e histórias, todos abertos a visitantes sem conta.

#### Scenario: Link direto para um assunto
- **WHEN** alguém abre o endereço da página de mods recebido de outra pessoa
- **THEN** a lista de mods aparece direto, sem passar pelo início

#### Scenario: Prévia ao compartilhar
- **WHEN** o endereço de uma novidade é colado no Discord ou no WhatsApp
- **THEN** a prévia mostra o título e o resumo daquela novidade

#### Scenario: Endereço inexistente
- **WHEN** alguém abre um endereço que não existe
- **THEN** o site responde com código 404 e uma página com caminho de volta ao início

### Requirement: Temporada atual calculada pela data
O site SHALL mostrar qual temporada está em andamento, o quanto dela já passou e quando termina, calculando pela data de início de cada uma no horário de Brasília. Uma temporada SHALL terminar quando a seguinte começa. As datas definidas pela equipe no painel SHALL valer sobre as do conteúdo.

#### Scenario: Temporada em andamento
- **WHEN** a data atual está entre o início e o fim de uma temporada
- **THEN** ela aparece como a atual, com texto, progresso e quantos dias faltam para a próxima

#### Scenario: Virada de temporada
- **WHEN** chega a data em que uma temporada termina e a seguinte começa
- **THEN** a seguinte passa a ser a atual, sem publicar o site de novo

#### Scenario: Temporada futura
- **WHEN** a temporada ainda não começou
- **THEN** o site mostra o nome, a data de início e quantos dias faltam, sem barra de progresso

### Requirement: Novidades em ordem de data
O site SHALL listar as novidades da mais recente para a mais antiga e dar a cada uma sua própria página.

#### Scenario: Lista de novidades
- **WHEN** alguém abre a página de novidades
- **THEN** a novidade com a data mais recente aparece primeiro

### Requirement: Lista de mods pesquisável
O site SHALL listar os mods separados em adicionados, atualizados, removidos e em teste, com busca por nome e opção de copiar o nome.

#### Scenario: Busca por nome
- **WHEN** alguém digita parte do nome de um mod, com maiúsculas ou minúsculas
- **THEN** só os mods que contêm o texto continuam na lista

#### Scenario: Busca sem resultado
- **WHEN** nenhum mod contém o texto digitado
- **THEN** o site avisa que nada foi encontrado e oferece limpar a busca

#### Scenario: Grupo vazio
- **WHEN** um dos grupos não tem mods
- **THEN** o grupo não aparece na página

### Requirement: Nenhuma imagem provisória
O site MUST NOT exibir imagens provisórias de terceiros. Um conteúdo sem imagem própria SHALL ter apresentação completa só com texto.

#### Scenario: História sem ilustração
- **WHEN** a história de um personagem não tem imagem cadastrada
- **THEN** a página é exibida sem espaço vazio nem figura substituta

### Requirement: Uso em celular e por teclado
O site SHALL funcionar em telas a partir de 360 px de largura, por teclado e com contraste de texto de no mínimo 4,5:1.

#### Scenario: Tela pequena
- **WHEN** qualquer página é aberta em uma tela de 360 px de largura
- **THEN** todo o conteúdo e o menu ficam acessíveis sem rolagem horizontal da página

#### Scenario: Navegação por teclado
- **WHEN** a pessoa percorre a página com a tecla Tab
- **THEN** cada elemento interativo recebe um foco visível, em ordem lógica

#### Scenario: Movimento reduzido
- **WHEN** o aparelho está configurado para reduzir movimento
- **THEN** o site não executa animações decorativas

### Requirement: Página de privacidade
O site SHALL ter uma página pública que explique quais dados guarda, para quê, por quanto tempo e como pedir a exclusão.

#### Scenario: Acesso antes de entrar
- **WHEN** alguém está na tela de entrada
- **THEN** há um link para a página de privacidade
