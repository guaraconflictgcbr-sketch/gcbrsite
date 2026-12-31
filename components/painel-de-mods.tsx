'use client';

import { startTransition, useActionState, useState } from 'react';
import { gravarMod, incluirMods, removerMod } from '@/app/equipe/acoes';
import { porExtenso } from '@/lib/datas';
import { aoEnviar, NAO_SALVOU, semPerder } from '@/lib/formulario';
import type { GrupoDeMods, Mod } from '@/lib/mods';

type Opcoes = Pick<GrupoDeMods, 'grupo' | 'titulo'>[];

const Grupos = ({ opcoes, ...resto }: { opcoes: Opcoes } & React.ComponentProps<'select'>) => (
  <select name="grupo" {...resto}>
    {opcoes.map((o) => (
      <option key={o.grupo} value={o.grupo}>
        {o.titulo}
      </option>
    ))}
  </select>
);

const incluir = semPerder(incluirMods, { ok: false, erro: NAO_SALVOU });
const mudar = semPerder(gravarMod, { ok: false, erro: NAO_SALVOU });
const tirar = semPerder<Awaited<ReturnType<typeof gravarMod>>>(async (_, dados) => {
  await removerMod(dados);
  return null;
}, { ok: false, erro: NAO_SALVOU });

const contar = (n: number, um: string, varios: string) => (n ? [`${n} ${n === 1 ? um : varios}`] : []);

export function PainelDeMods({ grupos, hoje }: { grupos: GrupoDeMods[]; hoje: string }) {
  return (
    <div className="lado">
      <Incluir opcoes={grupos} hoje={hoje} />
      <div style={{ display: 'grid', gap: 36, alignContent: 'start' }}>
        {grupos.map((g) => (
          <section key={g.id} aria-labelledby={`painel-${g.id}`}>
            <h2 id={`painel-${g.id}`} style={{ marginBottom: 12 }}>
              {g.titulo}
            </h2>
            {g.mods.length ? (
              <ul className="ped">
                {g.mods.map((m) => (
                  <Linha key={`${m.id}-${m.nome}-${m.data}`} mod={m} grupo={g.grupo} opcoes={grupos} />
                ))}
              </ul>
            ) : (
              <p className="fraca">Nenhum. O site esconde grupos vazios.</p>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}

function Incluir({ opcoes, hoje }: { opcoes: Opcoes; hoje: string }) {
  const [nomes, setNomes] = useState('');
  const [grupo, setGrupo] = useState<string>(opcoes[0]!.grupo);
  const [data, setData] = useState(hoje);
  const [r, enviar, enviando] = useActionState(async (antes: Awaited<ReturnType<typeof incluirMods>>, dados: FormData) => {
    const resposta = await incluir(antes, dados);
    if (resposta?.ok) setNomes('');
    return resposta;
  }, null);
  return (
    <form onSubmit={aoEnviar(enviar)} style={{ alignContent: 'start' }}>
      <label className="campo">
        Nomes dos mods
        <small className="fraca">Um por linha. Um mod que já está na lista só muda de grupo.</small>
        <textarea name="nomes" rows={4} value={nomes} onChange={(e) => setNomes(e.target.value)} required />
      </label>
      <label className="campo">
        Grupo
        <Grupos opcoes={opcoes} value={grupo} onChange={(e) => setGrupo(e.target.value)} />
      </label>
      <label className="campo">
        Data (opcional)
        <input type="date" name="data" value={data} onChange={(e) => setData(e.target.value)} />
      </label>
      <button className="bt" disabled={enviando}>
        Adicionar mods
      </button>
      <p role="status">{r?.ok ? `Salvo: ${[...contar(r.novos, 'novo', 'novos'), ...contar(r.movidos, 'atualizado', 'atualizados')].join(' e ')}.` : ''}</p>
      {r?.ok === false && (
        <p className="av erro" role="alert">
          {r.erro}
        </p>
      )}
    </form>
  );
}

function Linha({ mod, grupo, opcoes }: { mod: Mod; grupo: string; opcoes: Opcoes }) {
  const [r, enviar, enviando] = useActionState((antes: Awaited<ReturnType<typeof gravarMod>>, dados: FormData) => (dados.has('tirar') ? tirar : mudar)(antes, dados), null);
  const [nome, setNome] = useState(mod.nome);
  const [novoGrupo, setNovoGrupo] = useState(grupo);
  const [data, setData] = useState(mod.data ?? '');
  const pedirParaTirar = () => {
    const dados = new FormData();
    dados.set('id', mod.id);
    dados.set('tirar', '1');
    startTransition(() => enviar(dados));
  };
  return (
    <li>
      <details className="mudar">
        <summary aria-label={`Editar ${mod.nome}`}>
          <span>
            <b>{mod.nome}</b>
            {mod.data && <span className="fraca"> em {porExtenso(mod.data)}</span>}
          </span>
          <span className="lk">Editar</span>
        </summary>
        <form onSubmit={aoEnviar(enviar)}>
          <input type="hidden" name="id" value={mod.id} />
          <label className="campo">
            Nome
            <input name="nome" value={nome} onChange={(e) => setNome(e.target.value)} maxLength={80} required />
          </label>
          <label className="campo">
            Grupo
            <Grupos opcoes={opcoes} value={novoGrupo} onChange={(e) => setNovoGrupo(e.target.value)} />
          </label>
          <label className="campo">
            Data (opcional)
            <input type="date" name="data" value={data} onChange={(e) => setData(e.target.value)} />
          </label>
          {r?.ok === false && (
            <p className="falta" role="alert">
              {r.erro}
            </p>
          )}
          <div className="par">
            <button className="bt" disabled={enviando}>
              Salvar
            </button>
            <button type="button" className="bt contorno" onClick={pedirParaTirar} disabled={enviando}>
              Tirar da lista
            </button>
          </div>
        </form>
      </details>
    </li>
  );
}
