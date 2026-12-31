const letras = { textAnchor: 'middle', fontSize: 54, fontWeight: 900, fill: '#f7e9d7', style: { fontStretch: '75%' } } as const;

const artes: Record<string, React.ReactNode> = {
  'patch-rhs': (
    <>
      <path d="M160 28L238 56V118C238 162 204 188 160 202C116 188 82 162 82 118V56Z" fill="#1b120d" />
      <path d="M160 42L226 66V118C226 153 198 175 160 188C122 175 94 153 94 118V66Z" fill="#b9481a" stroke="#f7e9d7" strokeWidth="3" strokeDasharray="7 5" />
      <text x="160" y="134" {...letras}>RHS</text>
    </>
  ),
  'patch-grs': (
    <>
      <path d="M160 24L236 68V156L160 200L84 156V68Z" fill="#1b120d" />
      <path d="M160 39L223 76V148L160 185L97 148V76Z" fill="#5c5f36" stroke="#f7e9d7" strokeWidth="3" strokeDasharray="7 5" />
      <text x="160" y="131" {...letras}>GRS</text>
    </>
  ),
  camiseta: (
    <>
      <path d="M122 34C138 54 182 54 198 34L252 62L232 108L210 98V200H110V98L88 108L68 62Z" fill="#1b120d" />
      <path d="M122 34C138 54 182 54 198 34L190 30C176 42 144 42 130 30Z" fill="#4a3022" />
      <path d="M210 98V200H190C200 168 202 130 198 84Z" fill="#0d0805" />
      <path d="M134 104H186V152H134Z" fill="none" stroke="#f2741f" strokeWidth="3" strokeDasharray="6 5" />
      <text x="160" y="125" textAnchor="middle" fontSize="15" fontWeight="700" fill="#f2741f">sua</text>
      <text x="160" y="143" textAnchor="middle" fontSize="15" fontWeight="700" fill="#f2741f">arte</text>
    </>
  ),
};

export function ArteDoItem({ id }: { id: string }) {
  return artes[id] ? (
    <svg viewBox="0 0 320 224" aria-hidden="true">
      {artes[id]}
    </svg>
  ) : null;
}
