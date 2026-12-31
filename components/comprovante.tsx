'use client';

import { useSyncExternalStore } from 'react';
import { avisar } from './balao';

const buscarImagem = async (endereco: string): Promise<Blob> => {
  const r = await fetch(endereco);
  if (!r.ok) throw new Error(`O comprovante respondeu ${r.status}`);
  return r.blob();
};

/** No celular dá para mandar a imagem direto ao Discord. No computador, copiar e colar no ticket é o caminho mais curto. */
function jeitoDeMandar(): 'compartilhar' | 'copiar' | null {
  const prova = new File([''], 'comprovante.png', { type: 'image/png' });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [prova] })) return 'compartilhar';
  return typeof ClipboardItem !== 'undefined' && navigator.clipboard ? 'copiar' : null;
}
const nuncaMuda = () => () => {};

export function Comprovante({ referencia, largura, altura, resumo }: { referencia: string; largura: number; altura: number; resumo: string }) {
  const endereco = `/pedidos/${referencia}/comprovante`;
  const arquivo = `comprovante-${referencia}.png`;
  const jeito = useSyncExternalStore(nuncaMuda, jeitoDeMandar, () => null);

  async function copiar() {
    try {
      // A imagem vai como promessa porque o Safari só aceita copiar no mesmo instante do clique.
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': buscarImagem(endereco) })]);
      avisar('Comprovante copiado. Cole no ticket.');
    } catch {
      avisar('Não deu para copiar. Use o botão de baixar.');
    }
  }

  async function compartilhar() {
    try {
      await navigator.share({ files: [new File([await buscarImagem(endereco)], arquivo, { type: 'image/png' })] });
    } catch (erro) {
      // Fechar a janela de compartilhar também cai aqui, e não é um problema.
      if (!(erro instanceof DOMException && erro.name === 'AbortError')) avisar('Não deu para compartilhar. Use o botão de baixar.');
    }
  }

  return (
    <div className="comprovante">
      {/* eslint-disable-next-line @next/next/no-img-element -- a imagem é privada e já sai no tamanho certo */}
      <img src={endereco} width={largura} height={altura} alt={`Comprovante do pedido ${referencia}: ${resumo}`} />
      <div className="par">
        <a className="bt" href={endereco} download={arquivo}>
          Baixar comprovante
        </a>
        {jeito === 'copiar' && (
          <button type="button" className="bt contorno" onClick={copiar}>
            Copiar imagem
          </button>
        )}
        {jeito === 'compartilhar' && (
          <button type="button" className="bt contorno" onClick={compartilhar}>
            Mandar no Discord
          </button>
        )}
      </div>
    </div>
  );
}
