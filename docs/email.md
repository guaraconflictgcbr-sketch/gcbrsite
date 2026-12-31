# Entrada com e-mail e senha

Quem não quer usar o Discord pode criar uma conta com e-mail e senha. O site precisa mandar mensagens para confirmar o e-mail e trocar a senha. Para isso ele usa um serviço de envio.

Sem o serviço configurado, a entrada é só com Discord e estas telas não aparecem.

## Ligar

1. Crie uma conta em um serviço que ofereça **SMTP** para mensagens automáticas.
2. No serviço, cadastre o domínio do site. Ele mostra alguns registros de DNS para copiar na GoDaddy. São eles que evitam que as mensagens caiam no spam.
3. Espere o serviço marcar o domínio como verificado.
4. Copie os dados de SMTP para as variáveis do site:

| Variável | O que é |
|---|---|
| `SMTP_HOST` | Endereço do servidor de envio |
| `SMTP_PORTA` | `465` ou `587`, conforme o serviço |
| `SMTP_USUARIO` | Usuário informado pelo serviço |
| `SMTP_SENHA` | Senha ou chave informada pelo serviço |
| `EMAIL_DE` | Remetente, com o domínio verificado: `Guará Conflict <nao-responda@guaraconflict.com.br>` |

5. Reinicie o site. Ele não inicia se faltar uma das cinco, e diz qual.
6. Crie uma conta de teste e veja se a mensagem chega na caixa de entrada.

A senha do serviço nunca entra no repositório.

## Como as contas funcionam

- A pessoa abre o link do e-mail e escreve a senha do cadastro. Só o clique não basta, porque o cadastro pode ter sido feito por outra pessoa com um e-mail que não é dela.
- Um cadastro que ninguém confirma some 7 dias depois da última mensagem. Antes disso, dá para se cadastrar de novo com o mesmo e-mail, e vale a última senha escolhida.
- Entrar com senha errada ou com a conta sem confirmar mostra o mesmo aviso, para ninguém descobrir quem tem conta.
- Quem tem conta de e-mail pode conectar o Discord no perfil, no fechamento do pedido ou na página do pedido. Depois disso, entra pelos dois jeitos na mesma conta.
- Ao conectar um Discord, o dono do e-mail recebe um aviso. No perfil dá para desconectar. Quem é da equipe sai dela ao desconectar, porque a marca é dada pelo Discord.
- Um Discord só pode estar em uma conta. Se ele já entrou no site sozinho, aquela conta continua separada. O que fazer está em [equipe.md](equipe.md).

## Limites de envio

Eles impedem que alguém use o site para encher a caixa de outra pessoa ou gastar a cota do serviço.

| Limite | Quantidade |
|---|---|
| Por endereço, para cada tipo de mensagem | 3 por hora |
| Aviso de "você já tem uma conta" | 1 por dia para cada endereço |
| Por conexão de internet | 15 por hora |
| No total | 200 por hora, com 50 guardadas para troca de senha |

Os números estão em `lib/email.ts`.

## Se a mensagem não chega

Veja o registro do serviço do site. As linhas começam com `[e-mail]` e não trazem o endereço da pessoa. `não saiu` vem com o código do erro: `EAUTH` quer dizer usuário ou senha errados. `não enviado: limite` diz qual limite foi atingido. Se não houver erro, procure a mensagem no painel do serviço de envio e confira os registros de DNS.
