import { notFound } from 'next/navigation';
import { pilotoLojasAtivo } from '../../../../lib/lojas/piloto.mjs';

export const dynamic = 'force-dynamic';
import Link from 'next/link';
import { estiloCatalogo } from '../../../../lib/lojas/catalogo.mjs';

export const metadata = { title: 'Fornecedores da China | Jenios' };
const diretorio = '/negocios/fornecedores-da-china';
// Os dados das fichas serão fornecidos por Paulo.
const fornecedores = [];

export default async function FornecedoresPage({ params }) {
  if (!pilotoLojasAtivo()) notFound();
  const { fornecedorRef } = await params;
  const referencia = (fornecedorRef ?? []).join('/');
  const fornecedor = fornecedores.find(item => item.fornecedorRef === referencia);
  return <main className="jenios-lojas">
    <style>{estiloCatalogo}</style>
    <small>Jenios · Negócios</small>
    {referencia ? <>
      <p><Link href={diretorio}>Fornecedores da China</Link></p>
      {fornecedor ? <>
        <h1>{fornecedor.nome}</h1>
        <p>{fornecedor.descricaoPtBr}</p>
        {fornecedor.demonstracaoUrl && <p><a href={fornecedor.demonstracaoUrl}>Ver demonstração</a></p>}
        {fornecedor.contatoUrl && <p><a href={fornecedor.contatoUrl}>Falar diretamente com o fornecedor</a></p>}
      </> : <h1>Fornecedor indisponível</h1>}
    </> : <>
      <h1>Fornecedores da China</h1>
      <p>Conheça tecnologias apresentadas pelos fornecedores e consulte seus canais de contato direto.</p>
      {fornecedores.length === 0 && <p>Ainda não há fornecedores cadastrados.</p>}
      {fornecedores.map(item => <article key={item.fornecedorRef}>
        <h2><Link href={diretorio + '/' + encodeURIComponent(item.fornecedorRef)}>{item.nome}</Link></h2>
        <p>{item.descricaoPtBr}</p>
      </article>)}
    </>}
  </main>;
}
