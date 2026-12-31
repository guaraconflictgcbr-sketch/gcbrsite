const semEmail = (texto: unknown) => String(texto).split('\n')[0]!.replace(/\S+@\S+/g, '(e-mail)');

/**
 * Escreve um erro das contas no registro do servidor, sem dados da pessoa.
 * O erro de uma consulta traz os valores dela, como o e-mail e a senha embaralhada. Dele fica só o código.
 */
export function registrar(mensagem: unknown, detalhes: unknown[] = []): void {
  const partes = detalhes.flatMap((d) => {
    if (d instanceof Error) {
      if ('query' in d) return [(d.cause as { code?: string } | undefined)?.code ?? d.name];
      const onde = (d.stack ?? '').split('\n').filter((linha) => /^\s+at /.test(linha));
      return [[`${d.name}: ${semEmail(d.message)}`, ...onde.slice(0, 6)].join('\n')];
    }
    // Quando o Discord recusa, a biblioteca passa a resposta dele. `invalid_client` quer dizer segredo errado.
    const { status, error } = (d ?? {}) as { status?: unknown; error?: unknown };
    return [typeof status === 'number' ? status : '', typeof error === 'string' && /^[a-z_]{1,40}$/.test(error) ? error : ''];
  });
  console.error('[contas]', semEmail(mensagem), ...partes.filter(Boolean));
}
