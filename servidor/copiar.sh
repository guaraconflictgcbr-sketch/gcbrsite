#!/usr/bin/env bash
# Guarda uma cópia do banco do site. Roda todo dia e antes de cada publicação. As de mais de 14 dias saem.
#   copiar.sh [nome]
set -Eeuo pipefail
. "$(dirname "$(readlink -f "$0")")/comum.sh"
umask 077
destino=$COPIAS/${1:-$(date -u +%Y%m%d-%H%M%S)}.dump
trap 'rm -f "$destino.parte"' EXIT
cd /
runuser -u guara -- pg_dump --format=custom --no-owner --no-privileges "$BANCO" >"$destino.parte"
pg_restore --list "$destino.parte" >/dev/null
mv "$destino.parte" "$destino"
# O find ignora a fração do dia: +12 pega as de 13 dias completos, e assim nenhuma passa de 14.
find "$COPIAS" -maxdepth 1 -name '*.dump' -mtime +12 -delete
echo "Cópia do banco: $destino ($(stat -c %s "$destino") bytes)"
