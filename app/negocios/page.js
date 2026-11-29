import Link from 'next/link';
import JeniosDock from '../components/JeniosDock';
import { empresas, marcaEmpresa, chefeProducts } from './empresas.mjs';

export const metadata = {title:'Negócios | Jenios',description:'Encontre os negócios disponíveis no Jenios.'};

export default function NegociosPage() {
  return <main className="jn-directory">
    <div className="jn-directory-wrap">
      <Link className="jn-directory-back" href="/inicio#negocios">← Início</Link>
      <header className="jn-directory-top"><h1>Negócios</h1><p>Explore todos os negócios disponíveis no Jenios.</p></header>
      <div className="jn-directory-list jn-business-directory">
        {empresas.filter(empresa => !['ultra','reverso'].includes(empresa.id)).map(empresa => <Link key={empresa.id} className="jn-directory-item" href={'/negocios/'+empresa.id} prefetch={false}>
          <img src={marcaEmpresa(empresa)} referrerPolicy="no-referrer" width="44" height="44" alt="" />
          <span><strong className={empresa.id === 'kivoryn-technologies' ? 'jn-kivoryn-name' : undefined}>{empresa.id === 'kivoryn-technologies' ? <><span>Kivoryn</span>{' '}<span>Technologies</span></> : empresa.nome}</strong><small>{empresa.area}</small></span>
          <span className="jn-directory-arrow" aria-hidden="true">›</span>
        </Link>)}
        <Link className="jn-directory-item" href="/dashboard" prefetch={false}>
          <span className="jn-category-icon"><img className="jn-platform-brand" src="/brand/jenios-j.webp" width="44" height="44" alt="" /></span>
          <span><strong>Platform Trade</strong><small>Análise, aprendizado e simulação</small></span>
          <span className="jn-directory-arrow" aria-hidden="true">›</span>
        </Link>
        {chefeProducts.map(product => <a key={product.id} className="jn-directory-item" href={product.href} rel="noreferrer">
          <span className="jn-category-icon jn-product-icon" data-product={product.id} aria-hidden="true">{product.image?<img src={product.image} className="jn-product-official-image" alt="" width="34" height="24" />:<svg viewBox="0 0 24 24"><path d={product.path}/></svg>}</span>
          <span><strong>{product.name}</strong>{product.caption&&<span className="jn-product-caption">{product.caption}</span>}<small>{product.access}</small></span>
          <span className="jn-directory-arrow" aria-hidden="true">›</span>
        </a>)}
      </div>
    </div>
    <JeniosDock active="Início" />
  </main>;
}
