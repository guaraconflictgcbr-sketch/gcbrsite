'use client';

import { adicionar } from '@/lib/carrinho';
import { avisar } from './balao';

export function Adicionar({ id, className = 'bt', rotulo, children = 'Adicionar' }: { id: string; className?: string; rotulo?: string; children?: React.ReactNode }) {
  return (
    <button type="button" className={className} aria-label={rotulo} onClick={() => avisar(adicionar(id))}>
      {children}
    </button>
  );
}
