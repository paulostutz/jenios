import Link from 'next/link';
import JeniosDock from '../components/JeniosDock';

export const metadata={title:'Finance | Jenios',description:'Ferramentas e serviços de Finance no Jenios.'};

const tools=[
  {name:'Índice de Basileia',href:'/bankscore',path:'m3 9 9-6 9 6v2H3zM6 12v6m6-6v6m6-6v6M3 20h18'},
  {name:'Tokens Explosivos',href:'/tendencias?modulo=novos',path:'m13 3-7 11h5l-1 7 8-11h-5l1-7Z'},
  {name:'Movimentos das Baleias',href:'/tendencias?modulo=baleias',path:'M3 13h10a3 3 0 0 0 3-3V7m0 4c1-3 4-4 6-4-1 4-3 6-6 6-1 4-4 6-8 6H7a4 4 0 0 1-4-4v-2Zm5 2h.01'},
  {name:'Cripto',href:'/market/cripto',path:'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm-3 5h4a2.5 2.5 0 0 1 0 5h-4v-5Zm0 5h5a2.5 2.5 0 0 1 0 5H9v-5Zm2-7v2m2-2v2m-2 10v2m2-2v2'},
  {name:'Trade · Simulador',href:'/social/simulador',path:'M6 4v16m6-16v16m6-16v16M4 8h4v5H4zm6 3h4v6h-4zm6-4h4v5h-4z'},
  {name:'Robôs Jenios',href:'/platform/entrar',brand:'/brand/jenios-j.webp'},
  {name:'Letter',href:'/negocios/letter',brand:'/mobile/brands/letter.png'},
  {name:'Flow',brand:'/mobile/brands/flow.png',status:'Em breve'},
  {name:'Notícias de mercado',href:'/market/noticias',path:'M4 4h16v16H4zm4 4h8m-8 4h8m-8 4h5'},
];

function FinanceBadge({tool}) {
  return tool.brand ? <img className="jn-finance-brand" width="38" height="38" src={tool.brand} alt=""/> : <span className="jn-category-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d={tool.path}/></svg></span>;
}

export default function FinancePage() {
  return <main className="jn-directory">
    <div className="jn-directory-wrap jn-finance-wrap">
      <header className="jn-finance-heading"><h1>Finance</h1></header>
      <div className="jn-finance-shortcuts" aria-label="Ferramentas de Finance">
        {tools.map(tool=>tool.href ?
          <Link href={tool.href} key={tool.name} prefetch={false}><FinanceBadge tool={tool}/><strong>{tool.name}</strong></Link> :
          <div key={tool.name} aria-disabled="true"><FinanceBadge tool={tool}/><strong>{tool.name}</strong><small>{tool.status}</small></div>)}
      </div>
    </div>
    <JeniosDock active="Finance"/>
  </main>;
}
