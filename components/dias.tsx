/** Uma marca por dia: os que passaram, o de hoje e os que faltam. */
export function Dias({ total, hoje, rotulo }: { total: number; /** Posição de hoje, começando em 0. */ hoje: number; rotulo: string }) {
  return (
    <div className="ticks" role="img" aria-label={rotulo}>
      {Array.from({ length: total }, (_, i) => (
        <i key={i} className={i === hoje ? 'h' : i < hoje ? 'f' : undefined} />
      ))}
    </div>
  );
}
