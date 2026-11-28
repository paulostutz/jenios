import { notFound } from 'next/navigation';
import { pilotoLojasAtivo } from '../../../lib/lojas/piloto.mjs';
import Link from 'next/link';
import Navbar, { Atalhos } from './Navbar';

export const dynamic = 'force-dynamic';

const negocios = [
  ['chefe', 'Chefe Substituto', 'Assistência digital pessoal e para empresas.'],
  ['letter', 'Letter', 'Plataforma de serviços financeiros. O acesso pela conta Jenios está em preparação.'],
  ['treino', 'Treino Possível', 'Plataforma de treinos. O acesso pelo Jenios está em preparação.'],
  ['kivoryn', 'Kivoryn Technologies', 'Área institucional da empresa de tecnologia.'],
];

export default function Inicio() {
  if (!pilotoLojasAtivo()) notFound();
  const comLojas = true;

  return (
    <>
    <Navbar />
    <main className="jn-home">
      <section className="jn-search" style={{ background: 'linear-gradient(115deg, #31205d, #6d28d9)', borderTop: '4px solid #8b5cf6' }}>
        <h1>Início</h1>
        {comLojas ? (
          <form action="/lojas" method="get">
            <label htmlFor="busca-jenios">Buscar lojas e produtos</label>
            <div className="jn-search-row">
              <input id="busca-jenios" type="search" name="q" placeholder="Nome da loja ou do produto" />
              <button type="submit">Buscar</button>
            </div>
            <Link href="/lojas" prefetch={false}>Explorar lojas e produtos →</Link>
          </form>
        ) : <p>Lojas e produtos <span>· Catálogo em preparação</span></p>}
      </section>

      <Atalhos comLojas={comLojas} />

      <section id="negocios" className="jn-section">
        <h2>Negócios</h2>
        <div className="jn-grid">
          {negocios.map(([id, nome, descricao]) => (
            <details className="jn-business" key={id} id={id}>
              <summary>{nome}</summary>
              <p>{descricao}</p>
            </details>
          ))}
          <Link className="jn-business" href="/negocios/fornecedores-da-china" prefetch={false}>Fornecedores da China</Link>
        </div>
      </section>
    </main>
    </>
  );
}
