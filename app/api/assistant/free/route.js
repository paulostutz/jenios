import {HELP_ARTICLES} from '../../../../lib/assistant/knowledge.mjs';
import {handleFreeAssistant} from '../../../../lib/assistant/free-service.mjs';
import {assistantSameOrigin} from '../../../../lib/platform/connections/request-origin.mjs';
import {readBoundedJson} from '../../../../lib/platform/bounded-response.mjs';
import {replyAtlasFree,salesModelReady} from '../../../../lib/assistant/sales-provider.mjs';
import {getJeniosPayAdmin} from '../../../../lib/jenios-pay-admin';
export const runtime='nodejs';export const dynamic='force-dynamic';export const maxDuration=60;
const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Vary':'Origin'};
export async function GET(){
 return Response.json({ok:true,free:true,paidAi:false,personas:['genio','genia'],
  topics:HELP_ARTICLES.filter(x=>['start','school','trends','bankscore','university-daily'].includes(x.id))
   .map(x=>({id:x.id,title:x.title,href:x.href}))},{headers});
}
export async function POST(request){
 if(request.headers.get('x-jenios-assistant')!=='atlas')return handleFreeAssistant(request,{getDb:getJeniosPayAdmin});
 const respond=(body,status=200)=>Response.json(body,{status,headers});
 if(!request.headers.has('origin')||!assistantSameOrigin(request))return respond({ok:false,error:'Origem não autorizada.'},403);
 if(!/^application\/json(?:;|$)/i.test(request.headers.get('content-type')||''))return respond({ok:false,error:'Informe JSON.'},415);
 let body;
 try{body=await readBoundedJson(request,8192);}catch{return respond({ok:false,error:'Mensagem inválida ou acima do limite.'},400);}
 const bounded=value=>typeof value==='string'&&value.trim().length>0&&value.length<=900;
 if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).some(k=>!['question','previousQuestions'].includes(k))||
    !bounded(body.question)||!Array.isArray(body.previousQuestions)||body.previousQuestions.length>3||body.previousQuestions.some(x=>!bounded(x)))
  return respond({ok:false,error:'Mensagem inválida ou acima do limite.'},400);
 let db=null;
 if(salesModelReady())try{db=getJeniosPayAdmin();}catch{}
 const result=await replyAtlasFree(body.question.trim(),body.previousQuestions.map(x=>x.trim()),{request,db});
 if(!result.ok)return respond({ok:false,error:'Remova credenciais e dados pessoais antes de enviar.'},400);
 return respond(result);
}
