'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {supabase} from '../../../lib/supabase';
import styles from '../page.module.css';
import {countryName} from '../places.mjs';

const LOGIN='/login?next=%2Fnegocios-locais%2Fmoderacao';
const API='/api/negocios-locais';

export default function LocalBusinessModeration(){
 const [rows,setRows]=useState([]);
 const [notice,setNotice]=useState('Consultando cadastros…');
 const [login,setLogin]=useState(false);
 const [busy,setBusy]=useState(false);
 async function call(query='',options={}){
  const {data}=await supabase?.auth?.getSession()||{};
  const token=data?.session?.access_token;
  if(!token){setLogin(true);throw Error('Entre com uma conta autorizada.');}
  const result=await fetch(API+query,{cache:'no-store',...options,headers:{'Content-Type':'application/json',Authorization:'Bearer '+token}});
  if(result.status===401){setLogin(true);throw Error('Entre novamente para continuar.');}
  if(result.status===403)throw Error('Sua conta não pode moderar negócios.');
  if(result.status===409)throw Error('O status mudou. Atualize a lista antes de tentar novamente.');
  if(!result.ok)throw Error('A moderação está indisponível agora.');
  setLogin(false);
  return result.json();
 }
 async function load(){
  setRows([]);
  try{const data=await call('?moderacao=1');setRows(data.items||[]);setNotice('');}
  catch(e){setNotice(e.message);}
 }
 useEffect(()=>{void load();},[]);
 async function change(id,status){
  setBusy(true);
  try{
   await call('',{method:'PATCH',body:JSON.stringify({id,status})});
   await load();
  }catch(e){setRows([]);setNotice(e.message);}
  finally{setBusy(false);}
 }
 return <main className={styles.page}><div className={styles.shell}>
  <Link className={styles.back} href="/negocios-locais">‹ Negócios locais</Link>
  <section className={styles.panel}><h1>Moderação de negócios locais</h1>
   {notice&&<p role="status">{notice}</p>}
   {login?<Link className={styles.primary} href={LOGIN}>Entrar</Link>:<button className={styles.primary} type="button" disabled={busy} onClick={load}>Atualizar lista</button>}
   {!rows.length&&!notice&&<p>Nenhum cadastro para revisar.</p>}
  </section>
  {rows.map(row=><article key={row.id} className={styles.card}>
   <h2>{row.nome}</h2><p>{[row.cidade,row.uf||row.regiao,countryName(row.pais)].filter(Boolean).join(', ')} · {row.categoria}</p><p>{row.descricao}</p><p>{row.contato}</p>
   {row.status==='pendente'?<>
    <button className={styles.primary} disabled={busy} onClick={()=>change(row.id,'aprovado')}>Aprovar</button>{' '}
    <button className={styles.primary} disabled={busy} onClick={()=>change(row.id,'rejeitado')}>Rejeitar</button>
   </>:row.status==='aprovado'&&<button className={styles.primary} disabled={busy} onClick={()=>change(row.id,'revogado')}>Retirar da lista pública</button>}
  </article>)}
 </div></main>;
}
