// Um Postgres para desenvolver, sem instalar nada. Os dados ficam em .banco-local.
import { subirPostgres } from './postgres-embutido.mjs';

const porta = Number(process.env.PORTA_BANCO ?? 5499);
const servidor = await subirPostgres({ pasta: '.banco-local', porta, guardar: true });
console.log(`Banco em postgres://postgres:postgres@127.0.0.1:${porta}/postgres. Ctrl+C desliga.`);

for (const sinal of ['SIGINT', 'SIGTERM']) {
  process.on(sinal, async () => {
    await servidor.stop();
    process.exit(0);
  });
}
