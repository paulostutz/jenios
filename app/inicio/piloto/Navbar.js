'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

const abas = [
  ['Início', '/inicio/piloto'], ['Social', '/social'], ['Chat', null], ['Atlas', null], ['Finance', '/market'],
];
const servicosFinance = [
  ['basileia', 'Índice de Basileia', '/bankscore'],
  ['tokens', 'Tokens Explosivos', '/tendencias?modulo=novos'],
  ['baleias', 'Movimentos das Baleias', '/tendencias?modulo=baleias'],
  ['cripto', 'Cripto · consulta detalhada', '/social/consulta-detalhada'],
  ['trade', 'Trade · simulador', '/social/simulador'],
];
const servicos = [
  ['lojas', 'Lojas e produtos', '/lojas'],
  ['social', 'Social', '/social'],
  ['finance', 'Finance', '/market'],
  ['negocios', 'Negócios', '#negocios'],
  ...servicosFinance,
  ['plataforma', 'Plataforma de negociações', '/lp'],
];
const chaveAtalhos = 'jenios.atalhos.publicos.v1';

export function Atalhos({ comLojas }) {
  const disponiveis = servicos.filter(([id]) => id !== 'lojas' || comLojas);
  const [fixados, setFixados] = useState(comLojas ? ['lojas', 'social'] : ['social', 'finance']);
  const [pronto, setPronto] = useState(false);
  const [somenteSessao, setSomenteSessao] = useState(false);

  useEffect(() => {
    try {
      const salvos = JSON.parse(localStorage.getItem(chaveAtalhos));
      if (Array.isArray(salvos)) {
        const ids = servicos.filter(([id]) => id !== 'lojas' || comLojas).map(([id]) => id);
        setFixados([...new Set(salvos)].filter(id => ids.includes(id)).slice(0, 3));
      }
    } catch { /* As preferências locais são opcionais. */ }
    setPronto(true);
  }, [comLojas]);

  function alternar(id) {
    const proximos = fixados.includes(id) ? fixados.filter(atual => atual !== id) : [...fixados, id];
    if (proximos.length > 3) return;
    setFixados(proximos);
    try {
      localStorage.setItem(chaveAtalhos, JSON.stringify(proximos));
      setSomenteSessao(false);
    } catch { setSomenteSessao(true); }
  }

  return (
    <section className="jn-section" aria-label="Atalhos e serviços">
      <h2>Meus atalhos</h2>
      <div className="jn-pins">
        {fixados.map(id => {
          const item = disponiveis.find(([valor]) => valor === id);
          return item && <Link key={id} prefetch={false} href={item[2]}>{item[1]}</Link>;
        })}
        {fixados.length === 0 && <p>Fixe um serviço para encontrá-lo aqui.</p>}
      </div>
      <details className="jn-services">
        <summary>Todos os serviços</summary>
        <p>Escolha até três atalhos para este aparelho.</p>
        <ul>{disponiveis.map(([id, nome, href]) => (
          <li key={id}>
            <Link href={href} prefetch={false}>{nome}</Link>
            <label><input type="checkbox" checked={fixados.includes(id)}
              disabled={!pronto || (!fixados.includes(id) && fixados.length >= 3)}
              onChange={() => alternar(id)} aria-label={'Fixar ' + nome} /> Fixar</label>
          </li>
        ))}</ul>
        <p>Chat, Atlas, robôs Jenios e Flow estão em preparação.</p>
        {somenteSessao && <p role="status">Os atalhos ficarão disponíveis apenas nesta sessão.</p>}
      </details>
    </section>
  );
}

export default function Navbar() {
  const caminho = usePathname() || '';
  const raiz = caminho.split('/')[1];
  const emFinance = ['market', 'bankscore', 'tendencias'].includes(raiz)
    || ['/social/consulta-detalhada', '/social/simulador'].includes(caminho);
  const emSocial = raiz === 'social' && !emFinance;
  const noInicio = ['', 'inicio', 'lojas', 'produtos', 'negocios'].includes(raiz);
  if (!noInicio && !emSocial && !emFinance && !['checkout', 'minha-conta'].includes(raiz)) return null;
  const abaAtual = emFinance ? 'Finance' : emSocial ? 'Social' : noInicio ? 'Início' : null;

  return (
    <>
      <header className="jn-head">
        <div className="jn-head-inner">
          <Link href="/inicio/piloto" className="jn-brand" aria-label="Jenios, início"><img src="/icon.svg" alt="" width="32" height="32" />Jenios</Link>
          <details key={caminho} className="jn-account">
            <summary aria-label="Minha conta"><span className="jn-avatar" aria-hidden="true" />Minha conta</summary>
            <div className="jn-account-panel">
              <Link href="/minha-conta/pedidos" prefetch={false}>Meus pedidos</Link>
              <p>Minhas assinaturas <small>Consulta unificada em preparação</small></p>
              <Link href="/checkout" prefetch={false}>Consultar planos da plataforma</Link>
              <p>Recompensas <small>Em preparação</small></p>
              <p>Segurança</p>
              <Link href="/login" prefetch={false}>Entrar na conta</Link>
              <Link href="/recuperar-senha" prefetch={false}>Recuperar senha</Link>
            </div>
          </details>
        </div>
      </header>
      {caminho === '/market' && (
        <section className="jn-finance" aria-label="Serviços de Finance">
          <h2>Finance</h2>
          <div className="jn-fin-links">
            {servicosFinance.map(([id, nome, href]) => <Link key={id} href={href} prefetch={false}>{nome}</Link>)}
            <span>Robôs Jenios <small>Em preparação</small></span>
            <Link href="/inicio/piloto#letter">Letter <small>Institucional</small></Link>
            <span>Flow <small>Em preparação</small></span>
          </div>
          <details><summary>Serviços futuros</summary><p>Kivoryn Wallet · Exchange · KIVSCAN · Chain</p></details>
        </section>
      )}
      <nav className="jn-footer" aria-label="Navegação principal">
        {abas.map(([nome, href]) => href
          ? <Link key={nome} href={href} prefetch={false} aria-current={abaAtual === nome ? 'page' : undefined}>{nome}</Link>
          : <button key={nome} type="button" disabled>{nome}<small>Em preparação</small></button>)}
      </nav>
    </>
  );
}
