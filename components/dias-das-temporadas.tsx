'use client';

import { useActionState, useState } from 'react';
import { mudarDias } from '@/app/equipe/acoes';
import { dataDe, porExtensoComAno } from '@/lib/datas';

type Linha = { numero: number; nome: string; faltam: number };

export function DiasDasTemporadas({ hoje, maximo, linhas }: { /** Dia de hoje em Brasília, em número. */ hoje: number; maximo: number; linhas: Linha[] }) {
  const [r, enviar, enviando] = useActionState(mudarDias, null);
  const [valores, setValores] = useState(() => Object.fromEntries(linhas.map((l) => [l.numero, String(l.faltam)])));
  const [mexeu, setMexeu] = useState(false);
  const erro = r?.ok === false && !mexeu ? r : null;
  return (
    <form action={enviar} onSubmit={() => setMexeu(false)} style={{ gap: 26 }}>
      {linhas.map((l) => {
        const texto = valores[l.numero] ?? '';
        const n = /^\d{1,3}$/.test(texto) ? Number(texto) : null;
        const invalido = erro?.numero === l.numero;
        return (
          <div key={l.numero} className="pilha" style={{ gap: 8 }}>
            <label className="campo">
              Dias até a temporada {l.numero}, {l.nome}
              <input
                type="number"
                inputMode="numeric"
                name={`temporada-${l.numero}`}
                min={0}
                max={maximo}
                step={1}
                required
                value={texto}
                onChange={(e) => {
                  setMexeu(true);
                  setValores({ ...valores, [l.numero]: e.target.value });
                }}
                aria-invalid={invalido}
                style={{ maxWidth: 160, fontSize: 24, fontWeight: 700 }}
              />
            </label>
            <p className={invalido ? 'falta' : 'fraca'} role={invalido ? 'alert' : undefined}>
              {invalido
                ? erro!.erro
                : n === null || n > maximo
                  ? `Use um número de 0 a ${maximo}.`
                  : n === 0
                    ? l.faltam === 0
                      ? 'Começou hoje. Para adiar, digite outro número e salve.'
                      : 'Começa hoje, assim que você salvar.'
                    : `Começa em ${porExtensoComAno(dataDe(hoje + n))}, à meia-noite de Brasília.`}
            </p>
          </div>
        );
      })}
      <button className="bt" disabled={enviando}>
        Salvar dias
      </button>
      <p role="status">{r?.ok && !mexeu ? 'Salvo. O site já mostra a contagem nova.' : ''}</p>
    </form>
  );
}
