// Translate server records to the approved Social card layout; identity comes from UUIDs.
export const visitorProfile = Object.freeze({id:null,nome:'Visitante',handle:'@visitante',cargo:'',avatar:'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"%3E%3Crect width="80" height="80" rx="40" fill="%23ede9fe"/%3E%3Ccircle cx="40" cy="29" r="14" fill="%237c3aed"/%3E%3Cpath d="M14 70a26 26 0 0 1 52 0" fill="%237c3aed"/%3E%3C/svg%3E',bio:'',seguidoresLista:[],seguindoLista:[],postsCount:0,visualizacoes30Dias:null,status:'',autenticado:false});
export function profileView(row, authenticated=false){
  if(!row?.id)return {...visitorProfile};
  return {...visitorProfile,id:row.id,userId:row.id,nome:row.display_name||'Usuário JENIOS',handle:row.handle?'@'+row.handle.replace(/^@/,''):'@'+row.id.slice(0,8),cargo:row.cargo||'',bio:row.bio||'',avatar:row.avatar_url||visitorProfile.avatar,autenticado:authenticated};
}
export function youtubeFromBody(body=''){
  const last=body.trim().split(/\n/).at(-1);
  try{
    const url=new URL(last);if(!['https:','http:'].includes(url.protocol))return '';
    const host=url.hostname.toLowerCase().replace(/^www\./,'');
    const id=host==='youtu.be'?url.pathname.slice(1):['youtube.com','m.youtube.com'].includes(host)?(url.searchParams.get('v')||url.pathname.match(/^\/(?:embed|shorts)\/([^/]+)$/)?.[1]):null;
    return /^[A-Za-z0-9_-]{11}$/.test(id||'')?`https://www.youtube.com/watch?v=${id}`:'';
  }catch{return '';}
}
export function postView(row,profile){
  const author=profileView(profile||{id:row.author_id});
  return {id:row.id,authorId:row.author_id,archivedAt:row.archived_at||null,remote:true,autor:author.nome,handle:author.handle,avatar:author.avatar,bio:author.bio,cargo:'',texto:row.body||'',imagens:(row.media||[]).map(x=>({src:x.url||x.src,tipo:x.type==='video'?'video':'imagem',remote:true})),youtubeUrl:youtubeFromBody(row.body),tempo:new Date(row.created_at).toLocaleString('pt-BR'),likes:null,curtido:false,views:null,comentarios:[],perfilAssociado:author};
}
export function commentViews(rows,profiles){
  const items=rows.map(row=>{const p=profileView(profiles.get(row.author_id)||{id:row.author_id});return {id:row.id,authorId:row.author_id,parentId:row.parent_id,autor:p.nome,handle:p.handle,avatar:p.avatar,texto:row.body,criadoEm:row.created_at,likes:Number(row.likes||0),curtido:Boolean(row.liked),respostas:[]};});
  const byId=new Map(items.map(x=>[x.id,x]));
  for(const item of items)if(item.parentId&&byId.has(item.parentId))byId.get(item.parentId).respostas.push(item);
  return items.filter(x=>!x.parentId);
}

// Organic suggestions only: no ad, payment, or external tracking inputs.
const interestTerms={
 tecnologia:/\b(?:tecnologia|programa[cç][aã]o|rob[oóô]tica|software)\b/i,
 aprendizado:/\b(?:aprendizado|educa[cç][aã]o|estudos|aulas?)\b/i,
 esportes:/\b(?:esportes?|futebol|treinos?|corrida)\b/i,
 arte:/\b(?:arte|m[uú]sica|fotografia|cinema)\b/i,
 viagens:/\b(?:viagens?|turismo|destinos?)\b/i,
 culinaria:/\b(?:culin[aá]ria|receitas?|gastronomia)\b/i,
};
export function organicFeedSignals(post){
 const media=Array.isArray(post?.imagens)?post.imagens:[];
 const format=media.some(m=>m?.tipo==='video')||post?.youtubeUrl?'video':media.length?'foto':'texto';
 const caption=typeof post?.texto==='string'?post.texto.slice(0,500):'';
 const topics=Object.keys(interestTerms).filter(key=>interestTerms[key].test(caption)).slice(0,2);
 return [format,...topics].concat(typeof post?.authorId==='string'?'autor:'+post.authorId:[]);
}
export function organicWatchRatio(played,duration){
 if(!Number.isFinite(duration)||duration<1||!Number.isInteger(played?.length)||played.length>300)return 0;
 let seconds=0,previous=0;
 try{
  for(let index=0;index<played.length;index++){
   const start=Math.max(previous,played.start(index)),end=Math.min(duration,played.end(index));
   if(Number.isFinite(start)&&Number.isFinite(end)&&end>start){seconds+=end-start;previous=end;}
  }
 }catch{return 0;}
 return Math.min(1,seconds/duration);
}
export function rankOrganicFeed(posts,hidden=new Map(),personalized=true,watched=new Map()){

 const visible=posts.filter(p=>!p.organicRecommendation||!hidden.has(p.id));
 if(!personalized)return visible;
 const weights=new Map();
 const learn=(signals,w)=>{for(const signal of signals)weights.set(signal,Math.max(-4,Math.min(4,(weights.get(signal)||0)+w)));};
 for(const p of posts){
  if(!p?.organicRecommendation)continue;
  if(p.curtido===true||p.salvo===true)learn(organicFeedSignals(p),p.salvo===true?2:1);
  const watch=watched.get(p.id);
  if(Number.isFinite(watch)&&watch>=0.2)learn(organicFeedSignals(p),Math.min(watch,1)*0.65);
 }
 for(const signals of hidden.values())learn(signals,-1.5);
 const out=[];
 // Batch-local ranking preserves chronological pagination and bounds work on long feeds.
 for(let from=0;from<visible.length;from+=20){
  const batch=visible.slice(from,from+20),seen=new Map(),formats=new Map(),window=[];
  const candidates=batch.map((row,index)=>({row,index,signals:organicFeedSignals(row)}));
  for(const slot of batch){
   // Non-organic entries keep their original positions.
   if(!slot.organicRecommendation){window.push(slot);continue;}
   const eligible=candidates.filter(x=>x.row.organicRecommendation&&!window.includes(x.row));
   const discovery=window.length%4===3&&eligible.some(x=>!weights.has('autor:'+x.row.authorId));
   let best=null,bestScore=-Infinity;
   for(const x of eligible){
    if(discovery&&weights.has('autor:'+x.row.authorId))continue;
    const value=x.signals.reduce((n,k)=>n+(weights.get(k)||0),0)*0.4-x.index*0.12
     -(seen.get(x.row.authorId)||0)*0.8-(formats.get(x.signals[0])||0)*0.28;
    if(value>bestScore){best=x;bestScore=value;}
   }
   if(best){window.push(best.row);seen.set(best.row.authorId,(seen.get(best.row.authorId)||0)+1);formats.set(best.signals[0],(formats.get(best.signals[0])||0)+1);}
  }
  out.push(...window);
 }
 return out;
}
