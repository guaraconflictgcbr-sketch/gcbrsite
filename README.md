# Guará Conflict

Site do servidor brasileiro de Arma Reforger: temporadas, novidades, mods, histórias, loja com Pix e painel da equipe.

Next.js, TypeScript e Postgres. A entrada é com Discord ou com e-mail e senha.

## Rodar no seu computador

Precisa do Node 22 ou mais novo.

```bash
npm install
cp .env.example .env.local
npm run banco:local
```

O último comando deixa ligado um Postgres de desenvolvimento, que já vem com as dependências. Em outro terminal, depois de preencher o `.env.local`:

```bash
npm run banco:migrar
npm run dev
```

O site abre em http://localhost:3004.

## Login com Discord

1. No [portal de desenvolvedores do Discord](https://discord.com/developers/applications), abra a aplicação do servidor (pode ser a mesma do bot) e entre em **OAuth2**.
2. Em **Redirects**, cadastre um endereço para cada lugar onde o site roda, terminando em `/api/auth/callback/discord`:
   - `http://localhost:3004/api/auth/callback/discord`
   - `https://ENDERECO-PROVISORIO/api/auth/callback/discord`
   - `https://guaraconflict.com.br/api/auth/callback/discord`
3. Copie o **Client ID** para `DISCORD_CLIENT_ID` e o **Client Secret** para `DISCORD_CLIENT_SECRET`, no arquivo de variáveis de cada lugar. No servidor, use `guara-configurar discord` (veja [docs/publicar.md](docs/publicar.md)). O segredo nunca entra no repositório.

`SITE_URL` precisa ser igual ao começo do endereço cadastrado. O site pede só a identidade da pessoa (`identify`).

## Login com e-mail e senha

É opcional e depende de um serviço de envio de e-mail. Sem ele, a entrada é só com Discord. Veja [docs/email.md](docs/email.md).

## Equipe

Quem faz parte da equipe vê o painel em `/equipe`. A pessoa entra no site uma vez com o Discord (ou conecta o Discord à conta dela), e quem administra o servidor dá a marca pelo identificador dela no Discord:

```bash
npm run equipe -- dar 123456789012345678
npm run equipe -- tirar 123456789012345678
npm run equipe -- lista
```

O passo a passo do atendimento está em [docs/equipe.md](docs/equipe.md).

## Bot do Discord

O bot pode abrir tickets, dar o cargo de VIP e publicar novidades a pedido do site. É opcional: veja [docs/bot.md](docs/bot.md).

## Publicar

Um comando compila no servidor, copia o banco, troca a versão e volta sozinho se ela não subir:

```bash
scripts/publicar.sh
```

Voltar atrás, trocar as chaves do Discord e recuperar o banco estão em [docs/publicar.md](docs/publicar.md).

## Onde mudar cada coisa

| O quê | Onde |
|---|---|
| Quantos dias faltam para a próxima temporada | No site, em Equipe, Temporadas |
| Nome, texto e imagem das temporadas | `content/temporadas.ts` |
| Novidades e mods | No site, em Equipe, Novidades e Equipe, Mods |
| Histórias | `content/historias.ts` |
| Preços, VIPs e itens | `content/produtos.ts` |
| Links do Discord e do WhatsApp | `content/contatos.ts` |

## Testes

```bash
npm run lint
npm run tipos
npm test
npm run e2e
```

O `e2e` compila o site, sobe um banco temporário, um Discord simulado e uma caixa de e-mail de teste e usa o Chrome instalado. Para usar outro canal do Playwright, defina `PW_CANAL`.

## Mudar o banco

Altere `lib/db/esquema.ts`, gere a migração com `npm run banco:gerar` e aplique com `npm run banco:migrar`.

## Apagar a conta de alguém

Antes, confirme que a conta é de quem pediu, porque não dá para desfazer:

- **Conta do Discord:** o pedido tem que vir em um ticket aberto por aquele Discord.
- **Conta de e-mail:** peça que a pessoa conecte no perfil o Discord com que abriu o ticket. Se ela não puder, peça que troque o nick no jogo do perfil por uma palavra que você escolher, e confira no banco. Saber o e-mail não prova nada.

Os pedidos, itens e sessões saem junto. Se for só para liberar um Discord, veja antes se a conta não tem pedidos:

```sql
select count(*) from pedido where usuario_id = (select usuario_id from conta where provedor = 'discord' and identificador = 'IDENTIFICADOR_DO_DISCORD');
```

Para apagar:

```sql
delete from usuario where id = (select usuario_id from conta where provedor = 'discord' and identificador = 'IDENTIFICADOR_DO_DISCORD');
```

Se a conta for de e-mail:

```sql
delete from usuario where email = 'EMAIL_DA_PESSOA';
```
