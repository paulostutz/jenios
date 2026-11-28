import { notFound } from 'next/navigation';
import { pilotoLojasAtivo } from '../../../lib/lojas/piloto.mjs';

export const dynamic = 'force-dynamic';
import Link from 'next/link';
import { compararOfertas, emReais, estiloCatalogo, produtos } from '../../../lib/lojas/catalogo.mjs';

export const metadata = { title: 'Comparar ofertas | Jenios' };

export default async function ProdutoPage({ params, searchParams }) {
  if (!pilotoLojasAtivo()) notFound();
  const { produtoRef } = await params;
  const consulta = await searchParams;
  const produto = produtos.find(item => item.produtoRef === produtoRef);
  const cep = typeof consulta.cep === 'string' ? consulta.cep.trim() : '';
  const { ofertas, cepValido } = compararOfertas(produtoRef, cep);
  return (
    <main className="jenios-lojas">
      <style>{estiloCatalogo}</style>
      <Link href="/lojas?tipo=produtos">Buscar produtos</Link>
      {produto ? <>
        <h1>{produto.modelo}</h1>
        <p>{produto.variante} · {produto.condicao}</p>
        <p>Perguntar ao Atlas · Em preparação</p>
        <small>Ofertas fictícias · Para experimentar, use 01001-000 ou 30130-000.</small>
        <form action={'/produtos/' + produto.produtoRef} method="get">
          <label>CEP de entrega
            <input name="cep" type="text" inputMode="numeric" autoComplete="postal-code"
              placeholder="00000-000" maxLength={9} defaultValue={cep} aria-invalid={Boolean(cep && !cepValido)} />
          </label>
          <button type="submit">Comparar pelo CEP</button>
        </form>
        {!cep && <p>Informe o CEP para comparar o total com frete e o prazo.</p>}
        {cep && !cepValido && <p role="alert">Informe um CEP com oito dígitos.</p>}
        <h2>Ofertas por vendedor</h2>
        {ofertas.map(oferta => <article key={oferta.ofertaRef}>
          <h3><Link href={'/lojas/' + oferta.lojaId}>{oferta.vendedor}</Link></h3>
          {oferta.melhorPreco && <mark>Melhor preço</mark>}
          {oferta.patrocinada && <span className="patrocinio">Patrocinado</span>}
          <p>{oferta.disponivel ? 'Disponível' : 'Esgotado'} · Produto {emReais(oferta.precoCentavos)}</p>
          {oferta.totalCentavos !== null && <>
            <p>Frete {emReais(oferta.freteCentavos)} · {oferta.diasUteis} dias úteis</p>
            <p><strong>Total {emReais(oferta.totalCentavos)}</strong></p>
          </>}
          {cepValido && oferta.disponivel && oferta.totalCentavos === null &&
            <p>Frete, prazo e total indisponíveis para este CEP.</p>}
        </article>)}
      </> : <h1>Produto indisponível</h1>}
    </main>
  );
}
