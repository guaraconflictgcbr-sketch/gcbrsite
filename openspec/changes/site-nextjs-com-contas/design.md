# Design

## Context

Motivação em `proposal.md`. O que condiciona o desenho:

- **Site atual:** um `index.html` estático com os dados em constantes no próprio arquivo (temporadas, novidades, VIPs, patches, mods). O carrinho vive na memória da página, e a referência do pedido vem do relógio do navegador. O gerador de Pix são funções puras, sem dependência da tela.
- **VPS:** compartilhada com outros projetos em produção. Tem Caddy, Node 22, systemd e Postgres 16, com um banco e um dono por projeto. Há cerca de 3 GB de memória disponíveis e a troca em disco está quase cheia.
- **Bot do Discord:** roda na mesma VPS, com os dados em arquivos JSON carregados em memória e legíveis só pelo usuário dele. Conhece **um** cargo de VIP com validade em dias, sem níveis.
- **Repositório público:** nenhum segredo, endereço de servidor ou dado de jogador pode entrar nele.

## Goals / Non-Goals

**Goals:**

- Uma aplicação só, simples de publicar e de voltar atrás, que rode com folga na VPS atual.
- Regras de dinheiro e de VIP em funções puras, testadas sem navegador.
- Trocar o site sem tirar o domínio do ar.

**Non-Goals:**

- Ler os arquivos do bot, ou deixar o bot acessar o banco do site.
- Editar preços, histórias e textos fixos pelo site. Eles continuam em arquivos do repositório.
- Rodar em mais de uma instância.

## Decisions

### 1. Uma aplicação Next.js com o servidor dentro dela

App Router com TypeScript. Páginas públicas renderizadas no servidor; formulários e ações do painel como Server Actions, com validação de entrada no servidor.

*Alternativas:* manter HTML com uma API separada (duas publicações e login entre origens, sem ganho neste tamanho); Next.js com o Supabase que já está na VPS (traz login pronto, mas acopla o site a dez contêineres compartilhados e expõe mais superfície para três tabelas).

### 2. Banco próprio no Postgres do servidor

Banco `guara` e usuário `guara`, acessível só de dentro da VPS, no mesmo padrão dos outros projetos. Acesso por Drizzle, com migrações versionadas no repositório.

```
user ──< account        (discord, senha)
  │  ──< session
  │
  └──< pedido ──< pedido_item     (nome e preço copiados do catálogo)
           │
           └──< pedido_evento     (quem, quando, de → para, motivo)
```

`user` ganha `nick_jogo`, `id_jogo` e `equipe`. O pedido guarda o ID do jogo e, se a conta estiver ligada, o identificador do Discord. Dinheiro sempre em centavos inteiros. Datas em UTC no banco e em horário de Brasília na tela.

### 3. Login com Discord ou e-mail e senha, usando Better Auth

A entrega e o VIP acontecem no Discord, então ele é o caminho recomendado. E-mail e senha entrou a pedido do dono do projeto, para quem não quer usar o Discord no site. A biblioteca cuida do fluxo com o Discord e das sessões, guardadas no nosso banco.

- Permissão pedida: só identidade (`identify`). O modelo da biblioteca exige um e-mail por usuário, então gravamos um valor interno derivado do identificador do Discord, que nunca é exibido nem usado para envio. Um teste cobre isso.
- O nick e o avatar são atualizados a cada entrada. A chave da conta é o identificador, que não muda.
- `equipe` não é aceito em nenhuma entrada do usuário e é lido do banco a cada acesso ao painel, sem cache de sessão.
- O limite de requisições da biblioteca fica ligado, com o endereço real informado pelo Caddy.

Com e-mail e senha:

- Só existe com um serviço de envio configurado. Sem ele não haveria como confirmar o e-mail nem recuperar a senha, então as telas e as rotas ficam desligadas.
- Confirmar pede o link do e-mail e a senha do cadastro. Só com o clique, quem se cadastrasse com o e-mail de outra pessoa ganharia acesso quando ela abrisse o link. A rota da biblioteca que confirma pelo clique fica fechada.
- Um cadastro sem confirmação é trocado pelo próximo com o mesmo e-mail, para ninguém segurar o e-mail de outra pessoa.
- Cadastro repetido, senha errada, conta sem confirmação e pedido de senha nova respondem igual, exista a conta ou não. O aviso vai para o e-mail do dono.
- O link de senha vale 1 hora e uma vez, fica embaralhado no banco, encerra as outras sessões e cancela os outros links.
- O envio tem cota por tipo de mensagem, por conexão e no total, com uma parte só para senha.
- O envio não faz a tela esperar e tem limite por endereço e por hora, para o site não servir de spam.
- Contas nunca se juntam por coincidência de e-mail. Só quem já entrou pode ligar o Discord, e um Discord só pode estar em uma conta.
- Ao ligar, os pedidos da conta ganham o identificador do Discord e o dono do e-mail é avisado. O cargo de um VIP já pago espera a equipe, que pode ter dado à mão a outra pessoa.
- Desconectar tira o acesso daquele Discord, encerra as outras sessões e retira a marca de equipe. Só existe para quem tem senha.
- O cargo segue o Discord gravado no pedido, e cada Discord só recebe os dias pagos com ele. Quem troca de Discord com um VIP valendo aparece no painel, e a equipe passa os pedidos para o novo.
- Os formulários só ficam ativos quando a página termina de carregar. Antes disso, o navegador mandaria a senha no endereço.

*Alternativas:* só Discord (primeira versão; mais simples, mas deixava de fora quem não quer entrar com ele); link mágico por e-mail (sem senha, mas não é o que foi pedido); fluxo próprio (menos dependência, mas sessões e proteções por nossa conta).

### 4. Catálogo em arquivos tipados, novidades e mods no banco

`content/` guarda temporadas, produtos e histórias. O carrinho manda só código do produto e quantidade; nome e preço vêm do catálogo no servidor e são copiados para o pedido.

Novidades e mods mudam toda semana, então ficam no banco e são editados no painel. O conteúdo que já existia entra por uma migração. O texto da novidade é simples (parágrafo, lista e subtítulo) e vira elementos da página, sem interpretar HTML. O endereço nasce do título e não muda depois, para não quebrar links já compartilhados.

*Alternativas:* deixar tudo em arquivos (cada novidade exigiria publicar o site); editor visual (mais dependência e mais superfície para um texto curto).

### 5. Pedido como máquina de estados

```
                    equipe confirma            equipe entrega
 AGUARDANDO ───────────────────────▶ PAGO ───────────────────▶ ENTREGUE
     │                                │
     │ cancela (motivo)               │ cancela (motivo, desfaz o VIP)
     └───────────────▶ CANCELADO ◀────┘
```

A mudança é um `UPDATE ... WHERE situacao = <esperada>` na mesma transação que grava o evento. Se nenhuma linha mudar, outra pessoa chegou antes. A chave de idempotência gerada ao abrir o fechamento, única no banco, evita pedido em dobro.

A referência tem o formato `GC` + 8 caracteres aleatórios sem letras ambíguas, exibida como `GC-XXXX-XXXX`. Sem os traços, ela vai no `txid` do Pix, que hoje é `***`, para aparecer no extrato dos bancos que o exibem.

### 6. VIP calculado, não armazenado

Nível e vencimento saem de uma função pura sobre os pedidos de VIP pagos da conta, em ordem de confirmação. Mesmo nível ainda ativo soma 30 dias; nível diferente ou vencido recomeça. Cancelar um pedido desfaz o efeito sozinho, porque ele sai da conta, e o vencimento não depende de tarefa agendada.

*Alternativa:* tabela de VIP com vencimento gravado. Exigiria desfazer renovações à mão e uma rotina de expiração.

### 7. O bot busca tarefas no site

```
 jogador ou equipe ─▶ site ─▶ tarefa_do_bot ◀── GET a cada 5 s ── bot ─▶ Discord
                                    ▲                              │
                                    └──────── POST resultado ──────┘
```

O site grava a tarefa na mesma transação da mudança que a causou. O bot busca, executa e responde.

- **Direção:** só o bot abre conexão. Ele não ganha porta aberta e o site não guarda o token do Discord. Os dois dividem um segredo; sem ele, o endereço responde 404.
- **Dados da hora:** a tarefa guarda só o que fazer e para qual pedido. Vencimento, nível e mensagem são lidos quando o bot busca, então uma tarefa atrasada não aplica um estado velho.
- **Repetição:** uma tarefa pode chegar duas vezes. O bot guarda as que já fez, e o VIP é uma data de vencimento, não "mais 30 dias".
- **Falha:** nova tentativa em 2, 4, 8 minutos, até 1 hora de intervalo, com 8 no total. Quando insistir não adianta (pessoa fora do servidor, cargo não configurado), para na hora e a tela explica.
- **Sem bot:** depois de 2 minutos sem notícia dele, as telas voltam a mostrar a mensagem e os comandos para copiar.
- **Um cargo só:** o bot conhece um cargo de VIP. Os 5 níveis recebem o mesmo cargo, e o nível aparece no aviso para a equipe.
- **VIP dado por comando:** os dias não somam com os do site. Fica o vencimento mais distante, e o site só tira o que ele mesmo deu.

*Alternativas:* o site chamar a API do Discord direto (duas partes com o token e regras de ticket repetidas); o bot expor uma API (porta nova e pedidos perdidos quando ele reinicia); gravar nos arquivos do bot (ele mantém os dados em memória e sobrescreveria a mudança).

### 8. Direção visual

Partido: um servidor brasileiro de PVE falando com os próprios jogadores, não um painel de ficção científica.

| Hoje | Novo |
|---|---|
| Tudo em maiúsculas, 83 usos de fonte monoespaçada | Frase normal. Uma família sem serifa para texto e a versão condensada dela para títulos |
| "SAT-LINK // TELEMETRIA DE TEATRO" | "Temporada 1, Egito. Vai até 7 de janeiro." |
| 62 gradientes, brilho laranja, molduras de HUD | Fundo escuro neutro e quente. Laranja só para ação e estado ativo |
| Cinco cartões de VIP iguais | Uma tabela de comparação, porque cada nível soma ao anterior |
| Rótulo pequeno acima de cada título | Só o título |
| Mods em cartões coloridos | Lista densa, como notas de atualização |
| Histórias em janela por cima da página | Página de leitura |
| 8 temas, som ao passar o mouse | Um tema bem resolvido, sem som |

O início dá o maior peso à temporada atual; o resto da página é mais quieto. Sem fotos por enquanto: a composição se sustenta em tipografia e aceita prints do servidor depois, sem refazer o layout.

**Aprovado em 31/12/2026** a partir do protótipo (`prototipo/index.html`), com dois ajustes pedidos pelo dono do projeto:

- O Guará da capa estava infantil. Passa a ter proporção real, traço anguloso, contraluz e postura de alerta (`public/cenas/egito.svg`).
- O site precisa lembrar o Arma Reforger. Entram patrulha e helicópteros nas cenas, curvas de nível e quadrícula de mapa nas faixas de temporada e VIP, verde-oliva como cor de apoio e insígnias de patente nos níveis de VIP. Tudo desenhado para o site, sem usar logos ou imagens do jogo.

Também em 31/12/2026, o dono do projeto trocou a ordem das temporadas: Leste Europeu é a 2, a partir de 1º de janeiro de 2027, e Beach War é a 3.

**Dias até a próxima temporada.** O painel recebe dias e grava a data de início em `temporada_inicio`. Guardar o número de dias exigiria alguém para diminuir a conta todo dia. Sem data gravada, vale a do conteúdo. Se o banco falhar, as páginas públicas também usam a do conteúdo e continuam abrindo.

### 9. Publicação

- Serviço `guara-web` com usuário próprio, escutando só em `127.0.0.1`, com limite de memória, atrás do Caddy.
- `scripts/publicar.sh` envia o código do commit, compila na VPS em uma pasta nova com limite de memória, copia o banco, aplica migrações, troca o atalho `atual` e reinicia. Se o teste de saúde falhar, volta sozinho para a versão anterior. A pasta `servidor/` tem a parte que roda lá.
- Quem compila é o usuário `guara-build`. O código de terceiros que roda na compilação não alcança os segredos nem o banco, e o site no ar não consegue mudar o próprio código.
- O site entra no banco pelo soquete local, e o Postgres reconhece o usuário do sistema. Não há senha do banco para guardar.
- `guara-configurar` pergunta as chaves do Discord e do e-mail no servidor, para elas não passarem por chat nem pelo repositório.
- Segredos em um arquivo do servidor, fora do repositório, legível só pelo serviço. O repositório tem um `.env.example` sem valores.
- `pg_dump` diário do banco `guara`, guardado por 14 dias.

*Alternativas:* compilar no Mac (outro sistema e processador, quebra dependências nativas); GitHub Actions (exige guardar uma chave da VPS no GitHub; pode vir depois).

## Risks / Trade-offs

- [Conta de e-mail sem Discord ligado] → Pode comprar escrevendo o nick. O bot não age, o painel avisa que o nick foi só escrito e a equipe confere no ticket.
- [Mensagens caem no spam ou o serviço para] → Quem já confirmou continua entrando. O registro mostra o código do erro, e a entrada com Discord não depende disso.
- [ID do jogo digitado errado no console] → O formato é conferido, cada engano comum tem a sua explicação, e a pessoa vê o ID no pedido. Um ID de outra pessoa com formato certo não dá para detectar.
- [Discord fora do ar impede entradas por ele] → Quem já entrou continua com a sessão. O site avisa e oferece tentar de novo.
- [Validade no site e no bot podem divergir] → O bot recebe a data de vencimento do site. Uma tarefa que falha aparece no pedido, com o motivo e o comando para fazer à mão.
- [Alguém descobre o segredo do bot] → Consegue ler os pedidos na fila e responder tarefas falsas, mas não muda pedido, VIP no site nem conta. Trocar o segredo nos dois lados encerra o acesso.
- [Alguns bancos podem recusar ou não exibir o `txid` em Pix estático] → Testar com um pagamento real de valor baixo antes da troca. Se falhar, volta a `***` e a conferência usa valor e nome.
- [Confirmação manual depende de alguém olhar] → A fila abre pelo pedido mais antigo e o jogador vê que o prazo depende da equipe.
- [Compilar na VPS disputa memória com outros projetos] → Limite de memória na compilação e no serviço. Se não couber, a compilação falha sem afetar o site no ar.
- [Migração com erro em produção] → Backup antes de cada publicação. Migrações só acrescentam, para a versão anterior continuar funcionando.
- [Dados pessoais no banco] → Coletar só o necessário, não registrar dados de jogador em log e atender pedidos de exclusão.
- [Quem gosta dos temas de cor vai sentir falta] → As cores ficam em variáveis; dá para trazer um tema de volta sem refazer telas.

## Migration Plan

1. Marcar o estado atual com a tag `site-estatico` e trabalhar em uma branch. A `main` continua com o site antigo até a troca.
2. Criar banco, usuário, serviço e segredos na VPS e publicar no endereço provisório. O domínio continua no site antigo.
3. Testar no provisório: a entrada com Discord, um pedido com Pix real e o painel.
4. Com o aceite do dono, apontar o bloco do domínio no Caddy para o serviço novo, com backup e validação, e juntar a branch à `main`.
5. Desligar o GitHub Pages.

**Volta atrás:** restaurar o Caddyfile anterior devolve o site estático na hora. A pasta dele fica na VPS por 30 dias, sem ser atualizada. O banco é preservado.

## Open Questions

- Quais contas recebem a marca de equipe no lançamento.
