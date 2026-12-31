export type Bloco = { tipo: 'paragrafo' | 'subtitulo'; texto: string } | { tipo: 'lista'; itens: string[] };

/**
 * Lê o texto simples das novidades: linha em branco separa parágrafos, "- " faz lista e "## " faz subtítulo.
 * O resultado vira elementos na tela, então nenhum HTML digitado é interpretado.
 */
export function lerTexto(texto: string): Bloco[] {
  const blocos: Bloco[] = [];
  let paragrafo: string[] = [];
  const fechar = () => {
    if (paragrafo.length) blocos.push({ tipo: 'paragrafo', texto: paragrafo.join(' ') });
    paragrafo = [];
  };
  for (const linha of texto.split(/\r?\n/).map((l) => l.trim())) {
    const item = /^[-*•]\s+(.+)$/.exec(linha)?.[1];
    const subtitulo = /^#{1,6}\s+(.+)$/.exec(linha)?.[1];
    if (!linha) fechar();
    else if (subtitulo) {
      fechar();
      blocos.push({ tipo: 'subtitulo', texto: subtitulo });
    } else if (item) {
      fechar();
      const ultimo = blocos.at(-1);
      if (ultimo?.tipo === 'lista') ultimo.itens.push(item);
      else blocos.push({ tipo: 'lista', itens: [item] });
    } else paragrafo.push(linha);
  }
  fechar();
  return blocos;
}
