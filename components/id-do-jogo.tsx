import { EXEMPLO_DE_ID } from '@/lib/id-do-jogo';

/** O campo do ID do Arma Reforger, com o caminho para achar o número dentro do jogo. */
export function CampoDoId({ valor, erro }: { valor: string; erro?: string }) {
  return (
    <div className="pilha id-do-jogo">
      <label className="campo">
        ID do Arma Reforger
        <small className="fraca" id="ajuda-id">
          Tem este formato: <span className="mono">{EXEMPLO_DE_ID}</span>
        </small>
        <input
          name="idJogo"
          aria-label="ID do Arma Reforger"
          className="mono"
          defaultValue={valor}
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          maxLength={80}
          aria-invalid={!!erro}
          aria-describedby={erro ? 'ajuda-id erro-id' : 'ajuda-id'}
        />
        {erro && (
          <span className="falta" id="erro-id">
            {erro}
          </span>
        )}
      </label>
      <details open={!valor}>
        <summary className="lk">Como achar o meu ID</summary>
        <ol>
          <li>Abra o Arma Reforger e fique no menu principal.</li>
          <li>Escolha o botão com o seu nome, o do seu perfil.</li>
          <li>A janela que abre mostra o seu ID, chamado de “Identity ID”.</li>
          <li>
            <b>No PC</b>, aperte o botão de copiar ao lado dele e cole aqui. <b>No Xbox e no PlayStation</b> não há esse botão: tire uma foto da tela e digite com calma.
          </li>
        </ol>
        <p className="fraca">O ID muda de uma plataforma para outra. Use o da plataforma em que você joga no servidor.</p>
      </details>
    </div>
  );
}
