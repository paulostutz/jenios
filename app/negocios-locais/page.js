'use client';

import {useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import JeniosDock from '../components/JeniosDock';
import {supabase} from '../../lib/supabase';
import styles from './page.module.css';
import {STATES,INTERNATIONAL,countryName} from './places.mjs';

const API='/api/negocios-locais';
const LOGIN='/login?next=%2Fnegocios-locais%23cadastrar';
const TYPES={produtos:'Produtos',servicos:'Serviços',ambos:'Produtos e serviços'};
const CATEGORIES={
  alimentacao:'Alimentação','beleza-saude':'Beleza e saúde',comercio:'Comércio',
  'construcao-reparos':'Construção e reparos',educacao:'Educação',pet:'Pets',
  'servicos-profissionais':'Serviços profissionais',tecnologia:'Tecnologia',
  turismo:'Turismo',transporte:'Transporte',outros:'Outros',
};
const NEED_LOGIN='Entre na sua conta para cadastrar seu negócio.';

function validContact(raw) {
  try {
    const url=new URL(raw);
    return url.protocol==='https:'&&!url.username&&!url.password?url.href:null;
  } catch {return null;}
}

function StateField({required=false}) {
  return <label>UF<select name="uf" required={required} defaultValue=""><option value="">{required?'Selecione':'Todas'}</option>{STATES.map(uf=><option key={uf}>{uf}</option>)}</select></label>;
}

function CountryField({required=false}) {
  return <label>País<select name="pais" required={required} defaultValue=""><option value="">{required?'Selecione':'Todos'}</option>{INTERNATIONAL.map(([code,name])=><option key={code} value={code}>{name}</option>)}</select></label>;
}

function CategoryField({required=false}) {
  return <label>Categoria<select name="categoria" required={required} defaultValue=""><option value="">{required?'Selecione':'Todas'}</option>{Object.entries(CATEGORIES).map(([slug,label])=><option key={slug} value={slug}>{label}</option>)}</select></label>;
}

export default function LocalBusinessPage() {
  const [scope,setScope]=useState('brasil');
  const [formScope,setFormScope]=useState('brasil');
  const [list,setList]=useState({loading:true,items:[],error:false});
  const [session,setSession]=useState(null);
  const [authReady,setAuthReady]=useState(!supabase);
  const [showForm,setShowForm]=useState(false);
  const [saving,setSaving]=useState(false);
  const [notice,setNotice]=useState(null);
  const request=useRef(null);
  const sending=useRef(false);

  async function search(filters=new URLSearchParams()) {
    request.current?.abort();
    const abort=new AbortController();
    request.current=abort;
    setList({loading:true,items:[],error:false});
    try {
      const query=filters.toString();
      const response=await fetch(query?`${API}?${query}`:API,{signal:abort.signal,cache:'no-store'});
      const data=await response.json();
      if(!response.ok||!Array.isArray(data.items))throw new Error();
      if(!abort.signal.aborted)setList({loading:false,items:data.items,error:false});
    } catch {if(!abort.signal.aborted)setList({loading:false,items:[],error:true});}
  }

  useEffect(()=>{
    if(window.location.hash==='#cadastrar')setShowForm(true);
    void search();
    return ()=>request.current?.abort();
  },[]);

  useEffect(()=>{
    if(!supabase)return;
    let active=true,eventSeen=false;
    const apply=(value)=>{if(active){setSession(value?.user?.is_anonymous?null:value);setAuthReady(true);}};
    const {data}=supabase.auth.onAuthStateChange((_event,value)=>{
      eventSeen=true;
      apply(value);
    });
    supabase.auth.getSession().then(({data})=>{if(!eventSeen)apply(data?.session||null);}).catch(()=>{if(!eventSeen)apply(null);});
    return ()=>{active=false;data.subscription.unsubscribe();};
  },[]);

  const filter=(event)=>{
    event.preventDefault();
    const fields=new FormData(event.currentTarget),query=new URLSearchParams({escopo:scope});
    for(const key of ['pais','cidade','uf','categoria']){
      const value=String(fields.get(key)||'').trim();
      if(value)query.set(key,value);
    }
    void search(query);
  };
  const submit=async(event)=>{
    event.preventDefault();
    if(sending.current)return;
    const form=event.currentTarget,fields=new FormData(form);
    const body=Object.fromEntries(['nome','cidade','uf','pais','regiao','categoria','tipo','descricao','contato'].map(key=>[key,String(fields.get(key)||'').trim()]));
    if(formScope==='brasil')body.pais='BR';
    body.publicar_contato=fields.get('publicar_contato')==='on';
    if(!validContact(body.contato)){
      setNotice({error:true,text:'Informe um link público que comece com https://.'});
      return;
    }
    sending.current=true;setSaving(true);setNotice(null);
    try {
      const {data}=await supabase.auth.getSession();
      const current=data?.session;
      if(!current?.access_token||current.user?.is_anonymous){
        setNotice({error:true,text:NEED_LOGIN});return;
      }
      const response=await fetch(API,{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${current.access_token}`},body:JSON.stringify(body)});
      if([401,403].includes(response.status)){setNotice({error:true,text:'Sua sessão não autorizou o cadastro. Entre novamente para continuar.'});return;}
      if(response.status===429){setNotice({error:true,text:'Limite diário atingido. Tente novamente amanhã.'});return;}
      if(response.status===400||response.status===422){setNotice({error:true,text:'Confira os dados do negócio e a autorização para publicar o contato.'});return;}
      const result=await response.json();
      if(!response.ok||!result?.item?.id||result.item.status!=='pendente')throw new Error();
      form.reset();setShowForm(false);
      setNotice({error:false,text:'Cadastro recebido. Seu negócio ficará público após a aprovação.'});
    } catch {setNotice({error:true,text:'Não consegui enviar o cadastro. Seus dados continuam no formulário.'});}
    finally {sending.current=false;setSaving(false);}
  };

  return <main className={styles.page}>
    <JeniosDock active="Início"/>
    <div className={styles.shell}>
      <Link className={styles.back} href="/inicio">‹ Início</Link>
      <header className={styles.hero}>
        <p>JENIOS · COMUNIDADE</p>
        <h1>Negócios locais</h1>
        <p>Encontre produtos e serviços na sua região ou divulgue seu negócio gratuitamente.</p>
        <button type="button" className={styles.primary} aria-expanded={showForm} aria-controls="cadastro-negocio" onClick={()=>{if(!showForm)setFormScope(scope);setShowForm(value=>!value);}}>Cadastrar meu negócio</button>
      </header>
      {showForm&&<section className={styles.panel} id="cadastro-negocio" aria-labelledby="cadastro-titulo">
        <h2 id="cadastro-titulo">Cadastrar meu negócio</h2>
        <p>O cadastro é gratuito e passa por aprovação. Pagamentos e combinações são feitos diretamente com o negócio, fora da Jenios.</p>
        {!authReady?<p role="status">Verificando seu acesso…</p>:!session?<div className={styles.login}><p>{NEED_LOGIN}</p><Link className={styles.primary} href={LOGIN}>Entrar</Link></div>:
        <form onSubmit={submit} className={styles.registration}>
          <fieldset disabled={saving} className={styles.fields}>
            <label>Nome do negócio<input name="nome" required maxLength={100}/></label>
            <CategoryField required/>
            <label>Onde fica o negócio?<select value={formScope} onChange={e=>setFormScope(e.target.value)}><option value="brasil">Brasil</option><option value="internacional">Internacional</option></select></label>
            {formScope==='internacional'&&<CountryField required/>}
            <label>Cidade<input name="cidade" required maxLength={80}/></label>
            {formScope==='brasil'?<StateField required/>:<label>Estado ou região (opcional)<input name="regiao" maxLength={80}/></label>}
            <label className={styles.wide}>O que você oferece<select name="tipo" required defaultValue=""><option value="">Selecione</option>{Object.entries(TYPES).map(([value,label])=><option value={value} key={value}>{label}</option>)}</select></label>
            <label className={styles.wide}>Descrição<textarea name="descricao" required maxLength={400} rows={3}/></label>
            <label className={styles.wide}>Link público de contato<input type="url" name="contato" required maxLength={300} placeholder="https://…" aria-describedby="contato-ajuda"/><small id="contato-ajuda">Site, perfil comercial ou WhatsApp. Não inclua dados privados.</small></label>
            <label className={styles.consent}><input type="checkbox" name="publicar_contato" required/>Autorizo exibir esse link de contato no diretório público.</label>
            <button type="submit" className={styles.primary}>{saving?'Enviando…':'Enviar para aprovação'}</button>
          </fieldset>
        </form>}
      </section>}
      {notice&&<p className={styles.notice} data-error={notice.error} role={notice.error?'alert':'status'}>{notice.text}</p>}
      <section className={styles.panel} aria-labelledby="filtro-titulo">
        <h2 id="filtro-titulo">Buscar negócios</h2>
        <div className={styles.scopes} role="group" aria-label="Localização dos negócios">
          {[['brasil','Brasil'],['internacional','Internacional']].map(([id,label])=><button type="button" key={id} aria-pressed={scope===id} onClick={()=>{if(scope!==id){setScope(id);void search(new URLSearchParams({escopo:id}));}}}>{label}</button>)}
        </div>
        <form key={scope} className={styles.filters} onSubmit={filter}>
          {scope==='internacional'&&<CountryField/>}
          <label>Cidade<input name="cidade" maxLength={80} placeholder="Ex.: Curitiba"/></label>
          {scope==='brasil'&&<StateField/>}
          <CategoryField/>
          <button type="submit" className={styles.primary}>Buscar</button>
        </form>
      </section>
      <section className={styles.results} aria-label="Resultados" aria-busy={list.loading}>
        {list.loading?<p role="status">Buscando negócios…</p>:list.error?<p role="alert">Não consegui consultar o diretório agora. Tente buscar novamente.</p>:!list.items.length?<p role="status">Nenhum negócio publicado para esta busca.</p>:<ul>
          {list.items.map(item=>{
            const contact=validContact(item.contato);
            return <li key={item.id} className={styles.card}>
              <p className={styles.eyebrow}>{CATEGORIES[item.categoria]||"Outros"} · {TYPES[item.tipo]||'Oferta local'}</p>
              <h2>{item.nome}</h2>
              <p className={styles.place}>{[item.cidade,item.uf||item.regiao,item.pais&&item.pais!=='BR'?countryName(item.pais):null].filter(Boolean).join(', ')}</p>
              <p className={styles.description}>{item.descricao}</p>
              {contact&&<a className={styles.contact} href={contact} target="_blank" rel="noopener noreferrer">Contato externo ↗</a>}
            </li>;
          })}
        </ul>}
      </section>
    </div>
  </main>;
}
