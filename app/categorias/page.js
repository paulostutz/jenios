import Link from 'next/link';
import JeniosDock from '../components/JeniosDock';
import catalog from '../../public/mobile/servicos.json';

export const metadata={title:'Categorias | Jenios'};
export default function CategoriasPage(){
 const groups=Object.entries(catalog.groups);
 return <main className="jn-directory">
  <div className="jn-directory-wrap">
   <Link className="jn-directory-back" href="/inicio#categorias">← Início</Link>
   <header className="jn-directory-top"><h1>Categorias</h1><p>Escolha uma categoria para ver os serviços.</p></header>
   <div className="jn-directory-list jn-external-list jn-categories-directory">
    {groups.map(([id,name])=><div className="jn-directory-item jn-external-card" key={id}>
     <Link href={'/servicos?categoria='+encodeURIComponent(id)+'&escopo=1'} data-category={id} data-travel-category={id} prefetch={false}>
      <span className="jn-category-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d={catalog.categoryIcons[id]}/></svg></span>
      <strong>{name}</strong>
     </Link>
    </div>)}
   </div>
  </div>
  <JeniosDock active="Início"/>
 </main>;
}
