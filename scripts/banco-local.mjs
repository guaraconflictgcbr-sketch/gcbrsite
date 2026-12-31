// Um Postgres para desenvolver, sem instalar nada. Os dados ficam em .banco-local.
import { PGlite } from '@electric-sql/pglite';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';

const porta = Number(process.env.PORTA_BANCO ?? 5499);
const db = await PGlite.create(process.env.PASTA_BANCO ?? '.banco-local');
const servidor = new PGLiteSocketServer({ db, port: porta, host: '127.0.0.1', maxConnections: 20 });
await servidor.start();
console.log(`Banco em postgres://postgres:postgres@127.0.0.1:${porta}/postgres`);

async function parar() {
  await servidor.stop();
  await db.close();
  process.exit(0);
}
process.on('SIGINT', parar);
process.on('SIGTERM', parar);
