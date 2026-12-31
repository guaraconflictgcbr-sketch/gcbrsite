import { ListaDeNovidades } from '@/components/lista-de-novidades';
import { novidades } from '@/content/novidades';
import { metadados } from '@/lib/pagina';

export const metadata = metadados('Novidades', 'O que mudou no servidor Guará Conflict: mods, loja, temporadas e avisos da equipe.');

export default function PaginaDeNovidades() {
  return (
    <section className="faixa">
      <div className="in lado">
        <h1>Novidades</h1>
        <ListaDeNovidades novidades={novidades} titulo="h2" />
      </div>
    </section>
  );
}
