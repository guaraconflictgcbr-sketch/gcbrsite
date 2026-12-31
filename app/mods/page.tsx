import { BuscaDeMods } from '@/components/busca-de-mods';
import { gruposDeMods } from '@/content/mods';
import { metadados } from '@/lib/pagina';

export const metadata = metadados('Mods', 'Os mods que entraram, foram atualizados e saíram do servidor Guará Conflict, com busca pelo nome.');

export default function PaginaDeMods() {
  return (
    <section className="faixa">
      <div className="in">
        <header className="cabeca">
          <h1>Mods</h1>
          <p className="fraca">O que entrou, o que foi atualizado e o que saiu do servidor. Copie o nome para achar o mod no Workshop.</p>
        </header>
        <BuscaDeMods grupos={gruposDeMods} />
      </div>
    </section>
  );
}
