'use client';

export default function Erro({ reset }: { error: Error; reset: () => void }) {
  return (
    <section className="faixa mapa">
      <div className="in pilha">
        <h1>Algo deu errado</h1>
        <p>O problema foi no site, não em você. Tente de novo em alguns segundos. Se continuar, avise a equipe no Discord.</p>
        <button type="button" className="bt" onClick={reset}>
          Tentar de novo
        </button>
      </div>
    </section>
  );
}
