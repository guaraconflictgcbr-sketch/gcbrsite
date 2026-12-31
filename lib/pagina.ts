import type { Metadata } from 'next';

export const NOME = 'Guará Conflict';
const IMAGEM = { url: '/compartilhar.png', width: 1200, height: 630, alt: 'Guará Conflict, servidor brasileiro de Arma Reforger' };

/** Título, descrição e prévia de compartilhamento de uma página. */
export const metadados = (titulo: string, descricao: string, tipo: 'website' | 'article' = 'website'): Metadata => ({
  title: titulo,
  description: descricao,
  openGraph: { title: titulo, description: descricao, siteName: NOME, locale: 'pt_BR', type: tipo, images: [IMAGEM] },
  twitter: { card: 'summary_large_image', title: titulo, description: descricao, images: [IMAGEM.url] },
});

/** Páginas de conta e do painel não vão para buscadores. */
export const paginaPrivada = (titulo: string): Metadata => ({ title: titulo, robots: { index: false, follow: false } });
