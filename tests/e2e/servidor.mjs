// Sobe um Postgres temporário e o site já compilado, para os testes de navegador.
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { subirPostgres } from '../../scripts/postgres-embutido.mjs';
import { PORTA_SMTP, subirCorreio } from '../apoio/correio.mjs';

const banco = await subirPostgres({ pasta: join(mkdtempSync(join(tmpdir(), 'guara-e2e-')), 'dados'), porta: 5598, guardar: false });
const cliente = banco.getPgClient();
await cliente.connect();
await migrate(drizzle(cliente), { migrationsFolder: 'drizzle' });
await cliente.end();
const desligarCorreio = await subirCorreio();

const site = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-H', '127.0.0.1', '-p', '3104'], {
  stdio: 'inherit',
  env: {
    ...process.env,
    NEXT_TELEMETRY_DISABLED: '1',
    NODE_OPTIONS: `--import ${new URL('../apoio/discord-no-servidor.mjs', import.meta.url)}`,
    SITE_URL: 'http://127.0.0.1:3104',
    DATABASE_URL: 'postgres://postgres:postgres@127.0.0.1:5598/postgres',
    BETTER_AUTH_SECRET: 'segredo-so-dos-testes-de-navegador-1234',
    DISCORD_CLIENT_ID: '123456789012345678',
    DISCORD_CLIENT_SECRET: 'segredo-de-teste',
    PIX_CHAVE: '00000000-0000-4000-8000-000000000000',
    PIX_NOME: 'GUARA CONFLICT',
    PIX_CIDADE: 'BRASILIA',
    BOT_SEGREDO: 'segredo-do-bot-so-dos-testes-1234567',
    SMTP_HOST: '127.0.0.1',
    SMTP_PORTA: String(PORTA_SMTP),
    SMTP_USUARIO: 'teste',
    SMTP_SENHA: 'teste',
    EMAIL_DE: 'Guará Conflict <nao-responda@exemplo.com.br>',
  },
});
site.on('exit', async (codigo) => {
  desligarCorreio();
  await banco.stop();
  process.exit(codigo ?? 1);
});
for (const sinal of ['SIGINT', 'SIGTERM']) process.on(sinal, () => site.kill('SIGTERM'));
