'use client';

import { useEffect, useSyncExternalStore } from 'react';

let mensagem = '';
const ouvintes = new Set<() => void>();
const mudar = (texto: string) => {
  mensagem = texto;
  ouvintes.forEach((avisar) => avisar());
};

/** Mostra um aviso curto na parte de baixo da tela. */
export const avisar = (texto: string) => mudar(texto);

export function Balao() {
  const texto = useSyncExternalStore(
    (avisarMudanca) => (ouvintes.add(avisarMudanca), () => ouvintes.delete(avisarMudanca)),
    () => mensagem,
    () => '',
  );
  useEffect(() => {
    if (!texto) return;
    const espera = setTimeout(() => mudar(''), 3500);
    return () => clearTimeout(espera);
  }, [texto]);
  return <div role="status">{texto && <div className="balao">{texto}</div>}</div>;
}
