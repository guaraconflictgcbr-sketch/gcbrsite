export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  const { ambiente } = await import('@/lib/ambiente');
  try {
    ambiente();
  } catch (erro) {
    console.error(erro instanceof Error ? erro.message : erro);
    process.exit(1);
  }
}
