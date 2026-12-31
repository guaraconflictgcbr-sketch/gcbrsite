/** Centavos inteiros para "R$ 25,00". */
export function reais(centavos: number): string {
  const [inteiro, resto] = (centavos / 100).toFixed(2).split('.') as [string, string];
  return `R$ ${inteiro.replace(/\B(?=(\d{3})+$)/g, '.')},${resto}`;
}
