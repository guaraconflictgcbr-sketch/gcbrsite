export const MINIMO_DA_SENHA = 10;
export const MAXIMO_DA_SENHA = 128;

const COMUNS = /^(senha|password|guara|guaraconflict|arma|armareforger|reforger|qwerty|qwertyuiop|abc|admin|brasil)[\d!@#._-]*$/i;

/** O que impede a senha, ou null se ela serve. Vale no navegador, para avisar logo, e no servidor, que decide. */
export function problemaDaSenha(senha: string, email = ''): string | null {
  if (senha.length < MINIMO_DA_SENHA) return `Use pelo menos ${MINIMO_DA_SENHA} letras, números ou símbolos.`;
  if (senha.length > MAXIMO_DA_SENHA) return `Use até ${MAXIMO_DA_SENHA} caracteres.`;
  const semCaixa = senha.toLowerCase();
  const nome = email.toLowerCase().split('@')[0]!;
  const facil =
    new Set(semCaixa).size < 4 || COMUNS.test(senha) || '01234567890123456789'.includes(senha) || '98765432109876543210'.includes(senha) || (nome.length >= 4 && semCaixa.replace(/[\d!@#._-]+$/, '') === nome) || semCaixa === email.toLowerCase();
  return facil ? 'Essa senha é fácil de adivinhar. Junte algumas palavras, por exemplo.' : null;
}
