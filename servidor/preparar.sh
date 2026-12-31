#!/usr/bin/env bash
# Prepara o servidor para o site: usuário, banco, variáveis, serviço e cópia diária. Pode rodar de novo sem estragar nada.
#   SITE_URL=https://endereco PIX_CHAVE=chave preparar.sh
set -Eeuo pipefail
AQUI=$(dirname "$(readlink -f "$0")")
. "$AQUI/comum.sh"
travar

id guara >/dev/null 2>&1 || useradd --system --user-group --home-dir /var/lib/guara-web --shell /usr/sbin/nologin guara
id guara-build >/dev/null 2>&1 || useradd --system --user-group --home-dir /var/lib/guara-build --shell /usr/sbin/nologin guara-build
# 751: quem compila atravessa estas pastas, sem poder listar.
install -d -o root -g guara -m 751 "$BASE" "$VERSOES"
install -d -o guara -g guara -m 750 /var/lib/guara-web
install -d -o guara-build -g guara-build -m 750 /var/lib/guara-build
install -d -o root -g root -m 700 /etc/guara-web "$COPIAS"

no_postgres() { runuser -u postgres -- psql -X -v ON_ERROR_STOP=1 -At "$@"; }
cd /
[ "$(no_postgres -c "select 1 from pg_roles where rolname = 'guara'")" = 1 ] || no_postgres -c 'create role guara login connection limit 20' >/dev/null
if [ "$(no_postgres -c "select 1 from pg_database where datname = 'guara'")" != 1 ]; then
  no_postgres -c "create database guara owner guara template template0 encoding 'UTF8' locale 'C.UTF-8'" >/dev/null
fi
no_postgres -c 'revoke all on database guara from public' >/dev/null

if [ ! -e "$CONFIG" ]; then
  [[ ${SITE_URL:-} =~ ^https://[a-z0-9.-]+$ ]] || falhar 'informe SITE_URL, como https://exemplo.com.br'
  [[ ${PIX_CHAVE:-} =~ ^[A-Za-z0-9@.+_-]{8,77}$ ]] || falhar 'informe PIX_CHAVE.'
  # Os dois valores do Discord são provisórios. O site abre, mas a entrada só funciona depois de "guara-configurar discord".
  (
    umask 077
    cat >"$CONFIG.novo" <<FIM
SITE_URL='$SITE_URL'
DATABASE_URL='$BANCO'
BETTER_AUTH_SECRET='$(openssl rand -base64 48 | tr -d '\n')'
DISCORD_CLIENT_ID='000000000000000000'
DISCORD_CLIENT_SECRET='falta-preencher'
PIX_CHAVE='$PIX_CHAVE'
PIX_NOME='GUARA CONFLICT'
PIX_CIDADE='BRASILIA'
FIM
  )
  mv "$CONFIG.novo" "$CONFIG"
fi

install -m 644 "$AQUI"/guara-web.service "$AQUI"/guara-web-copia.service "$AQUI"/guara-web-copia.timer /etc/systemd/system/
for nome in configurar equipe; do ln -sfn "$BASE/servidor/$nome.sh" "/usr/local/sbin/guara-$nome"; done
systemctl daemon-reload
systemctl enable --quiet guara-web.service
systemctl enable --quiet --now guara-web-copia.timer
echo 'Servidor pronto. Falta publicar uma versão.'
