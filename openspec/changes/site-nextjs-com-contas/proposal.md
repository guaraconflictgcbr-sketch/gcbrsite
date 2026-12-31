# Proposal

## Why

O site inteiro é um único `index.html` de quase 3 mil linhas: difícil de manter, com visual genérico e sem memória. Nenhum pedido fica salvo: o Pix é gerado no navegador e, se a pessoa fecha a página, a compra desaparece para ela e para a equipe. Com o domínio próprio no ar, é a hora de virar um site de verdade, em que o jogador tem conta, acompanha o que comprou e vê até quando vale o VIP.

## What Changes

- O `index.html` dá lugar a uma aplicação Next.js com uma página, endereço e título próprios para cada assunto (temporada, novidades, loja, mods, histórias).
- Visual novo, feito com o conteúdo que o site já tem: tipografia e hierarquia no lugar de brilho, moldura de HUD e cartões iguais. Textos reescritos em português direto, sem jargão militar decorativo.
- Contas com entrada pelo Discord, sem senha. É a mesma identidade que o servidor já usa para VIP e tickets.
- Pedidos salvos no banco, com referência única, preço calculado no servidor e histórico no perfil. Fechar pedido passa a exigir login; navegar e montar o carrinho, não.
- Painel da equipe para encontrar pedidos, confirmar o pagamento, marcar como entregue e cancelar, com registro de quem fez o quê.
- VIP com nível e validade de 30 dias, ativado quando a equipe confirma o pagamento e visível no perfil.
- O atendimento continua no ticket do Discord: o jogador leva a referência do pedido e o comprovante.
- **BREAKING** Saem a guia em PNG (a referência do pedido cumpre o papel dela), os 8 temas de cor, o som ao passar o mouse e as imagens provisórias das histórias.
- **BREAKING** Atualizar o site deixa de ser só `git pull`: passa a existir um script de publicação com compilação e volta à versão anterior.

Fica de fora: cadastro com e-mail e senha (pode vir depois), pagamento automático, integração automática com o bot do Discord, tela para editar notícias e mods, e envio de comprovante pelo site.

## Capabilities

### New Capabilities

- `site-publico`: páginas abertas do site (início, temporada, novidades, mods, histórias, privacidade) e as regras de navegação e apresentação.
- `contas`: entrada com o Discord, perfil do jogador e saída.
- `pedidos`: catálogo, carrinho, fechamento do pedido, código Pix e acompanhamento pelo jogador.
- `painel-equipe`: acesso restrito da equipe, busca de pedidos, mudança de situação e histórico de ações.
- `vip`: ativação, renovação, troca de nível e vencimento do VIP.

### Modified Capabilities

Nenhuma. O projeto ainda não tem specs.

## Impact

- **Código:** o `index.html` é substituído pela aplicação. Textos, produtos, preços, mods e o gerador de Pix são reaproveitados.
- **VPS:** novo banco e novo usuário no Postgres que já existe, um serviço novo e a troca do bloco do Guará no Caddy. Os outros projetos e o bot não mudam.
- **Dependências externas:** uma aplicação no portal do Discord, configurada pelo dono do projeto. Pode ser a mesma do bot.
- **GitHub Pages:** hoje ainda publica uma cópia do site antigo e precisa ser desligado pela conta dona do repositório.
- **Dados pessoais:** o site passa a guardar nome real, nicks e o identificador do Discord, o que pede página de privacidade e backup do banco.
