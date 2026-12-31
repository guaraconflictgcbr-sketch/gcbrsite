import Link from 'next/link';
import { beneficiosDoNivel, DIAS_DE_VIP, vipDoNivel } from '@/content/produtos';
import { contarDias, hora, porExtenso } from '@/lib/datas';
import { reais } from '@/lib/dinheiro';
import type { Vip } from '@/lib/vip';
import { Adicionar } from './adicionar';
import { Dias } from './dias';
import { Insignia } from './insignia';

export function PainelDoVip({ vip }: { vip: Vip | null }) {
  const produto = vip && vipDoNivel(vip.nivel);
  if (!vip || !produto) {
    return (
      <Vazio titulo="Sem VIP">
        <p>Você ainda não tem VIP. Ele começa quando a equipe confirma o pagamento e vale {DIAS_DE_VIP} dias.</p>
        <Link className="bt" href="/loja">
          Ver os níveis
        </Link>
      </Vazio>
    );
  }
  if (!vip.ativo) {
    return (
      <Vazio titulo="VIP vencido">
        <p>
          Seu VIP {produto.titulo} venceu em {porExtenso(vip.venceEm)}.
        </p>
        <div className="par">
          <Adicionar id={produto.id}>
            Renovar por {DIAS_DE_VIP} dias, {reais(produto.precoCentavos)}
          </Adicionar>
          <Link className="bt contorno" href="/loja">
            Ver os níveis
          </Link>
        </div>
      </Vazio>
    );
  }
  const { faltam } = vip;
  const perto = faltam <= 3;
  const total = Math.max(DIAS_DE_VIP, faltam);
  const prazo = faltam === 0 ? `Vence hoje às ${hora(vip.venceEm)}` : `${perto ? 'Só ' : ''}${faltam === 1 ? 'falta' : 'faltam'} ${contarDias(faltam)}`;
  return (
    <section className="faixa vip mapa laranja" aria-label="Seu VIP">
      <div className="in lado meio">
        <div>
          <p style={{ fontSize: 19, fontWeight: 700 }}>Seu VIP</p>
          <div className="nome">
            <Insignia patente={produto.patente} />
            <h1 className="tit">{produto.titulo}</h1>
          </div>
          <Dias total={total} hoje={Math.min(total - faltam, total - 1)} rotulo={`${contarDias(faltam)} até vencer`} />
          <div className="dl">
            <b>{prazo.charAt(0).toUpperCase() + prazo.slice(1)}</b>
            <span>Vence em {porExtenso(vip.venceEm)}</span>
          </div>
        </div>
        <div>
          {perto && (
            <p className="av" style={{ marginBottom: 16 }}>
              Renove antes de vencer para não ficar sem o VIP. Os dias que restam continuam valendo.
            </p>
          )}
          <ul>
            {beneficiosDoNivel(produto.nivel).map((b) => (
              <li key={b.texto}>{b.texto}</li>
            ))}
          </ul>
          <Adicionar id={produto.id} className="bt preto">
            Renovar por mais {DIAS_DE_VIP} dias, {reais(produto.precoCentavos)}
          </Adicionar>
        </div>
      </div>
    </section>
  );
}

function Vazio({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="faixa vip mapa" aria-label="Seu VIP">
      <div className="in lado meio">
        <h1 className="tit">{titulo}</h1>
        <div className="pilha">{children}</div>
      </div>
    </section>
  );
}
