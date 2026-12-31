# Tasks

Tarefas marcadas com **(dono)** dependem do dono do projeto, porque envolvem contas, senhas ou aprovação.

## 1. Aprovação do visual

- [x] 1.1 Montar um protótipo navegável de início, loja e perfil, em 360 px e em tela larga, seguindo a tabela de direção visual do design.md; verificar que abre no navegador sem erros
- [x] 1.2 **(dono)** Aprovar ou ajustar o protótipo; verificar que a decisão foi registrada no design.md

## 2. Base do projeto

- [x] 2.1 Criar a tag `site-estatico` e a branch de trabalho; verificar que a tag aponta para o commit do site atual
- [x] 2.2 Criar a aplicação Next.js com TypeScript, lint, Vitest e Playwright; verificar que compilação, lint e um teste de exemplo passam
- [x] 2.3 Criar `.env.example` e a validação das variáveis ao iniciar; verificar com teste que a falta de uma variável impede o início com mensagem clara
- [x] 2.4 Criar cores, tipografia e componentes de base a partir do protótipo aprovado; verificar com teste que os pares de texto e fundo têm contraste mínimo de 4,5:1

## 3. Conteúdo e páginas públicas

- [x] 3.1 Levar temporadas, novidades, produtos, mods e histórias para `content/` com tipos; verificar com teste que quantidades e preços batem com o `index.html`
- [x] 3.2 Implementar o cálculo da temporada em horário de Brasília; verificar com testes o primeiro dia, o último dia, a virada e a temporada futura
- [x] 3.3 Reescrever os textos sem jargão decorativo e montar início, temporada, novidades, histórias e a página 404; verificar com Playwright os endereços, os títulos e a ordem das novidades
- [x] 3.4 Montar a página de mods com busca e cópia do nome; verificar com Playwright busca com resultado, sem resultado e grupo vazio
- [x] 3.5 Criar a página de privacidade e as prévias de compartilhamento; verificar título, descrição e imagem em cada tipo de página
- [x] 3.6 Verificar com Playwright todas as páginas em 360 px sem rolagem horizontal, com foco visível no teclado e com movimento reduzido

## 4. Banco de dados

- [x] 4.1 Definir as tabelas de contas, pedidos, itens e eventos e gerar a primeira migração; verificar que ela aplica em um banco vazio nos testes
- [x] 4.2 Garantir no banco referência e chave de idempotência únicas, valores positivos e situações válidas; verificar com testes que dados inválidos são recusados

## 5. Contas

- [x] 5.1 Configurar a entrada com Discord pedindo só a identidade; verificar com um provedor simulado primeiro acesso, retorno com nick novo, recusa e Discord indisponível, e que nenhum e-mail real é gravado
- [x] 5.2 Configurar sessões, saída e limite de requisições com o endereço real informado pelo Caddy; verificar com testes que a sessão encerrada não vale mais e que um cabeçalho forjado não contorna o limite
- [x] 5.3 Montar as telas de entrada e perfil, com volta à página de origem só dentro do site; verificar com Playwright o fluxo completo e a recusa de endereço externo
- [x] 5.4 Documentar no README a configuração da aplicação no Discord, com os endereços de retorno do provisório e do domínio; verificar que os nomes das variáveis batem com o `.env.example`

## 6. Loja e pedidos

- [x] 6.1 Portar o gerador de Pix para TypeScript com a referência no `txid`; verificar com testes que, com os mesmos dados, o código é igual ao do site atual e que o CRC confere
- [x] 6.2 Montar a loja com a comparação dos VIPs e o carrinho guardado no navegador; verificar com Playwright a persistência e a troca de nível de VIP
- [x] 6.3 Implementar a criação do pedido no servidor; verificar com testes preço adulterado, produto inexistente, campo vazio, clique duplo e limite de 5 em aberto
- [x] 6.4 Montar a página do pedido com copia e cola, QR code e mensagem do ticket; verificar com teste que o QR contém o mesmo código e que a mensagem não traz o nome real
- [x] 6.5 Mostrar os pedidos no perfil; verificar com teste que o pedido de outra conta responde 404

## 7. VIP

- [x] 7.1 Implementar o cálculo de nível e vencimento; verificar com testes ativação, renovação antecipada, compra após vencer, troca de nível e cancelamento de cada um
- [x] 7.2 Mostrar o VIP no perfil e o aviso de troca de nível antes de fechar o pedido; verificar com Playwright VIP ativo, perto de vencer, vencido e a troca

## 8. Painel da equipe

- [x] 8.1 Criar a verificação de equipe no servidor e o comando para dar e retirar a marca; verificar com testes que conta comum recebe 404 em cada página e ação e que a retirada vale na hora
- [x] 8.2 Implementar as mudanças de situação com registro de eventos; verificar com testes a ordem permitida, duas confirmações simultâneas e o motivo obrigatório no cancelamento
- [x] 8.3 Montar fila, filtros, busca e página do pedido com conferência, histórico e comando do bot; verificar com Playwright o caminho da referência até a entrega
- [x] 8.4 Escrever em `docs/equipe.md` o passo a passo do atendimento junto com o ticket; verificar que as telas citadas existem
- [x] 8.5 Permitir que a equipe defina os dias até as próximas temporadas; verificar com testes a contagem, a virada, os valores recusados e a ordem entre temporadas, e com Playwright a mudança aparecendo no início

- [x] 8.6 Editar novidades e mods no painel, com o conteúdo atual levado por migração; verificar com testes campos inválidos, endereço repetido e texto com HTML, e com Playwright criar, esconder e apagar
- [x] 8.7 Gerar o comprovante do pedido e pedir o envio dele nas orientações de compra; verificar com Playwright os itens e o total, o arquivo baixado, a cópia da imagem, o acesso só de quem comprou e nicks com emoji

## 8A. ID do jogo e entrada com e-mail

- [x] 8A.1 Pedir o ID do Arma Reforger na compra, com passo a passo; verificar com testes os formatos aceitos e a explicação de cada engano, e com Playwright a compra, o perfil, a mensagem do ticket e o comprovante
- [x] 8A.2 Enviar e-mails por SMTP com limite por endereço e por hora; verificar com testes o limite, a falha do serviço e que o endereço não vai para o registro
- [x] 8A.3 Criar cadastro, confirmação, entrada e senha nova; verificar com testes senha fácil, e-mail repetido, link usado, muitas tentativas e campos que o navegador não pode definir, e com Playwright o caminho inteiro com uma caixa de e-mail de teste
- [x] 8A.4 Ligar o Discord a uma conta de e-mail; verificar com testes que o e-mail e a senha continuam valendo, que um Discord com conta é recusado, que o cargo de um VIP já pago espera a equipe que dá para desconectar e que trocar de Discord não dá o mesmo VIP a duas pessoas
- [x] 8A.5 Atender pedidos de contas sem Discord; verificar que o bot não recebe tarefa e que o painel avisa que o nick foi só escrito
- [x] 8A.6 Revisar a segurança das contas e corrigir; verificar com testes que o clique da dona do e-mail não dá acesso a quem fez o cadastro, que as respostas não revelam quem tem conta e que cadastros falsos não bloqueiam a troca de senha
- [ ] 8A.7 **(dono)** Criar conta em um serviço de envio e cadastrar os registros de DNS dele; verificar que uma mensagem real chega na caixa de entrada

## 8B. Ligação com o bot do Discord

- [x] 8B.1 Criar a fila de tarefas e o endereço do bot protegido por segredo; verificar com testes a ordem, a repetição, as novas tentativas, a troca de tarefa ao cancelar e a recusa sem segredo
- [x] 8B.2 Mostrar no pedido do jogador o botão do ticket e, no painel, o que o bot fez; verificar com Playwright o caminho feliz, a falha com explicação e o jeito manual com o bot parado
- [x] 8B.3 Criar o módulo do bot em uma cópia local; verificar com Discord simulado ticket, cargo, renovação, cancelamento e resposta perdida, e com o site real que os dois se entendem
- [ ] 8B.4 **(dono)** Aprovar a instalação do módulo no bot que está rodando; verificar que os comandos e tickets de hoje continuam funcionando
- [ ] 8B.5 Ligar o bot ao site no endereço provisório; verificar com uma conta de teste o ticket, o cargo e uma novidade no Discord real

## 9. Publicação no endereço provisório

- [ ] 9.1 **(dono)** Cadastrar os endereços de retorno na aplicação do Discord e colocar o segredo dela no arquivo do servidor; verificar que a tela de autorização do Discord abre com o nome certo e só pede a identidade
- [x] 9.2 Criar banco, usuário e serviço na VPS, sem tocar nos outros projetos; verificar que o banco só aceita conexão local e que o serviço escuta só em `127.0.0.1`
- [x] 9.3 Escrever `scripts/publicar.sh` com compilação limitada, migração, troca de versão e volta automática; verificar publicando uma versão quebrada de propósito no provisório e vendo a anterior continuar no ar
- [x] 9.4 Configurar o backup diário; verificar restaurando um backup em um banco temporário
- [x] 9.5 Apontar o endereço provisório para o serviço; verificar que os outros sites da VPS respondem igual antes e depois
- [x] 9.6 Atualizar o README com publicação, volta atrás e restauração do banco; verificar executando cada comando descrito

## 10. Verificação final e troca

- [ ] 10.1 Percorrer no provisório a entrada com Discord e com e-mail, um pedido, a confirmação e o VIP; verificar que não há erros no navegador nem no log do serviço
- [ ] 10.2 **(dono)** Pagar um pedido real de valor baixo; verificar que o banco aceita o código e o que aparece no extrato
- [ ] 10.3 Fazer uma revisão de segurança de contas, pedidos e painel; verificar que não resta falha séria em aberto
- [ ] 10.4 **(dono)** Aprovar a troca; verificar que a aprovação foi dada depois de 10.1 a 10.3
- [ ] 10.5 Apontar o domínio para o serviço novo e juntar a branch à `main`; verificar HTTPS, `www`, a entrada com Discord no domínio e os outros sites da VPS
- [ ] 10.6 **(dono)** Desligar o GitHub Pages nas configurações do repositório; verificar que o endereço antigo do GitHub não abre mais o site

## Workflow follow-up

- Arquivar esta mudança depois da troca concluída.
- Decidir se cada nível de VIP terá um cargo próprio no Discord.
