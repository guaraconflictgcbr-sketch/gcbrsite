/** Só aceita voltar para dentro do site. Qualquer outra coisa vai para o perfil. */
export function caminhoInterno(valor: unknown, padrao = '/perfil'): string {
  if (typeof valor !== 'string' || !valor.startsWith('/') || /[\\\u0000-\u001f]/.test(valor)) return padrao;
  const base = 'https://interno.invalid';
  try {
    const url = new URL(valor, base);
    if (url.origin !== base || url.pathname.startsWith('//') || url.pathname.startsWith('/api/')) return padrao;
    return url.pathname + url.search + url.hash;
  } catch {
    return padrao;
  }
}
