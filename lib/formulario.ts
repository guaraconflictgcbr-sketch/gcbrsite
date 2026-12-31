import { unstable_rethrow } from 'next/navigation';
import { startTransition } from 'react';

/**
 * Para usar em `onSubmit`, no lugar de `action`. Com `action`, o React devolve caixas de marcar e listas ao valor
 * inicial depois de salvar, e a tela deixaria de mostrar o que está gravado.
 */
export const aoEnviar = (enviar: (dados: FormData) => void) => (e: React.FormEvent<HTMLFormElement>) => {
  e.preventDefault();
  const dados = new FormData(e.currentTarget);
  startTransition(() => enviar(dados));
};

/** Sem conexão ou com o site fora do ar, devolve `falha` em vez de trocar a página pela de erro e perder o que foi digitado. */
export const semPerder =
  <R>(acao: (antes: R, dados: FormData) => Promise<R>, falha: R) =>
  async (antes: R, dados: FormData): Promise<R> => {
    try {
      return await acao(antes, dados);
    } catch (erro) {
      unstable_rethrow(erro);
      return falha;
    }
  };

export const NAO_SALVOU = 'Não deu para salvar agora. O que você escreveu continua aqui. Confira a internet e tente de novo.';
