import { notFound } from 'next/navigation';
import { pilotoLojasAtivo } from '../../../../lib/lojas/piloto.mjs';

export const dynamic = 'force-dynamic';
import Consulta from './Consulta';

export default async function PedidosPage({ params }) {
  if (!pilotoLojasAtivo()) notFound();
  const { pedidoRef } = await params;
  const referencia = (pedidoRef ?? []).join('/');
  return <Consulta key={referencia} referencia={referencia} />;
}
