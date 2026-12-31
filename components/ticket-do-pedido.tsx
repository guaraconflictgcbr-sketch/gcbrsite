'use client';

import { useRouter } from 'next/navigation';
import { useActionState, useEffect, useState } from 'react';
import { abrirTicket } from '@/app/pedidos/[ref]/acoes';

type Props = { referencia: string; estado: 'nenhum' | 'esperando' | 'aberto' | 'falhou'; link: string | null; erro: string };

const INTERVALO_MS = 3000;
const DEMORA_MS = 45_000;

/** O bot abre o canal. Enquanto isso, a página pergunta de tempos em tempos se já abriu. */
export function TicketDoPedido({ referencia, estado, link, erro }: Props) {
  const { refresh } = useRouter();
  const [r, enviar, enviando] = useActionState(abrirTicket, null);
  const [demorou, setDemorou] = useState(false);

  useEffect(() => {
    if (estado !== 'esperando') return;
    const repetir = setInterval(refresh, INTERVALO_MS);
    const demora = setTimeout(() => {
      setDemorou(true);
      clearInterval(repetir);
    }, DEMORA_MS);
    return () => {
      clearInterval(repetir);
      clearTimeout(demora);
      setDemorou(false);
    };
  }, [estado, refresh]);

  const botao = (texto: string, classe = 'bt') => (
    <form action={enviar}>
      <input type="hidden" name="referencia" value={referencia} />
      <button className={classe} disabled={enviando}>
        {texto}
      </button>
    </form>
  );

  return (
    <div className="pilha">
      {estado === 'nenhum' && botao('Abrir meu ticket')}
      {estado === 'esperando' && (
        <p role="status">{demorou ? 'O bot está demorando. Ele ainda vai tentar, mas você também pode abrir o ticket à mão, logo abaixo.' : 'Abrindo o seu ticket no Discord…'}</p>
      )}
      {estado === 'aberto' && link && (
        <>
          <p role="status">O seu ticket está aberto, já com os dados do pedido.</p>
          <a className="bt" href={link} target="_blank" rel="noopener">
            Ir para o ticket
          </a>
          {botao('O ticket sumiu? Abrir outro', 'lk')}
        </>
      )}
      {estado === 'falhou' && (
        <>
          <p className="falta" role="alert">
            {erro}
          </p>
          {botao('Tentar de novo')}
        </>
      )}
      {r?.erro && (
        <p className="falta" role="alert">
          {r.erro}
        </p>
      )}
    </div>
  );
}
