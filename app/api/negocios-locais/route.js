import { createClient } from '@supabase/supabase-js';
import { socialContext } from '../social/auth.mjs';
import { isMasterAdmin } from '../../../lib/admin-access.mjs';
import { COUNTRIES,STATES } from '../../negocios-locais/places.mjs';

export const dynamic = 'force-dynamic';
const headers = { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' };
const categories=new Set('alimentacao beleza-saude comercio construcao-reparos educacao pet servicos-profissionais tecnologia turismo transporte outros'.split(' '));
const states=new Set(STATES),countries=new Set(COUNTRIES);
const types=new Set(['produtos','servicos','ambos']);
const moderation=new Set(['aprovado','rejeitado','revogado']);
const uuid=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const fields=['nome','cidade','uf','pais','regiao','categoria','tipo','descricao','contato','publicar_contato'];
const socialOrigins=new Set(['https://igayfjorjmucthlfoasf.supabase.co','https://rebzztxlzofxpfwjvbee.supabase.co']);
const config=()=>({
  url:process.env.SOCIAL_SUPABASE_URL||process.env.NEXT_PUBLIC_SUPABASE_URL,
  anon:process.env.SOCIAL_SUPABASE_ANON_KEY||process.env.NEXT_PUBLIC_SUP_PUBLISHABLE_KEY||process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY||process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
});
const options={auth:{persistSession:false,autoRefreshToken:false},global:{fetch:(input,init)=>fetch(input,{...init,cache:'no-store'})}};
const out=(body,status=200)=>Response.json(body,{status,headers});
const bad=()=>out({erro:'Confira os dados informados.'},400);
const busy=()=>out({erro:'Negócios Locais indisponível no momento.'},503);
const login=()=>out({erro:'Entre na sua conta Jenios.'},401);
const forbidden=()=>out({erro:'Acesso não autorizado.'},403);
const validText=(value,min,max)=>typeof value==='string'&&[...value].length>=min&&[...value].length<=max&&!/[\p{Cc}\p{Cf}]/u.test(value);
const publicItem=({id,nome,cidade,uf,pais,regiao,categoria,tipo,descricao,contato})=>({id,nome,cidade,uf,pais,regiao,categoria,tipo,descricao,contato});
const exact=(obj,keys)=>obj&&typeof obj==='object'&&!Array.isArray(obj)&&Object.keys(obj).length===keys.length&&keys.every(k=>Object.hasOwn(obj,k));
function contact(value) {
 if(!validText(value,12,300)||!/^https:\/\/[A-Za-z0-9](?:[A-Za-z0-9.-]*[A-Za-z0-9])?\.[A-Za-z]{2,63}(?:[/?#][^\s\\]*)?$/.test(value))return false;
 try{const url=new URL(value);return url.protocol==='https:'&&!url.username&&!url.password&&!url.port&&!/(?:^|\.)(?:localhost|local|internal|invalid|test|example)$/i.test(url.hostname);}catch{return false;}
}
async function readBody(request) {
 if(!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type')||'')||!request.body)return null;
 const stream=request.body.getReader(),decoder=new TextDecoder('utf-8',{fatal:true});let length=0,value='';
 try{
   for(;;){const {done,value:chunk}=await stream.read();if(done)break;
     length+=chunk.length;if(length>4096){await stream.cancel();return null;}value+=decoder.decode(chunk,{stream:true});
   }
   return JSON.parse(value+decoder.decode());
 }catch{return null;}finally{stream.releaseLock();}
}
function project() {
 const {url,anon}=config();
 const origin=typeof url==='string'?url.replace(/\/$/,''):'';
 return socialOrigins.has(origin)&&anon?{origin,anon}:null;
}
async function user(request){
 if(!project())return {status:503};
 return socialContext(request);
}
async function master(request){
 const actor=await user(request);
 if(actor.status)return actor;
 const token=(request.headers.get('authorization')||'').match(/^Bearer\s+([^\s]+)$/i)?.[1];
 const {data,error}=await actor.db.auth.getUser(token);
 if(error||data?.user?.id!==actor.userId)return {status:401};
 if(!isMasterAdmin(data.user))return {status:403};
 const {origin}=project();
 // Credentials are paired with their own explicit project URL.
 const socialPair=process.env.JENIOS_LOCAL_SOCIAL_SERVICE_URL===origin && process.env.JENIOS_LOCAL_SOCIAL_SERVICE_KEY;
 const configuredSocialUrl=(process.env.NEXT_PUBLIC_SUPABASE_URL||'').replace(/\/$/,'');
 const officialPair=(process.env.SOCIAL_SUPABASE_URL||'').replace(/\/$/,'')===origin && process.env.SOCIAL_SUPABASE_SERVICE_ROLE_KEY;
 const existingPair=configuredSocialUrl===origin && (process.env.SUPABASE_SECRET_KEY||process.env.SUPABASE_SERVICE_ROLE_KEY);
 const key=socialPair||officialPair||existingPair;
 if(!key)return {status:503};
 return {db:createClient(origin,key,options),userId:actor.userId};
}
const authFailure=ctx=>ctx.status===401?login():ctx.status===403?forbidden():busy();
export async function GET(request){
 try{
  const query=new URL(request.url).searchParams;
  if([...query.keys()].some(k=>query.getAll(k).length!==1||!['meus','moderacao','escopo','pais','cidade','uf','categoria'].includes(k)))return bad();
  if(query.has('meus')||query.has('moderacao')){
   const mod=query.has('moderacao');
   if(query.size!==1||query.get(mod?'moderacao':'meus')!=='1')return bad();
   const ctx=mod?await master(request):await user(request);
   if(ctx.status)return authFailure(ctx);
   const {data,error}=await ctx.db.rpc(mod?'jenios_local_pending_v2':'jenios_local_mine_v2');
   return error||!Array.isArray(data)?busy():out({items:data});
  }
  const scope=query.get('escopo')??'brasil',country=query.get('pais')?.toUpperCase()??null;
  const city=query.get('cidade')?.trim()??null,uf=query.get('uf')?.toUpperCase()??null,category=query.get('categoria');
  if(!['brasil','internacional'].includes(scope)||(scope==='brasil'&&country!==null)||(scope==='internacional'&&(uf!==null||(country!==null&&(country==='BR'||!countries.has(country)))))||(city!==null&&!validText(city,2,80))||(uf!==null&&!states.has(uf))||(category!==null&&!categories.has(category)))return bad();
  const cfg=project();if(!cfg)return busy();
  const db=createClient(cfg.origin,cfg.anon,options);
  const {data,error}=await db.rpc('jenios_local_list_v2',{p_escopo:scope,p_pais:country,p_cidade:city,p_uf:uf,p_categoria:category});
  return error||!Array.isArray(data)?busy():out({items:data.slice(0,50).map(publicItem)});
 }catch{return busy();}
}
export async function POST(request){
 try{
  const ctx=await user(request);if(ctx.status)return authFailure(ctx);
  const raw=await readBody(request);
  if(!exact(raw,fields)||raw.publicar_contato!==true||fields.slice(0,-1).some(k=>typeof raw[k]!=='string'))return bad();
  const {nome,cidade,uf,pais,regiao,categoria,tipo,descricao,contato}=Object.fromEntries(fields.slice(0,-1).map(k=>[k,raw[k].trim()]));
  if(!validText(nome,2,100)||!validText(cidade,2,80)||!validText(descricao,2,400)||
     !countries.has(pais)||(pais==='BR'?(!states.has(uf)||regiao!==''):(uf!==''||(regiao!==''&&!validText(regiao,2,80))))||!categories.has(categoria)||!types.has(tipo)||!contact(contato))return bad();
  const {data,error}=await ctx.db.rpc('jenios_local_submit_v2',{p_nome:nome,p_cidade:cidade,p_uf:uf||null,p_pais:pais,p_regiao:regiao||null,p_categoria:categoria,p_tipo:tipo,p_descricao:descricao,p_contato:contato,p_publicar_contato:true});
  if(error?.code==='54000')return out({erro:'Limite diário atingido. Tente novamente amanhã.'},429);
  const item=data?.[0];if(error||!uuid.test(item?.id||'')||item.status!=='pendente')return busy();
  return out({item:{id:item.id,status:item.status}},201);
 }catch{return busy();}
}
export async function PATCH(request){
 try{
  const ctx=await master(request);if(ctx.status)return authFailure(ctx);
  const raw=await readBody(request);
  if(!exact(raw,['id','status'])||typeof raw.id!=='string'||!uuid.test(raw.id)||!moderation.has(raw.status))return bad();
  const {data,error}=await ctx.db.rpc('jenios_local_moderate',{p_id:raw.id,p_actor:ctx.userId,p_status:raw.status});
  if(error?.code==='22023')return out({erro:'O status já mudou ou esta transição não é permitida.'},409);
  if(error||!Array.isArray(data))return busy();
  return data.length?out({item:data[0]}):out({erro:'Cadastro não encontrado.'},404);
 }catch{return busy();}
}
