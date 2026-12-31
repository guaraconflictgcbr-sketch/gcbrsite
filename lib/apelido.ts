export const LIMITE_DO_APELIDO = 32;

/** O que impede o apelido, ou null se ele serve. */
export function problemaDoApelido(valor: string): string | null {
  const apelido = valor.trim();
  if (apelido.length < 2) return 'Escreva um apelido com pelo menos 2 letras.';
  if (apelido.length > LIMITE_DO_APELIDO) return `Use até ${LIMITE_DO_APELIDO} letras.`;
  // Letras invisíveis deixariam copiar o apelido de outra pessoa.
  return /[\p{C}\u115f\u1160\u3164\uffa0]/u.test(apelido) ? 'O apelido tem um caractere que não dá para usar.' : null;
}
