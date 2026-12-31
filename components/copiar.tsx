'use client';

import type { ReactNode } from 'react';
import { avisar } from './balao';

async function copiar(texto: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(texto);
    return true;
  } catch {
    return false;
  }
}

export function Copiar({ texto, aviso = 'Copiado', className = 'bt', rotulo, children }: { texto: string; aviso?: string; className?: string; rotulo?: string; children: ReactNode }) {
  return (
    <button
      type="button"
      className={className}
      aria-label={rotulo}
      onClick={async () => avisar((await copiar(texto)) ? aviso : 'Não deu para copiar. Selecione o texto e copie à mão.')}
    >
      {children}
    </button>
  );
}
