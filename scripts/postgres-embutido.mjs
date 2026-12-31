// Um Postgres de verdade, que vem junto com as dependências de desenvolvimento. Não precisa instalar nada.
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import EmbeddedPostgres from 'embedded-postgres';

/** `guardar` mantém os dados na pasta depois de parar. */
export async function subirPostgres({ pasta, porta, guardar }) {
  const servidor = new EmbeddedPostgres({
    databaseDir: pasta,
    port: porta,
    user: 'postgres',
    password: 'postgres',
    persistent: guardar,
    initdbFlags: ['--encoding=UTF8', '--locale=C'],
    postgresFlags: ['-c', 'listen_addresses=127.0.0.1'],
    onLog: () => {},
  });
  if (!existsSync(join(pasta, 'PG_VERSION'))) await servidor.initialise();
  await servidor.start();
  return servidor;
}
