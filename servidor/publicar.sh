#!/usr/bin/env bash
# Recebe o código pela entrada padrão, compila, troca a versão e volta sozinho se ela não subir. Quem chama é scripts/publicar.sh.
#   publicar.sh AAAAMMDD-HHMMSS-commit < codigo.tar
#   publicar.sh voltar
set -Eeuo pipefail
AQUI=$(dirname "$(readlink -f "$0")")
. "$AQUI/comum.sh"
travar
# Se a conexão de quem publica cair no meio, a troca ou a volta terminam assim mesmo.
trap '' HUP
# Se algo falhar, vão para este arquivo linhas do registro do site, que só o root deve ler.
registro=/var/log/guara-web-publicar.log
touch "$registro"
chmod 600 "$registro"
exec > >(tee -p -a "$registro") 2>&1

[ -e "$CONFIG" ] || falhar 'rode preparar.sh primeiro.'
anterior=$(readlink -f "$BASE/atual" 2>/dev/null || true)
[ -d "$anterior" ] || anterior=

apontar() {
  ln -sfn "$1" "$BASE/atual.novo"
  mv -T "$BASE/atual.novo" "$BASE/atual"
  systemctl restart guara-web.service
}

if [ "${1:-}" = voltar ]; then
  alvo=
  for alvo in $(find "$VERSOES" -mindepth 1 -maxdepth 1 -type d | sort -r | awk -v atual="$anterior" '$0 < atual'); do
    apontar "$alvo"
    if saudavel; then
      echo "De volta à versão $(basename "$alvo")."
      exit 0
    fi
    echo "A versão $(basename "$alvo") não respondeu."
  done
  [ -n "$alvo" ] || falhar 'não há versão anterior guardada.'
  apontar "$anterior"
  falhar "nenhuma versão anterior respondeu, então o site ficou na $(basename "$anterior"). Veja: journalctl -u guara-web -n 50"
fi

versao=${1:-}
[[ $versao =~ ^[0-9]{8}-[0-9]{6}-[0-9a-f]{7,40}$ ]] || falhar 'nome de versão inválido.'
nova=$VERSOES/$versao
[ ! -e "$nova" ] || falhar 'essa versão já existe.'
livre=$(df --output=avail -BM /opt | tail -n 1 | tr -dc 0-9)
[ "$livre" -gt 4000 ] || falhar "só há $livre MB livres no disco."

trocou=
desfazer() {
  trap - ERR EXIT
  set +e
  if [ -n "$trocou" ]; then
    echo 'A versão nova não subiu. Últimas linhas dela:'
    journalctl -u guara-web.service -n 25 --no-pager -o cat
    if [ -n "$anterior" ]; then
      apontar "$anterior"
      saudavel && echo "O site voltou para a versão $(basename "$anterior")." || echo 'ATENÇÃO: a versão anterior também não respondeu.'
    else
      systemctl stop guara-web.service
      rm -f "$BASE/atual"
    fi
  fi
  rm -rf "$nova"
  echo 'Publicação cancelada.'
  exit 1
}
trap desfazer ERR EXIT

echo "== $versao: recebendo o código"
install -d -o root -g guara-build -m 750 "$nova"
tar -x --no-same-owner --no-same-permissions -C "$nova"
chown -hR guara-build:guara-build "$nova"

echo '== instalando as dependências'
compilar "$nova" /usr/bin/npm ci --ignore-scripts --no-audit --no-fund --loglevel=error
echo '== compilando'
compilar "$nova" /usr/bin/node node_modules/next/dist/bin/next build
compilar "$nova" /usr/bin/npm prune --omit=dev --ignore-scripts --no-audit --no-fund --loglevel=error

# O serviço não pode mudar o próprio código. Ele só escreve no cache das imagens.
# A pasta de cima vem primeiro: daí em diante, quem compilou não consegue trocar .next por um atalho para outro lugar.
chown root:guara "$nova"
chmod 750 "$nova"
[[ -d $nova/.next && ! -L $nova/.next ]] || falhar 'a compilação não gerou .next.'
chown -hR root:guara "$nova"
chmod -R u-s,g-s,g-w,o-rwx "$nova"
rm -rf "$nova/.next/cache"
install -d -o guara -g guara -m 750 "$nova/.next/cache"

echo '== copiando e atualizando o banco'
"$AQUI/copiar.sh" "antes-$versao"
como_site "$nova" /usr/bin/node scripts/migrar.mjs

echo '== trocando a versão'
trocou=sim
apontar "$nova"
saudavel
trap - ERR EXIT

# Ficam a versão no ar, a que ela substituiu e a mais nova antes dessa. As abandonadas com "voltar" saem.
find "$VERSOES" -mindepth 1 -maxdepth 1 -type d ! -path "$nova" | sort -r | awk -v a="$anterior" '$0 > a || ($0 < a && ++n > 1)' | xargs -r rm -rf --
echo "No ar: $versao"
