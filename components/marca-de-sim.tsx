export function Sim({ decorativo = false }: { decorativo?: boolean }) {
  return (
    <svg className="ck" viewBox="0 0 20 20" {...(decorativo ? { 'aria-hidden': true } : { role: 'img', 'aria-label': 'Sim' })}>
      <path d="M3 10.5 8 15.5 17 5" fill="none" stroke="#f2741f" strokeWidth="3.2" />
    </svg>
  );
}
