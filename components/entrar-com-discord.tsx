'use client';

import { useState } from 'react';
import { useCarregou } from '@/lib/carregou';

/** Entra pelo Discord ou, com `conectar`, liga o Discord à conta de quem já entrou com e-mail. */
export function EntrarComDiscord({ voltar, conectar = false, className = 'bt' }: { voltar: string; conectar?: boolean; className?: string }) {
  const carregou = useCarregou();
  const [indo, setIndo] = useState(false);
  const [erro, setErro] = useState('');
  const [saiu, setSaiu] = useState(false);
  const entrada = `/entrar?voltar=${encodeURIComponent(voltar)}`;

  async function entrar() {
    setIndo(true);
    setErro('');
    setSaiu(false);
    try {
      const r = await fetch(`/api/auth/${conectar ? 'link-social' : 'sign-in/social'}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ provider: 'discord', callbackURL: voltar, errorCallbackURL: conectar ? voltar : entrada }),
      });
      if (r.ok) {
        const { url } = (await r.json()) as { url: string };
        window.location.href = url;
        return;
      }
      if (conectar && r.status === 401) setSaiu(true);
      else setErro(r.status === 429 ? 'Foram muitas tentativas seguidas. Espere um minuto e tente de novo.' : 'Não deu para abrir o Discord. Tente de novo.');
    } catch {
      setErro('Sem conexão com o site. Confira a internet e tente de novo.');
    }
    setIndo(false);
  }

  return (
    <>
      <button type="button" className={className} onClick={entrar} disabled={indo || !carregou} data-carregando={!carregou || undefined}>
        {indo ? 'Abrindo o Discord' : conectar ? 'Conectar o Discord' : 'Entrar com Discord'}
      </button>
      {(erro || saiu) && (
        <p className="falta" role="alert">
          {erro || (
            <>
              A sua sessão terminou. <a href={entrada}>Entre de novo</a> para conectar.
            </>
          )}
        </p>
      )}
    </>
  );
}
