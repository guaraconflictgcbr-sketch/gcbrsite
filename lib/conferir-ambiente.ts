import { ambiente } from '@/lib/ambiente';

// Importado ao iniciar o servidor: sem configuração completa, ele não sobe.
try {
  ambiente();
} catch (erro) {
  console.error(erro instanceof Error ? erro.message : erro);
  process.exit(1);
}
