'use client';

import { useActionState } from 'react';
import { salvarNick } from '@/app/perfil/acoes';

export function NickNoJogo({ nick }: { nick: string }) {
  const [r, enviar, enviando] = useActionState(salvarNick, null);
  return (
    <form action={enviar}>
      <label className="campo">
        Nick no jogo
        <input name="nickJogo" defaultValue={r?.ok ? r.nick : nick} key={r?.ok ? r.nick : nick} maxLength={40} autoComplete="off" aria-invalid={r?.ok === false} />
      </label>
      <button className="bt" disabled={enviando}>
        Salvar nick
      </button>
      <p role="status" className={r?.ok === false ? 'falta' : undefined}>
        {r?.ok ? 'Nick salvo.' : r?.erro}
      </p>
    </form>
  );
}
