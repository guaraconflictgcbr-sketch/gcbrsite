# Usado pelos outros scripts desta pasta. Todos rodam como root, no servidor.
BASE=/opt/guara-web
VERSOES=$BASE/versoes
CONFIG=/etc/guara-web/site.env
COPIAS=/var/backups/guara-web
LOCAL=http://127.0.0.1:3004
# Pelo soquete, o Postgres reconhece o usuário do sistema. Não há senha do banco para guardar.
BANCO='postgres://guara@localhost/guara?host=/var/run/postgresql'

falhar() {
  echo "ERRO: $*" >&2
  exit 1
}

[ "$(id -u)" = 0 ] || falhar 'rode como root.'

# Só um script por vez mexe no site.
travar() {
  exec 9>/run/lock/guara-web.lock
  flock -n 9 || falhar 'outra publicação ou configuração está em andamento.'
}

# Roda um comando na pasta de uma versão, com limites para não atrapalhar os outros projetos.
limitado() { # usuário, pasta dele, pasta da versão, comando
  local usuario=$1 casa=$2 pasta=$3
  systemd-run --quiet --wait --pipe --collect --uid="$usuario" --gid="$usuario" --working-directory="$pasta" \
    -p MemoryMax=2G -p MemorySwapMax=0 -p CPUQuota=200% -p CPUWeight=20 -p IOWeight=20 -p Nice=15 -p RuntimeMaxSec=900 \
    -p NoNewPrivileges=yes -p PrivateTmp=yes -p PrivateDevices=yes -p ProtectHome=yes -p ProtectSystem=strict -p "ReadWritePaths=$pasta $casa" -p UMask=0027 \
    -E HOME="$casa" -E NEXT_TELEMETRY_DISABLED=1 -E CI=1 "${@:4}"
}
como_site() { limitado guara /var/lib/guara-web "$1" /usr/bin/env "DATABASE_URL=$BANCO" "${@:2}"; }
# Quem compila é outro usuário. Ele não alcança os segredos do site no ar, e o site não alcança a versão que está nascendo.
compilar() { limitado guara-build /var/lib/guara-build "$@"; }

# Espera o site responder, já com o banco, e confere duas páginas.
saudavel() {
  local tentativa
  for tentativa in $(seq 30); do
    if curl -fsS -o /dev/null -m 5 "$LOCAL/api/saude" 2>/dev/null; then
      curl -fsS -o /dev/null -m 10 "$LOCAL/" && curl -fsS -o /dev/null -m 10 "$LOCAL/entrar" && return 0
      return 1
    fi
    # O processo caiu e o systemd já o iniciou de novo: não adianta esperar.
    [ "$(systemctl show -P NRestarts guara-web.service)" = 0 ] || return 1
    sleep 1
  done
  return 1
}
