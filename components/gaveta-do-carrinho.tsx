'use client';

import Link from 'next/link';
import { useRef } from 'react';
import { resumo, useCarrinho } from '@/lib/carrinho';
import { reais } from '@/lib/dinheiro';
import { ListaDoCarrinho } from './lista-do-carrinho';

export function GavetaDoCarrinho({ entrou }: { entrou: boolean }) {
  const janela = useRef<HTMLDialogElement>(null);
  const carrinho = useCarrinho();
  const { quantidade, total } = resumo(carrinho);
  const fechar = () => janela.current?.close();
  return (
    <>
      <button type="button" className="bt contorno" onClick={() => janela.current?.showModal()}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M2 4h3l3 11h10l3-8H6" fill="none" stroke="currentColor" strokeWidth="2.2" />
          <circle cx="9" cy="20" r="1.8" fill="currentColor" />
          <circle cx="17" cy="20" r="1.8" fill="currentColor" />
        </svg>
        <span className="t">Carrinho</span>
        {quantidade > 0 && (
          <b>
            {quantidade}
            <span className="so-leitor">{quantidade === 1 ? ' item' : ' itens'}</span>
          </b>
        )}
      </button>
      <dialog ref={janela} className="gaveta" aria-label="Carrinho" onClick={(e) => e.target === janela.current && fechar()}>
        <div>
          <header>
            <h2>Carrinho</h2>
            <button type="button" className="lk" onClick={fechar}>
              Fechar
            </button>
          </header>
          {quantidade > 0 ? (
            <>
              <ListaDoCarrinho carrinho={carrinho} />
              <div className="tot">
                <span>Total</span>
                <span>{reais(total)}</span>
              </div>
              <Link className="bt largo" href="/fechar" onClick={fechar}>
                {entrou ? 'Fechar pedido' : 'Entrar com Discord e fechar pedido'}
              </Link>
            </>
          ) : (
            <div className="pilha" style={{ marginTop: 18 }}>
              <p>Nada no carrinho ainda. Escolha um VIP ou um patch na loja.</p>
              <Link className="bt preto" href="/loja" onClick={fechar}>
                Ver a loja
              </Link>
            </div>
          )}
        </div>
      </dialog>
    </>
  );
}
