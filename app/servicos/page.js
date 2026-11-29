import Script from 'next/script';
import Link from 'next/link';
import JeniosDock from '../components/JeniosDock';
import catalog from '../../public/mobile/servicos.json';
import {empresas,marcaEmpresa,chefeProducts} from '../negocios/empresas.mjs';

export const metadata = {title:'Serviços Extras | Jenios',description:'Empresas Jenios e canais oficiais de serviços externos, por categoria.'};

function ServiceCard({item}) {
 const tile = item.icon?.split(' ').map(coord => parseInt(coord, 10) / 32);
 const international = item.id==='uber-eats';
 return <div className="jn-directory-item jn-external-card" data-service={item.id}>
   <a href={item.url} rel="noreferrer">
    {item.image ? <img src={item.image} className="jn-service-logo" data-brand={item.id} alt="" width={32} height={32} referrerPolicy="no-referrer" /> : item.icon ? <span className="jn-service-logo jn-service-sprite" data-brand={item.id} aria-hidden="true" style={{'--tile-x':tile[0],'--tile-y':tile[1]}} /> :
      <span className="jn-category-icon" data-travel-glyph={item.glyph?item.id:item.tags[0]}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={item.glyph || catalog.categoryIcons?.[item.tags[0]] || 'M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z'}/></svg></span>}
    <strong>{item.name}</strong><small className={international||item.note?'jn-service-coverage':undefined}>{item.note|| (international?'Fora do Brasil':item.id==='kivoryn-wallet'?'Abre no site oficial':'Abre fora do Jenios')}</small>
   </a>
   <button type="button" data-favorite={item.id} aria-label={'Favoritar '+item.name} aria-pressed="false" hidden>Fixar</button>
 </div>;
}

export default async function ServicosPage({searchParams}) {
 const groups=Object.entries(catalog.groups);
 const query=await searchParams;
 const requested=query?.categoria;
 const selected=typeof requested==='string' && (requested==='favorites'||requested==='cripto'||groups.some(([id])=>id===requested)) ? requested : '';
 const grouped=new Map();
 for(const item of catalog.items){
   const tags=query?.escopo==='1'&&selected!=='cripto'?[selected]:(catalog.groupFilters[selected]||[selected]);
   if(selected && selected!=='favorites' && !item.tags.some(tag=>tags.includes(tag)))continue;
   const key=selected && selected!=='favorites' ? item.tags.find(tag=>tags.includes(tag)) : item.tags[0];
   grouped.set(key,[...(grouped.get(key)||[]),item]);
 }
 const title=selected==='favorites'?'Favoritos':selected==='cripto'?'Cripto':catalog.groups[selected]||'Serviços Extras';
 return <main className="jn-directory">
  <div className="jn-directory-wrap" id="jn-external-catalog" data-selected-category={selected}>
   <Link className="jn-directory-back" href="/inicio#servicos-externos">← Início</Link>
   <header className="jn-directory-top">
    <h1>{title}</h1>
    <p>Acesse as empresas Jenios e os serviços externos. Cada serviço externo cuida do próprio login, compras e atendimento.</p>
   </header>
   <div className="jn-external-controls">
    <label>Buscar serviço <input id="jn-external-search" type="search" autoComplete="off" placeholder="Ex.: eSIM, Inter, e-Título" /></label>
    <div className="jn-directory-actions">
     {selected?<Link className="jn-directory-back" href={selected==='favorites'?'/servicos':'/categorias'}>Todas as categorias</Link>:<Link className="jn-directory-back" href="/servicos?categoria=favorites">Favoritos</Link>}
     <button type="button" className="jn-favorites-edit" id="jn-favorites-edit" aria-pressed="false" hidden>Editar favoritos</button>
    </div>
   </div>
   <p id="jn-external-status" aria-live="polite"></p>
   {!selected&&<section className="jn-directory-group" data-directory-group aria-labelledby="jn-extra-companies">
    <h2 id="jn-extra-companies">Nossas empresas</h2>
    <div className="jn-directory-list jn-external-list">
     {empresas.filter(empresa=>!['ultra','reverso'].includes(empresa.id)).map(empresa=><div className="jn-directory-item jn-external-card" key={empresa.id} data-jenios-company={empresa.id}>
      <a href={'/negocios/'+empresa.id}>
       <img className="jn-service-logo" src={marcaEmpresa(empresa)} referrerPolicy="no-referrer" alt="" width={32} height={32} />
       <strong className={empresa.id==='kivoryn-technologies'?'jn-kivoryn-name':undefined}>{empresa.id==='kivoryn-technologies'?<><span>Kivoryn</span>{' '}<span>Technologies</span></>:empresa.nome}</strong><small>{empresa.area}</small>
      </a>
     </div>)}
     <div className="jn-directory-item jn-external-card" data-jenios-company="platform-trade">
      <a href="/dashboard">
       <img className="jn-service-logo jn-platform-brand" src="/brand/jenios-j.webp" alt="" width={32} height={32} />
       <strong>Platform Trade</strong><small>Análise, aprendizado e simulação</small>
      </a>
     </div>
     {chefeProducts.map(product=><div className="jn-directory-item jn-external-card jn-product-card" key={product.id} data-jenios-company={product.id}>
      <a href={product.href} rel="noreferrer">
       <span className="jn-category-icon jn-product-icon" data-product={product.id} aria-hidden="true">{product.image?<img src={product.image} className="jn-product-official-image" alt="" width="34" height="24" />:<svg viewBox="0 0 24 24"><path d={product.path}/></svg>}</span>
       <strong>{product.name}</strong>{product.caption&&<span className="jn-product-caption">{product.caption}</span>}
       <small className="jn-product-access">{product.access}</small>
      </a>
     </div>)}
    </div>
   </section>}
   {groups.filter(([key])=>grouped.has(key)).map(([key,label])=><section key={key} className="jn-directory-group" data-directory-group aria-labelledby={'jn-extra-'+key} hidden={selected==='favorites'}>
    <h2 id={'jn-extra-'+key}>{label}</h2>
    <div className="jn-directory-list jn-external-list">{grouped.get(key).map(item=><ServiceCard key={item.id} item={item}/>)}</div>
    {key==='seguro-viagem'&&<p className="jn-brand-attribution">Marcas dos respectivos titulares. Chubb e seu logotipo são marcas registradas da Chubb. Allianz: app oficial Allyz.</p>}
   </section>)}
   {selected==='favorites'&&<noscript>Ative o JavaScript para ver os atalhos salvos neste navegador.</noscript>}
  </div>
  <JeniosDock active="Início" />
  <Script id="jenios-services-entry" src="/mobile/entry.js" strategy="afterInteractive" />
 </main>;
}
