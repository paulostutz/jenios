import { pilotoLojasAtivo, pilotoLojasIndisponivel } from '../../../../lib/lojas/piloto.mjs';
import { compararOfertas, produtos } from '../../../../lib/lojas/catalogo.mjs';

export const dynamic = 'force-dynamic';

export function GET(request) {
  if (!pilotoLojasAtivo()) return pilotoLojasIndisponivel();
  const parametros = new URL(request.url).searchParams;
  const produtoRef = parametros.get('produtoRef');
  if (!produtoRef) return Response.json({ ficticio: true, erro: 'Informe a referência do produto.' }, { status: 400 });
  const produto = produtos.find(item => item.produtoRef === produtoRef);
  if (!produto) return Response.json({ ficticio: true, erro: 'Produto indisponível.' }, { status: 404 });
  const cep = (parametros.get('cep') ?? '').trim();
  const resultado = compararOfertas(produtoRef, cep);
  if (cep && !resultado.cepValido) return Response.json({ ficticio: true, erro: 'Informe um CEP com oito dígitos.' }, { status: 400 });
  return Response.json({ ficticio: true, produto, ...resultado });
}
