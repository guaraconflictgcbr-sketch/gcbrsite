'use client';

import { useState } from 'react';
import { beneficiosDoNivel, vips } from '@/content/produtos';
import { reais } from '@/lib/dinheiro';
import { Adicionar } from './adicionar';
import { Insignia } from './insignia';
import { Sim } from './marca-de-sim';

/** A comparação dos VIPs em telas estreitas: um nível por vez, com destaque para o que muda. */
export function EscolhaDeNivel() {
  const [escolhido, setEscolhido] = useState(2);
  const vip = vips[escolhido]!;
  const anterior = vips[escolhido - 1];
  return (
    <div className="esc">
      <div className="nv" role="group" aria-label="Nível de VIP">
        {vips.map((v, i) => (
          <button key={v.id} type="button" aria-pressed={i === escolhido} aria-label={`Nível ${v.nivel}, ${v.titulo}`} onClick={() => setEscolhido(i)}>
            {v.nivel}
          </button>
        ))}
      </div>
      <div aria-live="polite">
        <div className="cab">
          <Insignia patente={vip.patente} />
          <h2 className="tit">{vip.titulo}</h2>
          <b>{reais(vip.precoCentavos)}</b>
        </div>
        <ul>
          {beneficiosDoNivel(vip.nivel).map((b) => (
            <li key={b.texto} className={b.novo ? 'n' : undefined}>
              <Sim decorativo />
              <span>{b.texto}</span>
            </li>
          ))}
        </ul>
        {anterior && <p style={{ marginBottom: 18 }}>Em destaque, o que muda em relação ao {anterior.titulo}.</p>}
      </div>
      <Adicionar id={vip.id} className="bt largo">
        Adicionar ao carrinho
      </Adicionar>
    </div>
  );
}
