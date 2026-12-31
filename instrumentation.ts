export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  (await import('./lib/registro')).protegerRegistro();
  await import('./lib/conferir-ambiente');
}
