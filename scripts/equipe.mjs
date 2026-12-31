// Dá ou tira a marca de equipe. Só quem administra o servidor roda isto; nenhuma tela do site muda a marca.
//   npm run equipe -- lista
//   npm run equipe -- dar 123456789012345678
//   npm run equipe -- tirar 123456789012345678
import { existsSync } from 'node:fs';
import pg from 'pg';

const [acao, discordId] = process.argv.slice(2);
const usoCerto = acao === 'lista' || (['dar', 'tirar'].includes(acao) && /^\d{15,22}$/.test(discordId ?? ''));
if (!usoCerto) {
  console.error('Use: npm run equipe -- lista | dar <identificador do Discord> | tirar <identificador do Discord>');
  process.exit(1);
}
if (!process.env.DATABASE_URL && existsSync('.env.local')) process.loadEnvFile('.env.local');
const cliente = new pg.Client({ connectionString: process.env.DATABASE_URL });
await cliente.connect();
try {
  if (acao === 'lista') {
    const { rows } = await cliente.query(
      `select u.nome, c.identificador from usuario u join conta c on c.usuario_id = u.id and c.provedor = 'discord' where u.equipe order by u.nome`,
    );
    console.log(rows.length ? rows.map((r) => `${r.identificador}  ${r.nome}`).join('\n') : 'Ninguém está marcado como equipe.');
  } else {
    const { rows } = await cliente.query(
      `update usuario u set equipe = $1, atualizado_em = now() from conta c where c.usuario_id = u.id and c.provedor = 'discord' and c.identificador = $2 returning u.nome`,
      [acao === 'dar', discordId],
    );
    if (rows.length) console.log(`${rows[0].nome} ${acao === 'dar' ? 'agora é da equipe' : 'não é mais da equipe'}.`);
    else {
      console.error('Nenhuma conta com esse identificador. A pessoa precisa entrar no site com o Discord uma vez antes.');
      process.exitCode = 1;
    }
  }
} finally {
  await cliente.end();
}
