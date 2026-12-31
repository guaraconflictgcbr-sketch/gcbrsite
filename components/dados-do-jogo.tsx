'use client';

import { useActionState, useEffect, useRef } from 'react';
import { salvarJogo, type RespostaDosDados } from '@/app/perfil/acoes';
import { CampoDoId } from './id-do-jogo';

async function salvar(antes: RespostaDosDados, dados: FormData): Promise<RespostaDosDados> {
  try {
    return await salvarJogo(antes, dados);
  } catch {
    return { ok: false, erros: { geral: 'Não deu para salvar. Confira a internet e tente de novo.' }, escrito: { nick: String(dados.get('nickJogo') ?? ''), id: String(dados.get('idJogo') ?? '') } };
  }
}

export function DadosDoJogo({ nick, id }: { nick: string; id: string }) {
  const [r, enviar, enviando] = useActionState(salvar, null);
  const formulario = useRef<HTMLFormElement>(null);
  const falha = r?.ok === false ? r : null;
  const atual = falha ? falha.escrito : r?.ok ? r : { nick, id };
  useEffect(() => {
    if (r?.ok === false) formulario.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [r]);
  return (
    <form action={enviar} ref={formulario}>
      <label className="campo">
        Nick no jogo
        <input name="nickJogo" aria-label="Nick no jogo" defaultValue={atual.nick} key={atual.nick} maxLength={40} autoComplete="off" aria-invalid={!!falha?.erros.nick} aria-describedby={falha?.erros.nick ? 'erro-nick' : undefined} />
        {falha?.erros.nick && (
          <span className="falta" id="erro-nick">
            {falha.erros.nick}
          </span>
        )}
      </label>
      <CampoDoId valor={atual.id} key={`id-${atual.id}`} erro={falha?.erros.id} />
      <button className="bt" disabled={enviando}>
        Salvar dados do jogo
      </button>
      <p role="status" className={falha ? 'falta' : undefined}>
        {r?.ok ? 'Dados salvos.' : falha && (falha.erros.geral ?? 'Nada foi salvo. Confira o que está marcado acima.')}
      </p>
    </form>
  );
}
