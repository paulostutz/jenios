'use client';
import {useEffect,useRef,useState} from 'react';

const starters=['Como encontro negócios perto de mim?','Como comparo duas ofertas?','Como acesso minha conta da Social?'];
export default function AtlasPage(){
 const [turns,setTurns]=useState([]),[question,setQuestion]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const active=useRef(null),log=useRef(null);
 useEffect(()=>{document.title='Atlas gratuito | Jenios';return ()=>{const request=active.current;active.current=null;request?.abort();};},[]);
 useEffect(()=>{if(log.current)log.current.scrollTop=log.current.scrollHeight;},[turns,busy]);
 async function send(value){
  const text=value.trim();if(!text||active.current)return;
  const previousQuestions=turns.slice(-3).map(x=>x.question);
  const controller=new AbortController();active.current=controller;
  setQuestion(text);setBusy(true);setError('');
  const timer=setTimeout(()=>controller.abort(),34000);
  try{
   const r=await fetch('/api/assistant/free',{method:'POST',headers:{'Content-Type':'application/json','X-Jenios-Assistant':'atlas'},credentials:'omit',
    signal:controller.signal,body:JSON.stringify({question:text,previousQuestions})});
   const data=await r.json();
   if(!r.ok||!data.ok)throw Error(data.error||'Não foi possível responder. Tente novamente.');
   if(active.current!==controller)return;
   setTurns(prev=>[...prev.slice(-19),{...data,question:text}]);setQuestion('');
  }catch(e){if(active.current===controller)setError(e.name==='AbortError'?'O Atlas demorou para responder. A mensagem continua no campo.':e.message);}
  finally{
   clearTimeout(timer);
   if(active.current===controller){active.current=null;setBusy(false);}
  }
 }
 return <main className="jnAtlas">
  <style>{`
   .jnAtlas{--text:#11243b;--sub:#465a74;--blue:#114d9b;background:#f3f6fb;color:var(--text);min-height:100dvh;box-sizing:border-box;padding:12px 16px calc(12px + env(safe-area-inset-bottom))!important;font:inherit}
   .jnAtlas section{max-width:720px;margin:auto;min-height:calc(100dvh - 40px - env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:12px}
   .jnAtlas header{display:flex;align-items:center;gap:12px;background:#fff;border-radius:16px;padding:12px}
   .jnAtlas header h1{font-size:21px;line-height:1.1;margin:0}
   .jnAtlas header small,.jnAtlas form small,.jnAtlas article small{color:var(--sub);font-size:13px}
   .jnAtlas header a,.jnAtlas article a{color:var(--blue);font-weight:650}
   .jnAtlas header a{display:grid;place-items:center;min-height:44px;padding:0 10px;border-radius:10px;background:#eaf2ff;text-decoration:none}
   .jnAtlas .atlasLog{flex:1;overflow-y:auto;max-height:52dvh;padding:4px 2px;overflow-wrap:anywhere}
   .jnAtlas article{background:#fff;border-radius:16px;padding:12px 14px;margin:0 0 10px;line-height:1.5}
   .jnAtlas article p{white-space:pre-wrap;margin:6px 0 0}
   .jnAtlas .atlasQuestion{margin-left:auto;background:#e5efff;width:fit-content;max-width:94%;font-weight:600}
   .jnAtlas .atlasLinks{display:flex;gap:14px;flex-wrap:wrap;margin-top:8px}
   .jnAtlas .atlasStarts{display:flex;gap:8px;flex-wrap:wrap;padding:0 2px}
   .jnAtlas .atlasStarts button{min-height:44px;padding:8px 12px;background:#fff;color:var(--blue);border:1px solid #bfcee3;border-radius:12px;cursor:pointer;text-align:left}
   .jnAtlas form{margin-top:auto;background:#fff;border-radius:16px;padding:12px;display:grid;gap:8px}
   .jnAtlas form label{font-weight:650}
   .jnAtlas textarea{width:100%;min-height:56px;resize:vertical;box-sizing:border-box;color:var(--text);background:#f7f9fc;border:1px solid #bac7d8;border-radius:10px;padding:10px;font:inherit;font-size:16px}
   .jnAtlas form button{justify-self:end;min-height:44px;border:0;border-radius:10px;background:var(--blue);color:white;padding:8px 16px;font:inherit;font-weight:700;cursor:pointer}
   .jnAtlas button:disabled{opacity:.65;cursor:default}
   .jnAtlas .atlasError{margin:0;color:#a12626}
  `}</style>
  <section aria-label="Conversa gratuita com o Atlas">
   <header><a href="/inicio">Voltar</a><div><h1>Atlas</h1><small>Gratuito · Compras e ajuda na Jenios</small></div></header>
   <div ref={log} className="atlasLog" role="log" aria-label="Mensagens do Atlas" aria-live="polite">
    <article><strong>Atlas</strong><p>Posso ajudar a encontrar negócios, comparar ofertas e usar a Jenios. O que você precisa?</p></article>
    {turns.map((turn,i)=><div key={i}>
     <article className="atlasQuestion"><strong>Você</strong><p>{turn.question}</p></article>
     <article><strong>Atlas</strong><p>{turn.answer}</p>{turn.mode==='guided'&&<small>Orientação do guia; a IA não foi usada nesta resposta.</small>}
      {turn.links?.length>0&&<div className="atlasLinks">{turn.links.map(link=><a key={link.href} href={link.href}>{link.title}</a>)}</div>}</article>
    </div>)}
    {busy&&<p role="status">Atlas está respondendo…</p>}
   </div>
   {turns.length===0&&<div className="atlasStarts">{starters.map(s=><button key={s} type="button" disabled={busy} onClick={()=>void send(s)}>{s}</button>)}</div>}
   <form onSubmit={e=>{e.preventDefault();void send(question);}}>
    <label htmlFor="atlas-free-question">Sua pergunta</label>
    <textarea id="atlas-free-question" rows={2} value={question} onChange={e=>setQuestion(e.target.value)} placeholder="Digite sua mensagem…" maxLength={900} readOnly={busy} aria-describedby="atlas-free-privacy"/>
    <small id="atlas-free-privacy">Sua mensagem pode ser processada por IA. Não envie senhas, dados pessoais ou de pagamento.</small>
    {error&&<p className="atlasError" role="alert">{error}</p>}
    <button type="submit" disabled={busy||!question.trim()}>{busy?'Enviando…':'Enviar'}</button>
   </form>
  </section>
 </main>;
}
