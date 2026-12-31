import { emailLigado } from '@/lib/ambiente';
import { auth } from '@/lib/auth';
import { atenderConta } from '@/lib/rotas-de-conta';

type Contexto = { params: Promise<{ tudo: string[] }> };

const atender = async (pedido: Request, { params }: Contexto) => atenderConta(auth(), emailLigado(), (await params).tudo.join('/'), pedido);

export { atender as GET, atender as POST };
