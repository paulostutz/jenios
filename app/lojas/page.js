import { notFound } from 'next/navigation';
import { pilotoLojasAtivo } from '../../lib/lojas/piloto.mjs';

export const dynamic = 'force-dynamic';
import Link from 'next/link';
import { buscarCatalogo, estiloCatalogo } from '../../lib/lojas/catalogo.mjs';

export const metadata = { title: 'Lojas e produtos | Jenios' };

export default async function LojasPage({ searchParams }) {
  if (!pilotoLojasAtivo()) notFound();
  const consulta = await searchParams;
  const q = typeof consulta.q === 'string' ? consulta.q.trim() : '';
  const tipo = ['lojas', 'produtos'].includes(consulta.tipo) ? consulta.tipo : 'todos';
  const resultado = buscarCatalogo(q);
  return (
    <main className="jenios-lojas">
      <style>{estiloCatalogo}</style>
      <small>Jenios · Catálogo de demonstração com dados fictícios</small>
      <h1>Lojas e produtos</h1>
      <form action="/lojas" method="get">
        <label>Buscar por nome ou característica
          <input type="search" name="q" defaultValue={q} placeholder="Loja, modelo ou variante" />
        </label>
        <label>Mostrar
          <select name="tipo" defaultValue={tipo}>
            <option value="todos">Lojas e produtos</option>
            <option value="lojas">Lojas</option>
            <option value="produtos">Produtos</option>
          </select>
        </label>
        <button type="submit">Buscar</button>
      </form>
      {tipo !== 'produtos' && <section>
        <h2>Lojas</h2>
        {resultado.lojas.length === 0 && <p>Nenhuma loja encontrada.</p>}
        {resultado.lojas.map(loja => <article key={loja.lojaId}>
          <h3><Link href={'/lojas/' + loja.lojaId}>{loja.nome}</Link></h3>
          <p>{loja.descricao}</p>
        </article>)}
      </section>}
      {tipo !== 'lojas' && <section>
        <h2>Produtos</h2>
        {resultado.produtos.length === 0 && <p>Nenhum produto encontrado.</p>}
        {resultado.produtos.map(item => <article key={item.produtoRef}>
          <h3><Link href={'/produtos/' + item.produtoRef}>{item.modelo} · {item.variante} · {item.condicao}</Link></h3>
        </article>)}
      </section>}
    </main>
  );
}
