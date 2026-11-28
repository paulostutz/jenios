'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { emReais, estiloCatalogo } from '../../../../lib/lojas/catalogo.mjs';
import { supabase } from '../../../../lib/supabase';

export default function Consulta({ referencia }) {
  const [dados, setDados] = useState(null);
  const [aviso, setAviso] = useState('Verificando sua sessão…');
  useEffect(() => {
    if (!supabase) {
      setAviso('Consulta indisponível. A sessão do piloto ainda não está configurada.');
      return;
    }
    let pendente;
    const { data } = supabase.auth.onAuthStateChange((_evento, sessao) => {
      pendente?.abort();
      setDados(null);
      if (!sessao?.access_token || sessao.user.is_anonymous) {
        setAviso('Entre na sua conta para consultar seus pedidos.');
        return;
      }
      const consulta = new AbortController();
      pendente = consulta;
      setAviso('Consultando seus pedidos…');
      const filtro = referencia ? '?pedidoRef=' + encodeURIComponent(referencia) : '';
      async function carregar() {
        try {
          const resposta = await fetch('/api/lojas/pedidos' + filtro, {
            headers: { Authorization: 'Bearer ' + sessao.access_token }, cache: 'no-store', signal: consulta.signal,
          });
          const corpo = await resposta.json();
          if (consulta.signal.aborted) return;
          if (resposta.ok) {
            setDados(corpo);
            setAviso('');
          } else {
            setAviso(corpo.erro || 'Consulta indisponível.');
          }
        } catch {
          if (!consulta.signal.aborted) setAviso('Não foi possível consultar seus pedidos.');
        }
      }
      void carregar();
    });
    return () => { pendente?.abort(); data.subscription.unsubscribe(); };
  }, [referencia]);

  const pedido = dados?.pedido;
  return <main className="jenios-lojas">
    <style>{estiloCatalogo}</style>
    {referencia && <Link href="/minha-conta/pedidos">Meus pedidos</Link>}
    <h1>{referencia ? 'Detalhe do pedido' : 'Meus pedidos'}</h1>
    <small>Pedidos fictícios · Consulta de demonstração</small>
    {aviso && <p role="status">{aviso}</p>}
    {dados?.pedidos?.length === 0 && <p>Nenhum pedido encontrado para sua conta.</p>}
    {dados?.pedidos?.map(item => <article key={item.pedidoRef}>
      <h2><Link href={'/minha-conta/pedidos/' + item.pedidoRef}>{item.pedidoRef}</Link></h2>
      <p>{item.produto}</p><p>{item.vendedor} · {item.estado} · {emReais(item.totalCentavos)}</p>
    </article>)}
    {pedido && <>
      <article>
        <h2>{pedido.pedidoRef}</h2>
        <p>{pedido.produto}</p><p>{pedido.vendedor} · Referência na loja {pedido.referenciaLoja}</p>
        <p>{pedido.estado} · Total original {emReais(pedido.totalCentavos)}</p>
        {pedido.estornoCentavos > 0 && <p>Estorno simulado {emReais(pedido.estornoCentavos)}</p>}
        {pedido.estado === 'Em conferência' && <p>A confirmação recebida diverge do pedido.</p>}
      </article>
      <h2>Histórico</h2>
      <ol>{pedido.historico.map((etapa, i) => <li key={i}>{etapa}</li>)}</ol>
      <h2>Rastreio</h2>
      <p>{pedido.rastreio ? pedido.rastreio.situacao + ' · Código fictício ' + pedido.rastreio.codigo : 'Rastreio ainda não informado.'}</p>
      <h2>Atendimento previsto</h2>
      <ul>{pedido.acoes.map(item => <li key={item.acao}><strong>{item.nome}</strong> · {item.motivo}</li>)}</ul>
    </>}
  </main>;
}
