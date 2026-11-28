import { pilotoLojasAtivo, pilotoLojasIndisponivel } from '../../../../lib/lojas/piloto.mjs';
import { socialContext } from '../../social/auth.mjs';
import { consultarPedidos } from '../../../../lib/lojas/pedidos.mjs';

export const dynamic = 'force-dynamic';
// A verificação do titular também precisa consultar a sessão a cada requisição.
export const fetchCache = 'force-no-store';

function resposta(dados, status = 200) {
  return Response.json({ ficticio: true, ...dados }, {
    status, headers: { 'Cache-Control': 'private, no-store', Vary: 'Authorization' },
  });
}

export async function GET(request) {
  if (!pilotoLojasAtivo()) return pilotoLojasIndisponivel();
  try {
    const sessao = await socialContext(request);
    if (sessao.error) {
      return resposta({ erro: sessao.status === 401 ? 'Sessão necessária ou inválida.' : 'Consulta indisponível.' }, sessao.status);
    }
    const referencia = new URL(request.url).searchParams.get('pedidoRef');
    const dados = consultarPedidos(sessao.userId, referencia);
    return dados ? resposta(dados) : resposta({ erro: 'Pedido indisponível.' }, 404);
  } catch {
    return resposta({ erro: 'Consulta indisponível.' }, 503);
  }
}
