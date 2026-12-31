import { BuscaDeMods } from '@/components/busca-de-mods';
import { modsDoSite } from '@/lib/conteudo-do-site';
import { metadados } from '@/lib/pagina';

export const metadata = metadados('Mods', 'Os mods que entraram, foram atualizados e saíram do servidor Guará Conflict, com busca pelo nome.');

export default async function PaginaDeMods() {
  const grupos = await modsDoSite();
  return (
    <section className="faixa">
      <div className="in">
        <header className="cabeca">
          <h1>Mods</h1>
          <p className="fraca">O que entrou, o que foi atualizado e o que saiu do servidor. Copie o nome para achar o mod no Workshop.</p>
        </header>
        {!grupos ? <p>A lista não carregou agora. Tente de novo em instantes.</p> : grupos.some((g) => g.mods.length) ? <BuscaDeMods grupos={grupos} /> : <p>A lista de mods está vazia por enquanto.</p>}
      </div>
    </section>
  );
}
