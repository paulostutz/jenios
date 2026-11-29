export const empresas = Object.freeze([
  {id:'chefe-substituto', icon:'chefe', nome:'Chefe Substituto', area:'Assistência digital',
    descricao:'Organize rotinas, compromissos e tarefas com os assistentes digitais do Chefe Substituto.',
    servicos:['Assistência pessoal','Organização de equipes'], acesso:'https://www.chefesubstituto.com.br/entrar.html?mobile=work',botao:'Abrir menu do Chefe'},
  {id:'letter', icon:'letter', nome:'Letter', area:'Serviços financeiros',
    descricao:'Conheça as soluções da Letter em consórcios e crédito, como Cartas Contempladas, SDC, Flash Capital e Troca de Chaves.',
    servicos:['Cartas Contempladas','SDC','Flash Capital','Troca de Chaves'],acesso:'https://plataformaletter.com.br/dashboard/',botao:'Abrir plataforma Letter'},
  {id:'treino-possivel', icon:'treino', nome:'Treino Possível', area:'Treino e bem-estar',
    descricao:'Encontre treinos pensados para o tempo e a rotina que você tem.',
    servicos:['Treinos','Bem-estar'],acesso:'https://treinopossivel.com.br/cliente',botao:'Abrir meus treinos'},
  {id:'kivoryn-technologies', icon:'kivoryn', nome:'Kivoryn Technologies', area:'Tecnologia',
    descricao:'Conheça a empresa de tecnologia e seus produtos. Operações financeiras não estão disponíveis nesta área do Jenios.',
    servicos:['Tecnologia','Produtos digitais'],acesso:'https://kivoryn.com.br/acesso',botao:'Abrir portal da Kivoryn'},
  {id:'flow', icon:'flow', nome:'Flow', area:'Análise e simulação DeFi',
    acesso:'https://flow.kivoryn.com.br/acesso',botao:'Abrir Flow'},
  {id:'atlas', marca:'https://atlas.chefesubstituto.com.br/Atlas-Foto-WhatsApp.png', nome:'Atlas', area:'Assistente pessoal e empresarial',
    acesso:'https://atlas.chefesubstituto.com.br/',botao:'Abrir Atlas'},
  {id:'ultra', marca:'/brand/jenios-j.webp', nome:'Ultra', area:'Robô Jenios · assinatura própria',
    acesso:'/platform/ultra',botao:'Abrir Ultra'},
  {id:'reverso', marca:'/brand/jenios-j.webp', nome:'Reverso', area:'Robô Jenios · assinatura própria',
    acesso:'/platform/reverso',botao:'Abrir Reverso'},
]);
export const marcaEmpresa = empresa => empresa.marca || '/mobile/brands/'+empresa.icon+'.png';
export const empresaPorId = id => empresas.find(empresa => empresa.id === id);

// Keep each product's official entry and account rules on Chefe.
export const chefeProducts = Object.freeze([
 {id:'chefe-tradutor',name:'Tradutor',href:'https://www.chefesubstituto.com.br/tradutor.html',access:'Offline grátis no app',path:'M3 5h10M8 3v2m2 0a10 10 0 0 1-7 10m3-7a12 12 0 0 0 6 6m1 5 4-10 4 10m-6-4h4'},
 {id:'chefe-idiomas',name:'Idiomas',href:'https://www.chefesubstituto.com.br/idiomas.html',access:'R$ 29,90/mês',path:'M3 11a6 6 0 0 1 6-6h2a6 6 0 0 1 0 12H8l-4 3v-5a6 6 0 0 1-1-4Zm13-2h1a4 4 0 0 1 3 7v4l-4-2M7 11h5'},
 {id:'chefe-advogado',name:'Dr. Advogado',href:'https://www.chefesubstituto.com.br/dr-advogado.html',access:'Conferir boleto grátis',path:'M12 3v17m-4 1h8M4 6h16M5 7l-3 7h6L5 7Zm14 0-3 7h6l-3-7Z'},
 {id:'chefe-inss',name:'INSS',href:'https://www.chefesubstituto.com.br/aposentadoria.html',access:'Simulação grátis',image:'/mobile/brands/inss-oficial.png',caption:'Simulador do Chefe'}
]);
