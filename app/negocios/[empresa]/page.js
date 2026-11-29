import {notFound, redirect} from 'next/navigation';
import {empresas, empresaPorId} from '../empresas.mjs';

export const dynamicParams = false;
export const generateStaticParams = () => empresas.map(({id}) => ({empresa:id}));

export default async function EmpresaPage({params}) {
  const item=empresaPorId((await params).empresa);
  if (!item) notFound();
  redirect(item.acesso);
}
