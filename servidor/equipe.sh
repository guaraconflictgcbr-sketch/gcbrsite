#!/usr/bin/env bash
# Dá ou tira a marca de equipe:  guara-equipe lista | dar IDENTIFICADOR | tirar IDENTIFICADOR
set -Eeuo pipefail
. "$(dirname "$(readlink -f "$0")")/comum.sh"
como_site "$BASE/atual/" /usr/bin/node scripts/equipe.mjs "$@"
