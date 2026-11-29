/** Only application-owned destinations are accepted by the shared login form. */
export function socialAuthReturnPath(value){
 const allowed=['/social','/universidade','/dashboard-logado','/dashboard','/mesa-operacoes',
  '/diagnostico','/platform/aprender','/platform/assistente','/platform/ultra','/integracoes','/admin/consultas','/tendencias',
  '/platform/reverso','/platform/admin/robos/reverso','/negocios-locais','/negocios-locais#cadastrar','/negocios-locais/moderacao'];
 return allowed.includes(value)?value:'/social';
}
