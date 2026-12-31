const FORMATO = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** Só mostra o formato. Não é de ninguém. */
export const EXEMPLO_DE_ID = '1a2b3c4d-1111-2222-3333-444455556666';

/**
 * Lê o "Identity ID" do Arma Reforger. No console não dá para copiar, então a pessoa digita:
 * cada engano comum tem a sua explicação.
 */
export function lerIdDoJogo(valor: unknown): { ok: true; id: string } | { ok: false; erro: string } {
  const id = (typeof valor === 'string' ? valor : '')
    .replace(/[\s"'{}\u200b-\u200d\ufeff]/g, '')
    .replace(/[\u2010-\u2015\u2212]/g, '-')
    .toLowerCase();
  const recusa = (erro: string) => ({ ok: false as const, erro });
  if (!id) return recusa('Coloque o seu ID do Arma Reforger.');
  if (id === EXEMPLO_DE_ID) return recusa('Esse é o ID do exemplo. Coloque o seu.');
  if (FORMATO.test(id)) return /[1-9a-f]/.test(id) ? { ok: true, id } : recusa('Esse ID não existe. Confira no jogo.');
  if (/^7656\d{13}$/.test(id)) return recusa('Esse é o ID da Steam. O do Arma Reforger tem 4 traços e aparece dentro do jogo.');
  if (/[^0-9a-f-]/.test(id)) return recusa('O ID só tem números, traços e letras de A a F. Veja se não trocou 0 por O ou 1 por L.');
  if (id.split('-').length !== 5) return recusa('O ID tem 4 traços. Coloque com eles, como no exemplo.');
  if (id.length !== 36) return recusa(`O ID tem 36 caracteres, contando os traços. O que você colocou tem ${id.length}.`);
  return recusa('Os traços estão no lugar errado. Compare com o exemplo.');
}
