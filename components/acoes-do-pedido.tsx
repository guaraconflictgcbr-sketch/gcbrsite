'use client';

import { useActionState, useEffect, useRef } from 'react';
import { mudarPedido } from '@/app/equipe/acoes';
import type { Situacao } from '@/lib/db/esquema';

type Props = { referencia: string; situacao: Situacao; valor: string; codigo: string; nomeReal: string };

/** Botões do painel. Toda mudança passa por uma janela de conferência. */
export function AcoesDoPedido(props: Props) {
  const { situacao } = props;
  const [resposta, enviar, enviando] = useActionState(mudarPedido, null);
  const janelas = { PAGO: useRef<HTMLDialogElement>(null), ENTREGUE: useRef<HTMLDialogElement>(null), CANCELADO: useRef<HTMLDialogElement>(null) };
  const { PAGO, ENTREGUE, CANCELADO } = janelas;

  useEffect(() => {
    // A situação mudou, por esta pessoa ou por outra: a janela aberta já não vale.
    for (const janela of [PAGO, ENTREGUE, CANCELADO]) janela.current?.close();
  }, [situacao, PAGO, ENTREGUE, CANCELADO]);

  const campos = (para: Situacao) => (
    <>
      <input type="hidden" name="referencia" value={props.referencia} />
      <input type="hidden" name="de" value={situacao} />
      <input type="hidden" name="para" value={para} />
    </>
  );
  const voltar = (janela: React.RefObject<HTMLDialogElement | null>) => (
    <button type="button" className="bt contorno" onClick={() => janela.current?.close()}>
      Voltar
    </button>
  );

  return (
    <div className="pilha">
      {resposta?.erro && (
        <p className="av erro" role="alert">
          {resposta.erro}
        </p>
      )}
      <div className="par">
        {situacao === 'AGUARDANDO' && (
          <button type="button" className="bt" onClick={() => PAGO.current?.showModal()}>
            Confirmar pagamento
          </button>
        )}
        {situacao === 'PAGO' && (
          <button type="button" className="bt" onClick={() => ENTREGUE.current?.showModal()}>
            Marcar como entregue
          </button>
        )}
        {(situacao === 'AGUARDANDO' || situacao === 'PAGO') && (
          <button type="button" className="bt contorno" onClick={() => CANCELADO.current?.showModal()}>
            Cancelar pedido
          </button>
        )}
      </div>

      <dialog ref={PAGO} className="janela claro" aria-labelledby="titulo-pago">
        <h2 id="titulo-pago">O Pix está no extrato?</h2>
        <p style={{ marginTop: 12 }}>Compare com o extrato do banco. O comprovante sozinho não prova que o dinheiro entrou.</p>
        <dl className="ficha" style={{ marginTop: 16 }}>
          <div>
            <dt>Valor</dt>
            <dd>{props.valor}</dd>
          </div>
          <div>
            <dt>Nome de quem pagou</dt>
            <dd>{props.nomeReal}</dd>
          </div>
          <div>
            <dt>Referência</dt>
            <dd>{props.codigo}</dd>
          </div>
        </dl>
        <form action={enviar}>
          {campos('PAGO')}
          <div className="par">
            <button className="bt" disabled={enviando}>
              Sim, o Pix entrou
            </button>
            {voltar(PAGO)}
          </div>
        </form>
      </dialog>

      <dialog ref={ENTREGUE} className="janela claro" aria-labelledby="titulo-entregue">
        <h2 id="titulo-entregue">Já entregou tudo?</h2>
        <p style={{ marginTop: 12 }}>Depois de marcar como entregue, o pedido não pode mais ser cancelado pelo site.</p>
        <form action={enviar}>
          {campos('ENTREGUE')}
          <div className="par">
            <button className="bt" disabled={enviando}>
              Sim, foi entregue
            </button>
            {voltar(ENTREGUE)}
          </div>
        </form>
      </dialog>

      <dialog ref={CANCELADO} className="janela claro" aria-labelledby="titulo-cancelar">
        <h2 id="titulo-cancelar">Cancelar o pedido?</h2>
        <p style={{ marginTop: 12 }}>
          Não dá para reabrir. {situacao === 'PAGO' && 'O VIP deste pedido sai da conta, e a devolução do Pix é feita por fora, no banco.'}
        </p>
        <form action={enviar}>
          {campos('CANCELADO')}
          <label className="campo">
            Motivo
            <small className="fraca">O jogador também vê.</small>
            <textarea name="motivo" rows={3} maxLength={300} required />
          </label>
          <div className="par">
            <button className="bt preto" disabled={enviando}>
              Cancelar pedido
            </button>
            {voltar(CANCELADO)}
          </div>
        </form>
      </dialog>
    </div>
  );
}
