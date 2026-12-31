import { ListaDeNovidades } from '@/components/lista-de-novidades';
import { novidadesDoSite } from '@/lib/conteudo-do-site';
import { metadados } from '@/lib/pagina';

export const metadata = metadados('Novidades', 'O que mudou no servidor Guará Conflict: mods, loja, temporadas e avisos da equipe.');

export default async function PaginaDeNovidades() {
  const novidades = await novidadesDoSite();
  return (
    <section className="faixa">
      <div className="in lado">
        <h1>Novidades</h1>
        {novidades?.length ? <ListaDeNovidades novidades={novidades} titulo="h2" /> : <p>{novidades ? 'Nenhuma novidade por enquanto.' : 'As novidades não carregaram agora. Tente de novo em instantes.'}</p>}
      </div>
    </section>
  );
}
