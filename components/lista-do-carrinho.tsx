'use client';

import { DIAS_DE_VIP, MAXIMO_POR_ITEM } from '@/content/produtos';
import { mudarQuantidade, resumo, type Carrinho } from '@/lib/carrinho';
import { reais } from '@/lib/dinheiro';

export function ListaDoCarrinho({ carrinho }: { carrinho: Carrinho }) {
  return (
    <ul className="carrinho">
      {resumo(carrinho).linhas.map(({ id, quantidade, produto }) => {
        const nome = produto?.nome ?? 'Item que saiu da loja';
        return (
          <li key={id}>
            <div>
              <b>{nome}</b>
              <br />
              {!produto ? <span className="falta">Remova para fechar o pedido</span> : `${reais(produto.precoCentavos)}${produto.tipo === 'vip' ? `, ${DIAS_DE_VIP} dias` : ''}`}
            </div>
            {produto?.tipo === 'item' ? (
              <div className="qt">
                <button type="button" onClick={() => mudarQuantidade(id, quantidade - 1)} aria-label={`Tirar um ${nome}`}>
                  −
                </button>
                <span>{quantidade}</span>
                <button type="button" onClick={() => mudarQuantidade(id, quantidade + 1)} aria-label={`Mais um ${nome}`} disabled={quantidade >= MAXIMO_POR_ITEM}>
                  +
                </button>
              </div>
            ) : (
              <button type="button" className="lk" onClick={() => mudarQuantidade(id, 0)} aria-label={`Remover ${nome}`}>
                Remover
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
