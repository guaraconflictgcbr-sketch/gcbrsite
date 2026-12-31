'use client';

import { useState } from 'react';
import type { GrupoDeMods } from '@/content/mods';
import { porExtenso } from '@/lib/datas';
import { Copiar } from './copiar';

const simples = (texto: string) => texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export function BuscaDeMods({ grupos }: { grupos: GrupoDeMods[] }) {
  const [busca, setBusca] = useState('');
  const termo = simples(busca.trim());
  const visiveis = grupos.map((g) => ({ ...g, mods: g.mods.filter((m) => simples(m.nome).includes(termo)) })).filter((g) => g.mods.length);
  const total = visiveis.reduce((n, g) => n + g.mods.length, 0);
  return (
    <>
      <div className="busca">
        <label className="campo">
          Buscar pelo nome
          <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} autoComplete="off" />
        </label>
        <p className="fraca" role="status" style={{ paddingBottom: 12 }}>
          {total === 1 ? '1 mod' : `${total} mods`}
        </p>
      </div>
      {total === 0 ? (
        <div className="pilha" style={{ marginTop: 32 }}>
          <p>Nenhum mod com “{busca.trim()}” no nome.</p>
          <button type="button" className="bt contorno" onClick={() => setBusca('')}>
            Limpar a busca
          </button>
        </div>
      ) : (
        <div className="grupos copia">
          {visiveis.map((g) => (
            <section key={g.id} aria-labelledby={g.id}>
              <h2 id={g.id}>{g.titulo}</h2>
              <ul>
                {g.mods.map((m) => (
                  <li key={m.nome}>
                    <span>
                      {m.nome}
                      {m.data && <small>Em {porExtenso(m.data)}</small>}
                    </span>
                    <Copiar className="lk" texto={m.nome} aviso={`${m.nome} copiado`} rotulo={`Copiar o nome ${m.nome}`}>
                      Copiar
                    </Copiar>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </>
  );
}
