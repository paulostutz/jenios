// Catálogo público de demonstração. Cada referência identifica modelo, variante e condição.
export const lojas = [
  { lojaId: 'loja-a', nome: 'Loja A do piloto', descricao: 'Áudio e acessórios.', atendimento: 'Segunda a sexta, das 9h às 17h.' },
  { lojaId: 'loja-b', nome: 'Loja B do piloto', descricao: 'Fones novos e usados.', atendimento: 'Segunda a sábado, das 9h às 18h.' },
  { lojaId: 'loja-c', nome: 'Loja C do piloto', descricao: 'Áudio e automação residencial.', atendimento: 'Segunda a sexta, das 10h às 18h.' },
];

export const produtos = [
  { produtoRef: 'prd-piloto-001', modelo: 'Fone Arco', variante: 'Preto · 128 g', condicao: 'Novo' },
  { produtoRef: 'prd-piloto-002', modelo: 'Fone Arco', variante: 'Branco · 128 g', condicao: 'Novo' },
  { produtoRef: 'prd-piloto-003', modelo: 'Fone Arco', variante: 'Preto · 128 g', condicao: 'Usado' },
  { produtoRef: 'prd-piloto-004', modelo: 'Central de automação Nexo', variante: 'Wi-Fi · 4 canais', condicao: 'Novo' },
];

const ofertas = [
  { ofertaRef: 'of-a1', lojaId: 'loja-a', produtoRef: 'prd-piloto-001', precoCentavos: 24900, disponivel: true, patrocinada: true },
  { ofertaRef: 'of-b1', lojaId: 'loja-b', produtoRef: 'prd-piloto-001', precoCentavos: 25900, disponivel: true },
  { ofertaRef: 'of-c1', lojaId: 'loja-c', produtoRef: 'prd-piloto-001', precoCentavos: 21900, disponivel: false },
  { ofertaRef: 'of-a2', lojaId: 'loja-a', produtoRef: 'prd-piloto-002', precoCentavos: 24900, disponivel: true },
  { ofertaRef: 'of-b3', lojaId: 'loja-b', produtoRef: 'prd-piloto-003', precoCentavos: 17900, disponivel: true },
  { ofertaRef: 'of-c4', lojaId: 'loja-c', produtoRef: 'prd-piloto-004', precoCentavos: 16900, disponivel: true },
];

// Cotações fixas do piloto em centavos e dias úteis. CEPs sem entrada não têm cotação.
const entregas = {
  '01001000': { 'loja-a': { freteCentavos: 3000, diasUteis: 3 }, 'loja-b': { freteCentavos: 900, diasUteis: 2 } },
  '30130000': { 'loja-a': { freteCentavos: 500, diasUteis: 2 }, 'loja-b': { freteCentavos: 2300, diasUteis: 4 } },
};

const reais = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
export const emReais = centavos => reais.format(centavos / 100);

function textoDeBusca(texto) {
  return texto.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('pt-BR').trim();
}

export function buscarCatalogo(consulta = '') {
  const termos = textoDeBusca(consulta).match(/[\p{L}\p{N}]+/gu) ?? [];
  const corresponde = texto => {
    const palavras = textoDeBusca(texto).split(/[^\p{L}\p{N}]+/u);
    return termos.every(termo => palavras.some(palavra => termo.length === 1 ? palavra === termo : palavra.startsWith(termo)));
  };
  return {
    lojas: lojas.filter(loja => corresponde(loja.nome + ' ' + loja.descricao)),
    produtos: produtos.filter(item => corresponde([item.modelo, item.variante, item.condicao].join(' '))),
  };
}

export function produtosDaLoja(lojaId) {
  return ofertas.filter(oferta => oferta.lojaId === lojaId).map(oferta => ({
    ...oferta, produto: produtos.find(item => item.produtoRef === oferta.produtoRef),
  }));
}

export function compararOfertas(produtoRef, cep = '') {
  const valido = typeof cep === 'string' && /^\d{5}-?\d{3}$/.test(cep);
  const regiao = valido ? entregas[cep.replace('-', '')] : null;
  const linhas = ofertas.filter(item => item.produtoRef === produtoRef).map(item => {
    const cotacao = item.disponivel ? regiao?.[item.lojaId] : null;
    return {
      ...item,
      vendedor: lojas.find(loja => loja.lojaId === item.lojaId).nome,
      patrocinada: item.patrocinada === true,
      moeda: 'BRL',
      freteCentavos: cotacao?.freteCentavos ?? null,
      diasUteis: cotacao?.diasUteis ?? null,
      totalCentavos: cotacao ? item.precoCentavos + cotacao.freteCentavos : null,
    };
  });
  linhas.sort((a, b) => Number(b.disponivel) - Number(a.disponivel)
    || (a.totalCentavos ?? Number.MAX_SAFE_INTEGER) - (b.totalCentavos ?? Number.MAX_SAFE_INTEGER)
    || a.vendedor.localeCompare(b.vendedor, 'pt-BR'));
  const menorTotal = linhas[0]?.totalCentavos ?? null;
  return {
    cepValido: valido,
    ofertas: linhas.map(item => ({ ...item, melhorPreco: menorTotal !== null && item.totalCentavos === menorTotal })),
  };
}

// Estilo restrito às três páginas deste catálogo.
export const estiloCatalogo = `
  .jenios-lojas {max-width:56rem;min-height:100vh;margin:auto;padding:clamp(1rem,4vw,3rem);box-sizing:border-box;background:#f7f7f2;color:#172b2b;font:1rem/1.5 system-ui,sans-serif}
  .jenios-lojas h1 {font-size:clamp(2rem,5vw,3rem);line-height:1.1;margin:.8rem 0}
  .jenios-lojas h2 {margin:1.4rem 0 .6rem}.jenios-lojas h3,.jenios-lojas article p {margin:.35rem 0}
  .jenios-lojas a {color:#005b52;text-underline-offset:3px}.jenios-lojas small {color:#455b55}
  .jenios-lojas form {display:flex;align-items:end;gap:.7rem;flex-wrap:wrap;margin:1rem 0}
  .jenios-lojas label {display:grid;gap:.2rem;font-weight:600;max-width:100%}
  .jenios-lojas input,.jenios-lojas select,.jenios-lojas button {font:inherit;padding:.55rem .75rem;border:1px solid #648279;border-radius:.45rem;box-sizing:border-box;max-width:100%}
  .jenios-lojas button {background:#005b52;color:white;cursor:pointer}
  .jenios-lojas article {margin:.6rem 0;padding:.9rem 1.1rem;background:white;border:1px solid #b7c9c2;border-radius:.65rem}
  .jenios-lojas mark,.jenios-lojas .patrocinio {display:inline-block;margin-right:.5rem;border-radius:.3rem;padding:.1rem .45rem;font-size:.88rem}
  .jenios-lojas mark {background:#daefe1;color:#135236}.jenios-lojas .patrocinio {background:#fff0c8;color:#634200}
`;
