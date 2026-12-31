'use client';

import { useRouter } from 'next/navigation';
import { avisar } from './balao';

export function Sair() {
  const router = useRouter();
  async function sair() {
    const r = await fetch('/api/auth/sign-out', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' }).catch(() => null);
    if (!r?.ok) return avisar('Não deu para sair agora. Tente de novo.');
    router.push('/');
    router.refresh();
  }
  return (
    <button type="button" className="lk" onClick={sair}>
      Sair da conta
    </button>
  );
}
