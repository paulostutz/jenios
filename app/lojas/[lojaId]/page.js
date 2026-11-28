import { notFound } from 'next/navigation';
import { pilotoLojasAtivo } from '../../../lib/lojas/piloto.mjs';

export const dynamic = 'force-dynamic';
import Link from 'next/link';
import { emReais, estiloCatalogo, lojas, produtosDaLoja } from '../../../lib/lojas/catalogo.mjs';

export const metadata = { title: 'Vitrine da loja | Jenios' };

export default async function VitrinePage({ params }) {
  if (!pilotoLojasAtivo()) notFound();
  const { lojaId } = await params;
  const loja = lojas.find(item => item.lojaId === lojaId);
  return (
    <main className="jenios-lojas">
      <style>{estiloCatalogo}</style>
      <Link href="/lojas">Lojas e produtos</Link>
      {loja ? <>
        <h1>{loja.nome}</h1>
        <p>{loja.descricao} Atendimento de demonstração. {loja.atendimento}</p>
        <small>Vitrine fictícia · Frete e prazo por CEP na comparação.</small>
        <h2>Produtos da loja</h2>
        {produtosDaLoja(loja.lojaId).map(({ ofertaRef, produto, precoCentavos, disponivel, patrocinada }) => (
          <article key={ofertaRef}>
            <h3>{produto.modelo} · {produto.variante} · {produto.condicao}</h3>
            {patrocinada && <span className="patrocinio">Patrocinado</span>}
            <p>{emReais(precoCentavos)} antes do frete · {disponivel ? 'Disponível' : 'Esgotado'}</p>
            <Link href={'/produtos/' + produto.produtoRef}>Comparar ofertas de {produto.modelo} · {produto.variante} · {produto.condicao}</Link>
          </article>
        ))}
      </> : <h1>Loja não encontrada</h1>}
    </main>
  );
}
