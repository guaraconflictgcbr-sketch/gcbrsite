import type { Metadata, Viewport } from 'next';
import { Archivo } from 'next/font/google';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Balao } from '@/components/balao';
import { GavetaDoCarrinho } from '@/components/gaveta-do-carrinho';
import { Menu } from '@/components/menu';
import { DISCORD, WHATSAPP } from '@/content/contatos';
import { metadados, NOME } from '@/lib/pagina';
import { contaAtual } from '@/lib/sessao';
import './globals.css';

const fonte = Archivo({ subsets: ['latin'], axes: ['wdth'], variable: '--fonte', display: 'swap' });

export async function generateMetadata(): Promise<Metadata> {
  const titulo = `${NOME}, servidor brasileiro de Arma Reforger`;
  return {
    ...metadados(titulo, 'Servidor PVE brasileiro de Arma Reforger. Veja a temporada atual, os mods, as histórias e a loja de VIPs.'),
    metadataBase: new URL(process.env.SITE_URL || 'http://localhost:3004'),
    title: { default: titulo, template: `%s | ${NOME}` },
  };
}

export const viewport: Viewport = { themeColor: '#1b120d', colorScheme: 'dark' };

export default async function Layout({ children }: { children: ReactNode }) {
  const conta = await contaAtual();
  return (
    <html lang="pt-BR" className={fonte.variable}>
      <body>
        <a className="bt sol pular" href="#conteudo">
          Ir para o conteúdo
        </a>
        <header className="topo">
          <div className="in">
            <Link className="marca" href="/">
              {NOME}
            </Link>
            <Menu />
            <div className="acoes">
              <GavetaDoCarrinho entrou={!!conta} />
              {conta?.equipe && (
                <Link className="bt contorno" href="/equipe">
                  Equipe
                </Link>
              )}
              {conta ? (
                <Link className="bt nick" href="/perfil">
                  <span className="so-leitor">Perfil de </span>
                  <span>{conta.nick}</span>
                </Link>
              ) : (
                <Link className="bt" href="/entrar">
                  Entrar
                </Link>
              )}
            </div>
          </div>
        </header>
        <main id="conteudo">{children}</main>
        <footer className="rod">
          <div className="in">
            <a className="lk" href={DISCORD} target="_blank" rel="noopener">
              Discord
            </a>
            <a className="lk" href={WHATSAPP} target="_blank" rel="noopener">
              WhatsApp
            </a>
            <Link className="lk" href="/temporada">
              Temporadas
            </Link>
            <Link className="lk" href="/privacidade">
              Privacidade
            </Link>
            <p>Site da comunidade Guará Conflict, sem ligação com a Bohemia Interactive. Arma Reforger é uma marca dela.</p>
          </div>
        </footer>
        <Balao />
      </body>
    </html>
  );
}
