// Cenários fechados do piloto. A cotação do pedido é um retrato do checkout fictício.
const titularA = 'f0000000-0000-4000-8000-000000000001';
const titularB = 'f0000000-0000-4000-8000-000000000002';
const compra = {
  lojaId: 'loja-b', vendedor: 'Loja B do piloto', produtoRef: 'prd-piloto-001',
  produto: 'Fone Arco · Preto · 128 g · Novo', itensCentavos: 25900, freteCentavos: 900,
};
const confirmacao = { id: 'conf-1', tipo: 'confirmacao', itensCentavos: 25900, freteCentavos: 900 };
const parcial = { id: 'estorno-1', tipo: 'estorno', itensCentavos: 5000, freteCentavos: 0 };
const restante = { id: 'estorno-2', tipo: 'estorno', itensCentavos: 20900, freteCentavos: 900 };
const eventosDoLojista = [
  ['B-001', [confirmacao, confirmacao]],
  ['B-002', [confirmacao, parcial, parcial, restante]],
  ['B-003', [{ ...confirmacao, itensCentavos: 26000 }]],
  ['B-004', [confirmacao, parcial, parcial]],
].flatMap(([referenciaLoja, eventos]) => eventos.map(evento => ({ ...evento, lojaId: 'loja-b', referenciaLoja })));

const pedidos = [
  { ...compra, titular: titularA, pedidoRef: 'ped-piloto-001', referenciaLoja: 'B-001',
    rastreio: { codigo: 'PILOTO-001', situacao: 'Em transporte' } },
  { ...compra, titular: titularA, pedidoRef: 'ped-piloto-002', referenciaLoja: 'B-002' },
  { ...compra, titular: titularB, pedidoRef: 'ped-piloto-003', referenciaLoja: 'B-003' },
  { ...compra, titular: titularB, pedidoRef: 'ped-piloto-004', referenciaLoja: 'B-004' },
];

const acoesPrevistas = [
  { acao: 'chat', nome: 'Falar com a loja', habilitada: false, motivo: 'A conversa com a loja ainda não está conectada.' },
  { acao: 'devolucao', nome: 'Pedir devolução', habilitada: false, motivo: 'O registro de devoluções ainda não está disponível.' },
  { acao: 'escalar', nome: 'Solicitar ajuda ao Jenios', habilitada: false, motivo: 'O encaminhamento com protocolo ainda não está disponível.' },
];

// Reconstitui um pedido a partir dos eventos da sua referência. Não grava nem paga comissão.
export function conciliarPedido(cotacao, eventos) {
  const recebidos = new Map();
  const historico = ['Aguardando confirmação da loja'];
  let confirmado = false;
  let emConferencia = false;
  let itensEstornados = 0;
  let freteEstornado = 0;
  for (const evento of eventos) {
    if (evento.referenciaLoja !== cotacao.referenciaLoja || evento.lojaId !== cotacao.lojaId) continue;
    const { id, tipo, itensCentavos, freteCentavos } = evento;
    const assinatura = JSON.stringify([tipo, itensCentavos, freteCentavos]);
    if (recebidos.has(id)) {
      if (recebidos.get(id) !== assinatura) emConferencia = true;
      if (emConferencia) break;
      continue;
    }
    recebidos.set(id, assinatura);
    if (!id || !Number.isSafeInteger(itensCentavos) || !Number.isSafeInteger(freteCentavos)
        || itensCentavos < 0 || freteCentavos < 0) {
      emConferencia = true;
      break;
    }
    if (tipo === 'confirmacao' && itensCentavos === cotacao.itensCentavos && freteCentavos === cotacao.freteCentavos) {
      if (!confirmado) historico.push('Confirmado pela loja');
      confirmado = true;
    } else if (tipo === 'estorno' && confirmado && itensCentavos + freteCentavos > 0
        && itensEstornados + itensCentavos <= cotacao.itensCentavos && freteEstornado + freteCentavos <= cotacao.freteCentavos) {
      itensEstornados += itensCentavos;
      freteEstornado += freteCentavos;
      historico.push(itensEstornados === cotacao.itensCentavos && freteEstornado === cotacao.freteCentavos
        ? 'Estornado' : 'Estorno parcial');
    } else {
      emConferencia = true;
      break;
    }
  }
  if (emConferencia) historico.push('Em conferência');
  return {
    estado: historico.at(-1), historico, estornoCentavos: itensEstornados + freteEstornado,
    baseComissaoCentavos: confirmado && !emConferencia ? cotacao.itensCentavos - itensEstornados : 0,
  };
}

// Chamado somente pelo servidor, depois de verificar a sessão.
export function consultarPedidos(titular, pedidoRef = null) {
  const proprios = pedidos.filter(pedido => pedido.titular === titular);
  function apresentar(pedido, detalhe) {
    const { estado, historico, estornoCentavos } = conciliarPedido(pedido, eventosDoLojista);
    const resumo = {
      pedidoRef: pedido.pedidoRef, lojaId: pedido.lojaId, vendedor: pedido.vendedor,
      produtoRef: pedido.produtoRef, produto: pedido.produto, estado,
      moeda: 'BRL', totalCentavos: pedido.itensCentavos + pedido.freteCentavos,
    };
    if (!detalhe) return resumo;
    return { ...resumo, historico, referenciaLoja: pedido.referenciaLoja, estornoCentavos,
      rastreio: pedido.rastreio ?? null, acoes: acoesPrevistas };
  }
  if (pedidoRef === null) return { pedidos: proprios.map(pedido => apresentar(pedido, false)) };
  const pedido = proprios.find(item => item.pedidoRef === pedidoRef);
  return pedido ? { pedido: apresentar(pedido, true) } : null;
}
