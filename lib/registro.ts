const onde = (e: Error) => (e.stack ?? '').split('\n').filter((linha) => /^\s+at /.test(linha)).slice(0, 6);

const semEmail = (texto: unknown) => String(texto).split('\n')[0]!.replace(/\S+@\S+/g, '(e-mail)');

/**
 * Escreve um erro das contas no registro do servidor, sem dados da pessoa.
 * O erro de uma consulta traz os valores dela, como o e-mail e a senha embaralhada. Dele fica só o código.
 */
export function registrar(mensagem: unknown, detalhes: unknown[] = []): void {
  const partes = detalhes.flatMap((d) => {
    if (d instanceof Error) {
      if ('query' in d) return [(d.cause as { code?: string } | undefined)?.code ?? d.name];
      return [[`${d.name}: ${semEmail(d.message)}`, ...onde(d)].join('\n')];
    }
    // Quando o Discord recusa, a biblioteca passa a resposta dele. `invalid_client` quer dizer segredo errado.
    const { status, error } = (d ?? {}) as { status?: unknown; error?: unknown };
    return [typeof status === 'number' ? status : '', typeof error === 'string' && /^[a-z_]{1,40}$/.test(error) ? error : ''];
  });
  console.error('[contas]', semEmail(mensagem), ...partes.filter(Boolean));
}

/** Troca um erro do banco, mesmo dentro de outro, por um texto sem os valores da consulta. O resto passa como está. */
export function semDados(valor: unknown): unknown {
  let e = valor;
  for (let nivel = 0; nivel < 5 && e instanceof Error; nivel++, e = e.cause) {
    if ('query' in e) return [`Erro do banco: ${(e.cause as { code?: string } | undefined)?.code ?? e.name}`, ...onde(valor as Error)].join('\n');
  }
  return valor;
}

/** O Next.js escreve no registro os erros das páginas inteiros. Daqui em diante, os do banco saem sem os dados da pessoa. */
export function protegerRegistro(): void {
  const escrever = console.error.bind(console);
  console.error = (...partes: unknown[]) => escrever(...partes.map(semDados));
}
