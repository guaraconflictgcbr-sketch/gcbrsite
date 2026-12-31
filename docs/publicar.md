# Publicar o site

O site roda no servidor como o serviço `guara-web`, com usuário e banco próprios, atrás do Caddy. Ele só responde dentro do servidor, na porta 3004.

| Onde | O quê |
|---|---|
| `/opt/guara-web/atual` | Atalho para a versão no ar |
| `/opt/guara-web/versoes` | A versão no ar e as duas anteriores |
| `/etc/guara-web/site.env` | Endereço do site, chaves e segredos. Só o root lê |
| `/var/backups/guara-web` | Cópias do banco dos últimos 14 dias |

O endereço do servidor não entra no repositório, que é público. Guarde no seu computador, em um arquivo `.env.publicar`:

```
GUARA_VPS=root@ENDERECO_DO_SERVIDOR
```

## Primeira vez

```bash
SITE_URL=https://ENDERECO_DO_SITE PIX_CHAVE=CHAVE_PIX scripts/publicar.sh preparar
scripts/publicar.sh
```

O `preparar` cria usuário, banco, variáveis, serviço e cópia diária. Pode ser repetido: ele não apaga nada nem troca as variáveis. Rode de novo se mudar um arquivo `.service` ou `.timer`.

No Caddy, o bloco do site é este:

```
ENDERECO_DO_SITE {
	encode zstd gzip
	request_body {
		max_size 1MB
	}
	reverse_proxy 127.0.0.1:3004 {
		header_up X-Real-IP {remote_host}
	}
}
```

O `X-Real-IP` é obrigatório. É por ele que o site limita as tentativas de entrada de cada pessoa.

## Publicar uma versão nova

```bash
scripts/publicar.sh
```

Vai o último commit, não o que ainda está sem commit. O servidor instala, compila com limite de memória, copia o banco, aplica as migrações e só então troca a versão. O site fica fora do ar por poucos segundos. Se a versão nova não responder, a anterior volta sozinha.

As migrações precisam apenas acrescentar. Assim, a versão anterior continua funcionando com o banco novo.

## Voltar para a versão anterior

```bash
scripts/publicar.sh voltar
```

O banco não muda.

## Discord e e-mail

O comando pergunta os dados, guarda e reinicia o site. O segredo não aparece na tela. Se o site não subir com eles, os anteriores voltam.

```bash
ssh -t root@ENDERECO_DO_SERVIDOR guara-configurar discord
```

```bash
ssh -t root@ENDERECO_DO_SERVIDOR guara-configurar email
```

## Equipe

```bash
ssh root@ENDERECO_DO_SERVIDOR guara-equipe lista
```

```bash
ssh root@ENDERECO_DO_SERVIDOR guara-equipe dar 123456789012345678
```

## Ver o que está acontecendo

No servidor:

```bash
systemctl status guara-web
```

```bash
journalctl -u guara-web -n 50
```

## Recuperar o banco de uma cópia

No servidor. O banco de agora não é apagado: ele muda de nome.

```bash
ls -l /var/backups/guara-web
```

```bash
cd / && runuser -u postgres -- createdb --owner=guara --template=template0 --encoding=UTF8 --locale=C.UTF-8 guara_recuperado
```

```bash
runuser -u guara -- pg_restore --no-owner --exit-on-error --dbname=guara_recuperado < /var/backups/guara-web/NOME_DA_COPIA.dump
```

```bash
systemctl stop guara-web
```

```bash
runuser -u postgres -- psql -c 'alter database guara rename to guara_anterior' -c 'alter database guara_recuperado rename to guara' -c 'revoke all on database guara from public'
```

```bash
systemctl start guara-web
```

Quando tiver certeza de que está tudo certo, apague o `guara_anterior` com `dropdb`.

As cópias ficam no próprio servidor. Se ele se perder, elas se perdem junto. De tempos em tempos, guarde uma em outro lugar. Ela tem dados dos jogadores, então não mande por chat nem coloque no repositório.
