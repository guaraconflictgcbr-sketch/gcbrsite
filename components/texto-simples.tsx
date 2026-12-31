import { lerTexto } from '@/lib/texto';

export function TextoSimples({ texto }: { texto: string }) {
  return (
    <div className="texto">
      {lerTexto(texto).map((b, i) =>
        b.tipo === 'lista' ? (
          <ul key={i}>
            {b.itens.map((item, n) => (
              <li key={n}>{item}</li>
            ))}
          </ul>
        ) : b.tipo === 'subtitulo' ? (
          <h2 key={i}>{b.texto}</h2>
        ) : (
          <p key={i}>{b.texto}</p>
        ),
      )}
    </div>
  );
}
