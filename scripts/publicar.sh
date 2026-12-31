#!/usr/bin/env bash
# Publica um commit no servidor. O endereço dele fica em GUARA_VPS, no ambiente ou no arquivo .env.publicar, que não vai para o repositório.
#   scripts/publicar.sh            publica o último commit
#   scripts/publicar.sh COMMIT     publica outro commit
#   scripts/publicar.sh voltar     volta para a versão anterior
#   scripts/publicar.sh preparar   prepara o servidor (com SITE_URL e PIX_CHAVE na primeira vez)
set -euo pipefail
cd "$(dirname "$0")/.."
destino=${GUARA_VPS:-$(sed -n 's/^GUARA_VPS=//p' .env.publicar 2>/dev/null || true)}
[ -n "$destino" ] || { echo 'Falta GUARA_VPS, como root@servidor.' >&2; exit 1; }
no_servidor() { ssh -o ConnectTimeout=15 -o ServerAliveInterval=30 "$destino" "$@"; }
SERVIDOR=/opt/guara-web/servidor
enviar_scripts() { git archive "$1" servidor | no_servidor 'mkdir -p /opt/guara-web && tar -x --no-same-owner --no-same-permissions -C /opt/guara-web'; }

case ${1:-} in
  voltar) no_servidor "$SERVIDOR/publicar.sh voltar"; exit ;;
  preparar)
    enviar_scripts HEAD
    no_servidor "SITE_URL='${SITE_URL:-}' PIX_CHAVE='${PIX_CHAVE:-}' $SERVIDOR/preparar.sh"
    exit
    ;;
esac

commit=$(git rev-parse --verify --quiet "${1:-HEAD}^{commit}") || { echo "Não achei o commit $1." >&2; exit 1; }
[ -z "$(git status --porcelain)" ] || echo 'Aviso: as mudanças sem commit não vão junto.' >&2
enviar_scripts "$commit"
git archive "$commit" | no_servidor "$SERVIDOR/publicar.sh $(date -u +%Y%m%d-%H%M%S)-${commit:0:7}"
