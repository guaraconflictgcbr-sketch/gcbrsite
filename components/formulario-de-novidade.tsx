'use client';

import { useActionState, useState } from 'react';
import { gravarNovidade } from '@/app/equipe/acoes';
import { aoEnviar, NAO_SALVOU, semPerder } from '@/lib/formulario';
import { TextoSimples } from './texto-simples';

type Campos = { titulo: string; data: string; resumo: string; texto: string; linkTexto: string; linkEndereco: string };
type Inicial = Campos & { id: string; lidoEm: string; publicada: boolean };

const salvar = semPerder(gravarNovidade, { ok: false, erro: NAO_SALVOU, campos: {} });

/** `criada`: a pessoa acabou de criar esta novidade e foi trazida para cá. */
export function FormularioDeNovidade({ inicial, podeAvisar, criada = false }: { inicial: Inicial; podeAvisar: boolean; criada?: boolean }) {
  const [r, enviar, enviando] = useActionState(salvar, null);
  // Os campos ficam aqui para o texto não se perder quando o servidor recusa.
  const [campos, setCampos] = useState<Campos>(inicial);
  const [publicada, setPublicada] = useState(inicial.publicada);
  const [avisar, setAvisar] = useState(false);
  const erros = r?.ok === false ? r.campos : {};

  const ligar = (nome: keyof Campos) => ({
    name: nome,
    value: campos[nome],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setCampos({ ...campos, [nome]: e.target.value }),
    'aria-invalid': !!erros[nome],
    'aria-describedby': erros[nome] ? `erro-${nome}` : undefined,
  });
  const erro = (nome: keyof Campos) =>
    erros[nome] && (
      <span id={`erro-${nome}`} className="falta">
        {erros[nome]}
      </span>
    );

  return (
    <div className="dupla">
      <form onSubmit={aoEnviar(enviar)} style={{ gap: 20 }}>
        <input type="hidden" name="id" value={inicial.id} />
        <input type="hidden" name="lidoEm" value={inicial.lidoEm} />
        <label className="campo">
          Título
          <input {...ligar('titulo')} maxLength={90} required />
          {erro('titulo')}
        </label>
        <label className="campo">
          Data
          <input type="date" {...ligar('data')} required style={{ maxWidth: 220 }} />
          {erro('data')}
        </label>
        <label className="campo">
          Resumo
          <small className="fraca">Uma ou duas frases. Aparece na lista e no aviso do Discord.</small>
          <textarea rows={2} {...ligar('resumo')} maxLength={220} required />
          {erro('resumo')}
        </label>
        <label className="campo">
          Texto
          <small className="fraca">Pule uma linha para separar parágrafos. Comece com “- ” para fazer lista e com “## ” para fazer subtítulo.</small>
          <textarea rows={12} {...ligar('texto')} maxLength={8000} required />
          {erro('texto')}
        </label>
        <fieldset className="opcional">
          <legend>Botão no fim do texto (opcional)</legend>
          <label className="campo">
            Texto do botão
            <input {...ligar('linkTexto')} maxLength={40} placeholder="Abrir a loja" />
            {erro('linkTexto')}
          </label>
          <label className="campo">
            Endereço do botão
            <input {...ligar('linkEndereco')} maxLength={300} placeholder="/loja" inputMode="url" autoCapitalize="none" />
            {erro('linkEndereco')}
          </label>
        </fieldset>
        <div>
          <label className="marcar">
            <input type="checkbox" name="publicada" checked={publicada} onChange={(e) => setPublicada(e.target.checked)} />
            Mostrar no site
          </label>
          {podeAvisar && (
            <label className="marcar">
              <input type="checkbox" name="avisar" checked={avisar && publicada} disabled={!publicada} onChange={(e) => setAvisar(e.target.checked)} />
              <span>
                Avisar no Discord
                <br />
                <small className="fraca">O bot publica o título, o resumo e o link. Acontece uma vez só.</small>
              </span>
            </label>
          )}
        </div>
        <button className="bt" disabled={enviando}>
          Salvar
        </button>
        <p role="status">{r?.ok ? r.aviso : criada && !r ? `Salvo. ${inicial.publicada ? 'Já está no site.' : 'Está guardada, fora do site.'}` : ''}</p>
        {r?.ok === false && (
          <p className="av erro" role="alert">
            {r.erro}
          </p>
        )}
      </form>
      <section aria-label="Como vai ficar" className="previa">
        <p className="fraca">Como vai ficar</p>
        <h2 style={{ margin: '10px 0' }}>{campos.titulo || 'Título'}</h2>
        <p className="fraca" style={{ marginBottom: 22 }}>
          {campos.resumo || 'Resumo'}
        </p>
        <TextoSimples texto={campos.texto} />
        {campos.linkTexto && (
          <span className="bt" style={{ marginTop: 24 }}>
            {campos.linkTexto}
          </span>
        )}
      </section>
    </div>
  );
}
