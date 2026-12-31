#!/usr/bin/env bash
# Pergunta as chaves de um serviço, guarda no arquivo do site e reinicia. O que é segredo não aparece na tela.
#   guara-configurar discord
#   guara-configurar email
set -Eeuo pipefail
. "$(dirname "$(readlink -f "$0")")/comum.sh"
[ -t 0 ] || falhar 'use ssh -t, para poder responder às perguntas.'
[ -e "$CONFIG" ] || falhar 'rode preparar.sh primeiro.'

declare -A valor
perguntar() { # nome, pergunta, formato aceito, "segredo" para não mostrar
  local resposta
  while true; do
    if [ "${4:-}" = segredo ]; then
      read -rsp "$2 (não aparece enquanto você cola): " resposta
      echo
    else
      read -rp "$2: " resposta
    fi
    resposta=$(sed -E 's/^[[:space:]]+|[[:space:]]+$//g' <<<"$resposta")
    if [[ $resposta =~ $3 && $resposta != *\'* ]]; then
      valor[$1]=$resposta
      return
    fi
    echo 'Esse valor não tem o formato esperado. Tente de novo, ou Ctrl+C para sair.'
  done
}

case ${1:-} in
  discord)
    perguntar DISCORD_CLIENT_ID 'Client ID' '^[0-9]{15,22}$'
    perguntar DISCORD_CLIENT_SECRET 'Client Secret' '^[A-Za-z0-9_-]{20,80}$' segredo
    echo 'Conferindo com o Discord...'
    codigo=$(printf 'user = "%s:%s"\n' "${valor[DISCORD_CLIENT_ID]}" "${valor[DISCORD_CLIENT_SECRET]}" |
      curl -sS -K - -o /dev/null -w '%{http_code}' -m 15 -d grant_type=client_credentials -d scope=identify https://discord.com/api/v10/oauth2/token || true)
    case $codigo in
      200) echo 'O Discord aceitou.' ;;
      400 | 401) falhar 'o Discord não aceitou. Confira se o ID e o segredo são da mesma aplicação. Nada mudou no site.' ;;
      *) echo "Não deu para conferir agora (resposta ${codigo:-vazia}). Vou guardar assim mesmo." ;;
    esac
    ;;
  email)
    perguntar SMTP_HOST 'Servidor SMTP' '^[A-Za-z0-9.-]+$'
    perguntar SMTP_PORTA 'Porta (465 ou 587)' '^(465|587|2465|2587)$'
    perguntar SMTP_USUARIO 'Usuário' '^[^[:cntrl:]]+$'
    perguntar SMTP_SENHA 'Senha ou chave' '^[^[:cntrl:]]+$' segredo
    perguntar EMAIL_DE 'Remetente, como Guará Conflict <nao-responda@guaraconflict.com.br>' '^[^<>@]+ <[^<>@[:space:]]+@[^<>@[:space:]]+>$'
    ;;
  *) falhar 'use: guara-configurar discord | email' ;;
esac

travar
umask 077
antes=$(mktemp /etc/guara-web/antes.XXXXXX)
trap 'rm -f "$antes" "$CONFIG.novo"' EXIT
cat "$CONFIG" >"$antes"
nomes=$(IFS='|'; echo "${!valor[*]}")
{
  grep -vE "^($nomes)=" "$CONFIG"
  for nome in "${!valor[@]}"; do printf "%s='%s'\n" "$nome" "${valor[$nome]}"; done
} >"$CONFIG.novo"
mv "$CONFIG.novo" "$CONFIG"

[ -e "$BASE/atual" ] || { echo 'Guardado. Vale quando o site for publicado.'; exit 0; }
systemctl restart guara-web.service
if saudavel; then
  echo 'Pronto. O site já está usando os dados novos.'
else
  cat "$antes" >"$CONFIG"
  systemctl restart guara-web.service
  saudavel || true
  falhar 'o site não subiu com esses dados, então voltei aos anteriores.'
fi
