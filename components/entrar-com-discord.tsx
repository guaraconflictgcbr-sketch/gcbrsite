'use client';

import { useState } from 'react';

export function EntrarComDiscord({ voltar }: { voltar: string }) {
  const [indo, setIndo] = useState(false);
  const [erro, setErro] = useState('');

  async function entrar() {
    setIndo(true);
    setErro('');
    try {
      const r = await fetch('/api/auth/sign-in/social', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ provider: 'discord', callbackURL: voltar, errorCallbackURL: `/entrar?voltar=${encodeURIComponent(voltar)}` }),
      });
      if (r.ok) {
        const { url } = (await r.json()) as { url: string };
        window.location.href = url;
        return;
      }
      setErro(r.status === 429 ? 'Foram muitas tentativas seguidas. Espere um minuto e tente de novo.' : 'Não deu para abrir o Discord. Tente de novo.');
    } catch {
      setErro('Sem conexão com o site. Confira a internet e tente de novo.');
    }
    setIndo(false);
  }

  return (
    <>
      <button type="button" className="bt" onClick={entrar} disabled={indo}>
        {indo ? 'Abrindo o Discord' : 'Entrar com Discord'}
      </button>
      {erro && (
        <p className="falta" role="alert">
          {erro}
        </p>
      )}
    </>
  );
}
