import type { Patente } from '@/content/produtos';

const estrela = (cx: number, cy: number, r: number) =>
  Array.from({ length: 10 }, (_, i) => {
    const raio = i % 2 ? r * 0.42 : r;
    const angulo = (Math.PI * i) / 5 - Math.PI / 2;
    return `${(cx + raio * Math.cos(angulo)).toFixed(1)},${(cy + raio * Math.sin(angulo)).toFixed(1)}`;
  }).join(' ');

const Estrela = ({ y, x = 23, r = 7, aro = false }: { y: number; x?: number; r?: number; aro?: boolean }) => (
  <>
    {aro && <circle cx={x} cy={y} r={r + 3.2} fill="none" stroke="#ffd594" strokeWidth="1.8" />}
    <polygon points={estrela(x, y, r)} fill="#ffd594" />
  </>
);

const desenhos: Record<Patente, React.ReactNode> = {
  Sargento: [30, 41, 52].map((y) => <path key={y} d={`M10 ${y}L23 ${y - 10}L36 ${y}V${y + 6}L23 ${y - 4}L10 ${y + 6}Z`} fill="#ffd594" />),
  Capitão: [24, 41, 58].map((y) => <Estrela key={y} y={y} />),
  Major: (
    <>
      <Estrela y={24} />
      <Estrela y={40} />
      <Estrela y={58} aro />
    </>
  ),
  Coronel: [20, 40, 60].map((y) => <Estrela key={y} y={y} r={6} aro />),
  General: (
    <>
      <Estrela y={20} r={8} />
      <Estrela y={38} x={14} r={8} />
      <Estrela y={38} x={32} r={8} />
      <path d="M9 52C14 62 32 62 37 52C36 66 28 70 23 70C18 70 10 66 9 52Z" fill="#ffd594" />
    </>
  ),
};

/** Platina de ombro com a patente do nível. Decorativa: o nome da patente está sempre no texto. */
export function Insignia({ patente }: { patente: Patente }) {
  return (
    <svg className="insignia" viewBox="0 0 46 76" aria-hidden="true">
      <path d="M2 10L23 1L44 10V75H2Z" fill="#5c5f36" stroke="#1b120d" strokeWidth="2" />
      <path d="M6 13L23 5.500L40 13V71H6Z" fill="none" stroke="#ffd594" strokeOpacity=".45" strokeWidth="1.200" strokeDasharray="3 2.200" />
      {desenhos[patente]}
    </svg>
  );
}
