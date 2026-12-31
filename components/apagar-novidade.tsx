'use client';

import { useRef } from 'react';
import { removerNovidade } from '@/app/equipe/acoes';

export function ApagarNovidade({ id, titulo }: { id: string; titulo: string }) {
  const janela = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" className="bt contorno" onClick={() => janela.current?.showModal()}>
        Apagar novidade
      </button>
      <dialog ref={janela} className="janela claro" aria-labelledby="titulo-apagar">
        <h2 id="titulo-apagar">Apagar de vez?</h2>
        <p style={{ marginTop: 12 }}>
          “{titulo}” sai do site e não dá para recuperar. Para só esconder, desmarque “Mostrar no site” e salve.
        </p>
        <form action={removerNovidade}>
          <input type="hidden" name="id" value={id} />
          <div className="par">
            <button className="bt preto">Apagar</button>
            <button type="button" className="bt contorno" onClick={() => janela.current?.close()}>
              Voltar
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
