import { DISCORD } from '@/content/contatos';
import { metadados } from '@/lib/pagina';

export const metadata = metadados('Privacidade', 'Quais dados o site do Guará Conflict guarda, para quê, por quanto tempo e como pedir para apagar.');

export default function Privacidade() {
  return (
    <section className="faixa">
      <div className="in">
        <header className="cabeca">
          <h1>Privacidade</h1>
          <p className="fraca">Guardamos só o necessário para entregar o que você compra. Quem só visita o site não precisa informar nada.</p>
        </header>
        <div className="texto">
          <h2>O que guardamos</h2>
          <ul>
            <li>
              <b>Ao entrar com o Discord:</b> o identificador da sua conta, o nick e o endereço do avatar. Não pedimos nem recebemos seu e-mail, sua senha ou a lista dos seus servidores.
            </li>
            <li>
              <b>No perfil:</b> o seu nick no jogo.
            </li>
            <li>
              <b>Ao fechar um pedido:</b> o seu nome real, o nick no jogo, o nick do Discord, os itens, o valor e as datas.
            </li>
          </ul>
          <h2>Para que serve</h2>
          <p>O nome real serve para a equipe encontrar o seu Pix no extrato. Os nicks servem para entregar os itens e o VIP. Não vendemos nem usamos esses dados para propaganda.</p>
          <h2>Quem vê</h2>
          <p>Você e a equipe do servidor. O pagamento é feito no aplicativo do seu banco: o site não recebe os dados da sua conta bancária. Se você abrir um ticket pelo site, o bot escreve nele a referência, os itens, o valor e os seus nicks. O nome real não vai.</p>
          <h2>Por quanto tempo</h2>
          <p>Os dados ficam guardados enquanto a sua conta existir no site. As cópias de segurança do banco de dados são apagadas depois de 14 dias.</p>
          <h2>Cookies</h2>
          <p>Usamos só o cookie que mantém você na sua conta. O carrinho fica guardado no seu próprio navegador. Não há cookies de propaganda nem de estatística.</p>
          <h2>Como apagar</h2>
          <p>
            Abra um ticket no{' '}
            <a href={DISCORD} target="_blank" rel="noopener">
              nosso Discord
            </a>{' '}
            pedindo a exclusão. A equipe apaga a sua conta, os pedidos e o histórico do VIP. Isso não pode ser desfeito e encerra um VIP que ainda esteja valendo.
          </p>
        </div>
      </div>
    </section>
  );
}
