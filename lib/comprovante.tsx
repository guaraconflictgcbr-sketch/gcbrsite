import 'server-only';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import type { ReactNode } from 'react';
import { comHora } from '@/lib/datas';
import { reais } from '@/lib/dinheiro';
import { alturaDoComprovante, LARGURA_DO_COMPROVANTE, soLetrasDaFonte } from '@/lib/exibicao';
import type { Pedido } from '@/lib/pedidos';
import { mostrarReferencia } from '@/lib/referencia';

const PASTA = join(process.cwd(), 'node_modules/@fontsource');
let fontes: Promise<{ name: string; data: Buffer; weight: 400 | 700 }[]> | undefined;
const lerFontes = () =>
  (fontes ??= Promise.all([
    readFile(join(PASTA, 'archivo/files/archivo-latin-400-normal.woff')).then((data) => ({ name: 'Archivo', data, weight: 400 as const })),
    readFile(join(PASTA, 'archivo/files/archivo-latin-700-normal.woff')).then((data) => ({ name: 'Archivo', data, weight: 700 as const })),
    readFile(join(PASTA, 'archivo-narrow/files/archivo-narrow-latin-700-normal.woff')).then((data) => ({ name: 'Titulo', data, weight: 700 as const })),
  ]).catch((erro) => {
    fontes = undefined;
    throw erro;
  }));

const LINHA = '2px solid #d6bda3';
const FRACA = '#5f4433';

function Dado({ nome, children }: { nome: string; children: ReactNode }) {
  return (
    <div style={{ display: 'flex', height: 52, alignItems: 'center', fontSize: 28 }}>
      <div style={{ width: 230, color: FRACA }}>{nome}</div>
      <div style={{ fontWeight: 700 }}>{children}</div>
    </div>
  );
}

function situacao(p: Pedido): string {
  if (p.situacao === 'CANCELADO') return 'Pedido cancelado';
  return p.pagoEm ? `Pagamento confirmado em ${comHora(p.pagoEm)}` : 'Aguardando a equipe confirmar o pagamento';
}

/** Uma imagem com os itens e o valor do pedido, para o jogador mandar no Discord. Não leva o nome real. */
export async function comprovanteDoPedido(p: Pedido, site: string): Promise<ImageResponse> {
  const nicks = [
    ['Nick no jogo', soLetrasDaFonte(p.nickJogo)],
    ['ID no jogo', p.idJogo ?? ''],
    ['Discord', soLetrasDaFonte(p.discordNick)],
  ].filter(([, nick]) => nick);
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', background: '#f7e9d7', color: '#1b120d', fontFamily: 'Archivo' }}>
        <div style={{ display: 'flex', height: 96, flex: 'none', alignItems: 'center', justifyContent: 'space-between', padding: '0 64px', background: '#1b120d', color: '#f7e9d7' }}>
          <div style={{ fontFamily: 'Titulo', fontWeight: 700, fontSize: 42 }}>Guará Conflict</div>
          <div style={{ fontSize: 28 }}>Comprovante do pedido</div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', height: 216, flex: 'none', padding: '40px 64px 0' }}>
          <div style={{ fontFamily: 'Titulo', fontWeight: 700, fontSize: 92, lineHeight: 1 }}>{mostrarReferencia(p.referencia)}</div>
          <div style={{ marginTop: 18, fontSize: 28, color: FRACA }}>{situacao(p)}</div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', flex: 'none', margin: '0 64px', borderTop: LINHA }}>
          {p.itens.map((i) => (
            <div key={i.id} style={{ display: 'flex', height: 100, alignItems: 'center', justifyContent: 'space-between', borderBottom: LINHA }}>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <div style={{ fontSize: 34, fontWeight: 700 }}>{soLetrasDaFonte(i.nome)}</div>
                {i.quantidade > 1 && <div style={{ fontSize: 24, color: FRACA }}>{`${i.quantidade} unidades de ${reais(i.precoCentavos)}`}</div>}
              </div>
              <div style={{ fontSize: 34 }}>{reais(i.precoCentavos * i.quantidade)}</div>
            </div>
          ))}
          <div style={{ display: 'flex', height: 130, alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ fontSize: 34, fontWeight: 700 }}>Total</div>
            <div style={{ fontFamily: 'Titulo', fontWeight: 700, fontSize: 72 }}>{reais(p.totalCentavos)}</div>
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', flex: 1, padding: '14px 64px 0' }}>
          {nicks.map(([nome, nick]) => (
            <Dado key={nome} nome={nome!}>
              {nick}
            </Dado>
          ))}
          <Dado nome="Feito em">{comHora(p.criadoEm)}</Dado>
        </div>
        <div style={{ display: 'flex', height: 92, flex: 'none', alignItems: 'center', justifyContent: 'space-between', margin: '0 64px', borderTop: LINHA, fontSize: 24, color: FRACA }}>
          <div>Mostra o que foi pedido. Não prova o pagamento.</div>
          <div>{new URL(site).host}</div>
        </div>
      </div>
    ),
    {
      width: LARGURA_DO_COMPROVANTE,
      height: alturaDoComprovante(p.itens.length),
      fonts: await lerFontes(),
      headers: { 'cache-control': 'private, no-store', 'content-disposition': `inline; filename="comprovante-${mostrarReferencia(p.referencia)}.png"` },
    },
  );
}
