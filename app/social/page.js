'use client';
import Link from 'next/link';

import useSocialFeed from '../components/useSocialFeed';
import SocialDirectSession from '../components/SocialDirectSession';
import { useState, useEffect, useRef, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { supabase, accountDatabase } from '../../lib/supabase';
import { visitorProfile, profileView, postView } from '../../lib/social/feed-view.mjs';
import { uploadSocialMedia } from '../../lib/social/media.mjs';
import { validateHandle } from '../../lib/social/handle-policy.mjs';
const REMOTE_MEDIA = true;
const hasPhotoOrVideo = post => Array.isArray(post?.imagens) && post.imagens.some(item =>
  (item?.tipo === 'imagem' || item?.tipo === 'video') && Boolean(item.src));

import JeniosDock from '../components/JeniosDock';
import {BrandFooter} from '../components/brand/BrandSignature';
import './jenios-theme.css';
import SocialPostCard from '../components/SocialPostCard';
import SocialPinnedPosts from '../components/SocialPinnedPosts';
import SocialBlocks from '../components/SocialBlocks';
import SocialStories from '../components/SocialStories';
import SocialLives from '../components/SocialLives';



function SocialClips({children, count, blocked}) {
  const viewport = useRef(null);
  const activeVideo = useRef(null);
  const [position, setPosition] = useState(0);
  const [autoplay, setAutoplay] = useState(true);
  const slides = () => Array.from(viewport.current?.children || []);
  function go(step) {
    const rail = viewport.current;
    if (!rail) return;
    const items = slides();
    const target = items[Math.max(0, Math.min(items.length - 1, position + step))];
    if (!target) return;
    rail.scrollTo({top: rail.scrollTop + target.getBoundingClientRect().top - rail.getBoundingClientRect().top,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
  }
  useEffect(() => {
    const rail = viewport.current;
    if (!rail) return;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let queued = 0, last = null, lastSource = '';
    const stop = video => { if (video && !video.paused) video.pause(); };
    const measure = () => {
      queued = 0;
      const bounds = rail.getBoundingClientRect();
      const top = Math.max(0, bounds.top), bottom = Math.min(window.innerHeight, bounds.bottom);
      const overlap = rect => Math.max(0, Math.min(bottom, rect.bottom) - Math.max(top, rect.top));
      const items = Array.from(rail.children);
      const current = items.reduce((best, item, index) => {
        const weight = overlap(item.getBoundingClientRect());
        return weight > best.weight ? {item,index,weight} : best;
      }, {item:null,index:0,weight:0});
      if (current.item) setPosition(current.index);
      else if (!items.length) setPosition(0);
      const visible = current.item?.querySelector('video');
      const rect = visible?.getBoundingClientRect();
      const eligible = !blocked && !document.hidden && !document.querySelector('[aria-modal="true"][role="dialog"]')
        && rect?.height && overlap(rect) >= .5 * Math.min(rect.height, bounds.height) ? visible : null;
      activeVideo.current = eligible;
      if (last !== eligible) stop(last);
      if (!eligible) { last = null; lastSource = ''; return; }
      const source = eligible.getAttribute('src') || '';
      const changed = last !== eligible || lastSource !== source;
      last = eligible; lastSource = source;
      if (changed && source && autoplay && !reducedMotion.matches && eligible.paused && !eligible.ended) {
        eligible.muted = true;
        Promise.resolve(eligible.play()).catch(() => { /* Browser media preferences and manual controls take precedence. */ });
      }
    };
    const schedule = () => { if (!queued) queued = window.requestAnimationFrame(measure); };
    const visibility = () => {
      if (document.hidden) {
        stop(last); last = null; lastSource = ''; activeVideo.current = null;
      }
      schedule();
    };
    rail.addEventListener('scroll', schedule, {passive:true});
    window.addEventListener('scroll', schedule, {passive:true});
    window.addEventListener('resize', schedule);
    document.addEventListener('visibilitychange', visibility);
    reducedMotion.addEventListener?.('change', schedule);
    const changes = new MutationObserver(schedule);
    changes.observe(rail, {childList:true, subtree:true, attributes:true, attributeFilter:['src']});
    const overlays = new MutationObserver(schedule);
    overlays.observe(document.body, {childList:true, subtree:true});
    measure();
    return () => {
      if (queued) window.cancelAnimationFrame(queued);
      changes.disconnect(); overlays.disconnect();
      rail.removeEventListener('scroll', schedule);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      document.removeEventListener('visibilitychange', visibility);
      reducedMotion.removeEventListener?.('change', schedule);
      stop(last); stop(activeVideo.current);
      activeVideo.current = null;
    };
  }, [autoplay,blocked,count]);
  const handlePlay = event => {
    const video = event.target;
    if (video.tagName !== 'VIDEO') return;
    if (video !== activeVideo.current) video.pause();
  };
  return <section className="jn-clips-deck" aria-label="Fotos e vídeos">
    <div className="jn-clips-toolbar">
      <div><strong>Fotos e vídeos</strong><p id="jn-clips-instructions">Deslize para cima ou use as setas para avançar.</p></div>
      <div className="jn-clips-controls">
        <button type="button" aria-pressed={autoplay} onClick={()=>setAutoplay(value=>!value)} aria-label="Reprodução automática">Auto</button>
        <button type="button" aria-label="Publicação anterior" disabled={position===0} onClick={()=>go(-1)}>↑</button>
        <button type="button" aria-label="Próxima publicação" disabled={position>=count-1} onClick={()=>go(1)}>↓</button>
      </div>
    </div>
    <div className="jn-clips-viewport" ref={viewport} role="region" tabIndex={0} aria-label="Sequência de fotos e vídeos" aria-describedby="jn-clips-instructions"
      onPlayCapture={handlePlay} onKeyDown={event=>{
        if(event.target!==event.currentTarget || !['ArrowUp','ArrowDown','PageUp','PageDown'].includes(event.key))return;
        event.preventDefault(); go(['ArrowUp','PageUp'].includes(event.key)?-1:1);
      }}>{children}</div>
    <p className="jn-clips-position" aria-live="polite">{Math.min(position+1,count)} de {count}</p>
  </section>;
}

function SocialContent() {
  const [blocksOpen,setBlocksOpen]=useState(false);
  const [abaGaleria, setAbaGaleria] = useState('posts');

  const searchParams = useSearchParams();
  const perfilUrl = searchParams.get('perfil');
  const postUrl = searchParams.get('post');
  const [erroPostEmFoco, setErroPostEmFoco] = useState('');

  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }

    window.scrollTo({
      top: 0,
      left: 0,
      behavior: 'instant',
    });

    const timer = setTimeout(() => {
      window.scrollTo(0, 0);
    }, 50);

    return () => clearTimeout(timer);
  }, []);

  const [abaAtiva, setAbaAtiva] = useState('feed');
  const composerDetails = useRef(null);
  const [feedToolsOpen,setFeedToolsOpen] = useState(false);
  const trackFeedTools = (event) => {
    setFeedToolsOpen(Boolean(event.currentTarget.parentElement?.querySelector('details[open]')));
  };
  const [storyUploading,setStoryUploading]=useState(false);
  const adicionarStoryJenios = async () => {
    if(!meuPerfil.autenticado){setModalAutenticacao(true);return;}
    if(storyUploading)return;
    const owner=meuPerfil.id,input=document.createElement('input');input.type='file';input.accept='image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime';
    input.onchange=async event=>{
      const file=event.target.files?.[0];if(!file)return;
      setStoryUploading(true);const src=URL.createObjectURL(file);
      try{
        let duration;
        if(file.type.startsWith('video/'))duration=await new Promise((resolve,reject)=>{const video=document.createElement('video');const timer=setTimeout(()=>reject(Error('Não foi possível ler o vídeo.')),15000);video.preload='metadata';video.onloadedmetadata=()=>{clearTimeout(timer);resolve(video.duration);};video.onerror=()=>{clearTimeout(timer);reject(Error('Não foi possível ler o vídeo.'));};video.src=src;});
        const media=await uploadSocialMedia([{src,_file:file,tipo:file.type.startsWith('video/')?'video':'imagem',duracao:duration}],{client:supabase,getAccessToken:async()=>{const r=await supabase.auth.getSession();if(r.data?.session?.user.id!==owner)throw Error('Sua sessão mudou.');return r.data.session.access_token;}});
        if(sessionOwnerRef.current!==owner)throw Error('Sua sessão mudou.');
        await feed.createStory({url:media[0].src,type:media[0].tipo==='video'?'video':'image'});
      }catch(error){alert(error.message||'Não foi possível publicar o Story.');}
      finally{URL.revokeObjectURL(src);setStoryUploading(false);}
    };input.click();
  };
  const excluirStoryJenios=async id=>{try{await feed.deleteStory(id);}catch{alert('Não foi possível excluir o Story.');}};

  const [novoTexto, setNovoTexto] = useState('');
  const [imagensPreview, setImagensPreview] = useState([]);
  const [enviandoPublicacao, setEnviandoPublicacao] = useState(false);
  const [indiceCarrossel, setIndiceCarrossel] = useState({});
  const [perfilVisitado, setPerfilVisitado] = useState(null);
  const [profilePosts,setProfilePosts]=useState([]),[profileNext,setProfileNext]=useState(null);
  const [followBusy,setFollowBusy]=useState(false);
  const [publicationNotice,setPublicationNotice]=useState('');
  const archiveActions=useRef(new Set()),[archiveBusyId,setArchiveBusyId]=useState(null);
  const [archivedPreview,setArchivedPreview]=useState(null);
  const [uploadPercent,setUploadPercent]=useState(null);
  const [uploadStage,setUploadStage]=useState('');
  const [profileBusy,setProfileBusy]=useState(false),[profileError,setProfileError]=useState('');
  const profileRequest=useRef(0);
  const [followRows,setFollowRows]=useState([]),[followNext,setFollowNext]=useState(null),[followError,setFollowError]=useState('');
  const [postEmFoco, setPostEmFoco] = useState(null);
  const [chatAtivo, setChatAtivo] = useState(null);
  const directAutoOpened=useRef(false);
  const [mensagensAberta, setMensagensAberta] = useState(false);

  // Modais
  const [modalEditarPerfil, setModalEditarPerfil] = useState(false);
  const [perfilRascunho,setPerfilRascunho]=useState({...visitorProfile});
  const [perfilSalvando,setPerfilSalvando]=useState(false),[perfilSaveError,setPerfilSaveError]=useState('');
  const [modalAutenticacao, setModalAutenticacao] = useState(false);
  const [modalLista, setModalLista] = useState(null);
  const [modoAuth, setModoAuth] = useState('login');
  const [authEmail, setAuthEmail] = useState('');
  const [authSenha, setAuthSenha] = useState('');

  // Câmera
  const [modalCamera, setModalCamera] = useState(false);
  const videoRef = useRef(null);

  // Perfil do Usuário
  const feed = useSocialFeed();
  const storiesJenios=feed.stories;
  const {profile:meuPerfil,setProfile:setMeuPerfil,posts,setPosts,ready:postsProntos,error:erroPosts}=feed;
  const mediaPosts = feed.organicPosts.filter(hasPhotoOrVideo);
  const deckPosts = postEmFoco ? [
    ...posts.filter(post=>post.id===postEmFoco), ...mediaPosts.filter(post=>post.id!==postEmFoco)
  ] : mediaPosts;
  const sessionOwnerRef=useRef(null);sessionOwnerRef.current=meuPerfil.id;
  useEffect(()=>{if(modalAutenticacao)window.location.href='/login';},[modalAutenticacao]);
  useEffect(()=>{setArchivedPreview(null);setBlocksOpen(false);setNovoTexto('');setImagensPreview([]);setModalEditarPerfil(false);setPerfilVisitado(null);setPostEmFoco(null);setErroPostEmFoco('');setMensagensAberta(false);setChatAtivo(null);profileRequest.current++;setProfilePosts([]);setProfileNext(null);setProfileBusy(false);setProfileError('');setModalLista(null);setFollowRows([]);},[meuPerfil.id]);
  useEffect(()=>{
    if(!postsProntos||directAutoOpened.current||searchParams.get('direct')!=='1'||!meuPerfil.autenticado)return;
    if(perfilUrl){
      if(!perfilVisitado?.id||perfilVisitado.id===meuPerfil.id)return;
      setChatAtivo(perfilVisitado);
    }else setChatAtivo(null);
    directAutoOpened.current=true;
    setMensagensAberta(true);
  },[postsProntos,meuPerfil.id,meuPerfil.autenticado,perfilUrl,perfilVisitado?.id,searchParams]);

  // Ranking Top 10 Semanal Completo
  const rankingOperadores = [];


  // Shared feed and authentication are loaded by useSocialFeed, never from localStorage.
  useEffect(()=>{if(perfilUrl&&meuPerfil.id&&postsProntos)void visitarPerfil({handle:perfilUrl});},[perfilUrl,meuPerfil.id,postsProntos]);

  const extrairEmbedYoutube = (url) => {
    if (!url) return null;

    const regExp =
      /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;

    const match = url.match(regExp);

    return match && match[2].length === 11
      ? `https://www.youtube.com/embed/${match[2]}`
      : null;
  };

  // A escolha do @ é validada no servidor e pelo índice único do banco.
  const salvarEdicaoPerfil = async (e) => {
    e.preventDefault();
    if(perfilSalvando)return;
    const owner=meuPerfil.id,draft={...perfilRascunho};
    if(!meuPerfil.autenticado){setModalAutenticacao(true);return;}
    const checkedHandle=validateHandle(draft.handle);
    if(!checkedHandle.ok){setPerfilSaveError(checkedHandle.error);return;}
    const handle=checkedHandle.handle;
    if(!draft.nome.trim()){setPerfilSaveError('Informe seu nome.');return;}
    setPerfilSalvando(true);setPerfilSaveError('');
    try{
      const checked=await supabase.auth.getUser();
      if(checked.error||checked.data?.user?.id!==owner||checked.data.user.is_anonymous)throw Error('Entre na sua conta novamente.');
      let avatar=draft.avatar===visitorProfile.avatar?'':draft.avatar;
      if(avatar.startsWith('data:image/')){
        const uploaded=await uploadSocialMedia([{src:avatar,tipo:'imagem'}],{client:supabase,getAccessToken:async()=>{
          const r=await supabase.auth.getSession();
          if(r.data?.session?.user.id!==owner||sessionOwnerRef.current!==owner)throw Error('Sua sessão mudou.');
          return r.data.session.access_token;
        }});avatar=uploaded[0].src;
        if(sessionOwnerRef.current!==owner)return;
        setPerfilRascunho(p=>({...p,avatar}));
      }
      if(avatar&&!avatar.startsWith('https://'))throw Error('Use um endereço de foto com https:// ou envie uma imagem JPG, PNG ou WebP.');
      const result=await accountDatabase(owner).from('profiles').upsert({id:owner,handle,display_name:draft.nome.trim(),bio:draft.bio,cargo:draft.cargo,avatar_url:avatar||null},{onConflict:'id'}).select('id,handle,display_name,bio,cargo,avatar_url').single();
      if(result.error)throw Error(result.error.code==='23505'?'Este identificador já está em uso.':'Não foi possível salvar o perfil. Seus dados continuam no formulário.');
      if(sessionOwnerRef.current!==owner)return;
      const saved=profileView(result.data,true);
      setMeuPerfil(p=>({...p,nome:saved.nome,handle:saved.handle,bio:saved.bio,cargo:saved.cargo,avatar:saved.avatar}));setModalEditarPerfil(false);
    }catch(error){if(sessionOwnerRef.current===owner)setPerfilSaveError(error.message);}
    finally{if(sessionOwnerRef.current===owner)setPerfilSalvando(false);}
  };

  const handleUploadAvatar = (e) => {
    const file=e.target.files[0],owner=meuPerfil.id;
    if(!file)return;
    if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>10*1024*1024){setPerfilSaveError('Use uma imagem JPG, PNG ou WebP de até 10 MB.');return;}
    const reader=new FileReader();
    reader.onloadend=()=>{if(sessionOwnerRef.current===owner)setPerfilRascunho(prev=>({...prev,avatar:reader.result}));};
    reader.readAsDataURL(file);
  };

  const fazerLogout = async () => {
    const result=await supabase?.auth.signOut({scope:'local'});
    if(result?.error){alert('Não foi possível encerrar a sessão. Tente novamente.');return;}
    setModalEditarPerfil(false);setPerfilVisitado(null);setAbaAtiva('feed');
  };
  const processarAuth = (event) => {event.preventDefault();window.location.href='/login';};

  const comprimirImagem = (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (evento) => {
      const imagem = new Image();

      imagem.onload = () => {
        const larguraOriginal = imagem.naturalWidth;
        const alturaOriginal = imagem.naturalHeight;

        // Detecta automaticamente o formato original da foto
        let orientacao = 'quadrada';

        const proporcaoOriginal = larguraOriginal / alturaOriginal;

        if (proporcaoOriginal > 1.08) {
          orientacao = 'horizontal';
        } else if (proporcaoOriginal < 0.92) {
          orientacao = 'vertical';
        }

        // Redimensiona apenas se a imagem for muito grande.
        // Mantém sempre a proporção original.
        const TAMANHO_MAXIMO = 1600;

        let novaLargura = larguraOriginal;
        let novaAltura = alturaOriginal;

        if (
          larguraOriginal > TAMANHO_MAXIMO ||
          alturaOriginal > TAMANHO_MAXIMO
        ) {
          const escala = Math.min(
            TAMANHO_MAXIMO / larguraOriginal,
            TAMANHO_MAXIMO / alturaOriginal
          );

          novaLargura = Math.round(larguraOriginal * escala);
          novaAltura = Math.round(alturaOriginal * escala);
        }

        const canvas = document.createElement('canvas');

        canvas.width = novaLargura;
        canvas.height = novaAltura;

        const ctx = canvas.getContext('2d');

        if (!ctx) {
          reject(new Error('Não foi possível processar a imagem.'));
          return;
        }

        ctx.drawImage(
          imagem,
          0,
          0,
          novaLargura,
          novaAltura
        );

        // Reduz o tamanho da imagem antes do envio ao armazenamento.
        const imagemComprimida = canvas.toDataURL(
          'image/jpeg',
          0.78
        );

        resolve({
          src: imagemComprimida,
          tipo: 'imagem',
          largura: novaLargura,
          altura: novaAltura,
          larguraOriginal,
          alturaOriginal,
          proporcao: novaLargura / novaAltura,
          orientacao,
        });
      };

      imagem.onerror = () => {
        reject(new Error('Não foi possível abrir a imagem.'));
      };

      imagem.src = evento.target.result;
    };

    reader.onerror = () => {
      reject(new Error('Não foi possível ler o arquivo.'));
    };

    reader.readAsDataURL(file);
  });
};

const handleUploadCarrossel = async (e) => {
  const files = Array.from(e.target.files || []), owner=sessionOwnerRef.current;

  if (files.length === 0) return;
  if(files.length+imagensPreview.length>10){alert('Use no máximo dez fotos e vídeos.');e.target.value='';return;}

  const processarVideo = (file) => new Promise((resolve, reject) => {
    if (file.size > 50 * 1024 * 1024) {
      reject(new Error('O vídeo deve ter no máximo 50 MB.'));
      return;
    }

    const video = document.createElement('video');
    const objectUrl = URL.createObjectURL(file);
    video.preload = 'metadata';

    const metadataTimer=setTimeout(()=>{video.removeAttribute('src');video.load();URL.revokeObjectURL(objectUrl);reject(new Error('Não foi possível ler este vídeo. Tente um arquivo MP4 ou WebM.'));},25000);
    video.onloadedmetadata = () => {
      clearTimeout(metadataTimer);
      const duracao = video.duration;
      URL.revokeObjectURL(objectUrl);

      if (!Number.isFinite(duracao) || duracao > 90) {
        reject(new Error('O vídeo deve ter no máximo 1 minuto e 30 segundos.'));
        return;
      }

      if(REMOTE_MEDIA){resolve({src:URL.createObjectURL(file),tipo:'video',duracao,_file:file});return;}

      const reader = new FileReader();
      reader.onload = () => resolve({
        src: reader.result,
        tipo: 'video',
        duracao
      });
      reader.onerror = () => reject(new Error('Não foi possível ler o vídeo.'));
      reader.readAsDataURL(file);
    };

    video.onerror = () => {
      clearTimeout(metadataTimer);
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Formato de vídeo não suportado.'));
    };
    video.src = objectUrl;
  });

  try {
    const midiasProcessadas = await Promise.all(files.map((file) => {
      if (file.type.startsWith('image/')) return comprimirImagem(file);
      if (file.type.startsWith('video/')) return processarVideo(file);
      throw new Error('Selecione apenas fotos ou vídeos.');
    }));

    if(owner!==sessionOwnerRef.current){for(const item of midiasProcessadas)if(item.src?.startsWith('blob:'))URL.revokeObjectURL(item.src);return;}
    setImagensPreview((prev) => [...prev,...midiasProcessadas]);
  } catch (error) {
    console.error('Erro ao processar mídia:', error);
    alert(error.message || 'Não foi possível processar uma das mídias.');
  } finally {
    // Permite selecionar novamente o mesmo arquivo depois
    e.target.value = '';
  }
};

  const removerFotoPreview = (index) => {
    if(imagensPreview[index]?.src?.startsWith('blob:'))URL.revokeObjectURL(imagensPreview[index].src);
    setImagensPreview((prev) =>
      prev.filter((_, i) => i !== index)
    );
  };

  const iniciarCamera = async () => {
    setModalCamera(true);

    try {
      const stream =
        await navigator.mediaDevices.getUserMedia({
          video: true,
        });

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      alert('Erro ao acessar a câmera.');
      setModalCamera(false);
    }
  };

  const tirarFoto = () => {
    const canvas = document.createElement('canvas');

    canvas.width = videoRef.current.videoWidth || 640;
    canvas.height = videoRef.current.videoHeight || 480;

    const ctx = canvas.getContext('2d');

    ctx.drawImage(
      videoRef.current,
      0,
      0,
      canvas.width,
      canvas.height
    );

    const fotoUrl = canvas.toDataURL(
      'image/jpeg',
      0.82
    );

    const largura = canvas.width;
    const altura = canvas.height;

    let orientacao = 'quadrada';

    if (largura > altura) {
      orientacao = 'horizontal';
    } else if (altura > largura) {
      orientacao = 'vertical';
    }

    setImagensPreview((prev) => [
      ...prev,
      {
        src: fotoUrl,
        largura,
        altura,
        larguraOriginal: largura,
        alturaOriginal: altura,
        proporcao: largura / altura,
        orientacao,
      },
    ]);

    const stream = videoRef.current.srcObject;

    if (stream) {
      stream.getTracks().forEach((t) => t.stop());
    }

    setModalCamera(false);

    alert('📸 Foto capturada e adicionada ao carrossel!');
  };

  const publicarPost = async (e) => {
    e.preventDefault();
    if(enviandoPublicacao)return;
    if(!meuPerfil.autenticado){setModalAutenticacao(true);return;}
    if(!imagensPreview.length){setPublicationNotice('Adicione uma foto ou um vídeo curto para publicar.');return;}
    setEnviandoPublicacao(true);setPublicationNotice('');setUploadPercent(null);setUploadStage('');
    try {
      if(!supabase)throw Error('Entre na sua conta para publicar.');
      const {data,error}=await supabase.auth.getUser();
      if(error||!data.user?.id||data.user.is_anonymous||data.user.id!==meuPerfil.id)throw Error('Sua sessão mudou. Entre novamente.');
      const owner=data.user.id;
      const media=imagensPreview.length?await uploadSocialMedia(imagensPreview,{client:supabase,onStage:stage=>{if(sessionOwnerRef.current===owner)setUploadStage(stage);},onUploadProgress:percent=>{if(sessionOwnerRef.current===owner)setUploadPercent(percent);},onProgress:items=>{if(sessionOwnerRef.current===owner)setImagensPreview(items);},getAccessToken:async()=>{const r=await supabase.auth.getSession();if(r.data?.session?.user.id!==owner)throw Error('Sua sessão mudou.');return r.data?.session?.access_token;}}):[];
      const check=await supabase.auth.getUser();
      if(check.error||check.data?.user?.id!==owner)throw Error('Sua sessão mudou. O texto foi preservado.');
      const created=await feed.publish(novoTexto.trim(),media.map(x=>({url:x.src,type:x.tipo==='video'?'video':'image'})));
      if(sessionOwnerRef.current!==owner)return;
      const ownPost={...postView(created,{id:owner,display_name:meuPerfil.nome,handle:meuPerfil.handle,avatar_url:meuPerfil.avatar}),likes:0};
      if(perfilVisitado?.id===owner){setProfilePosts(old=>[ownPost,...old.filter(p=>p.id!==created.id)]);setPerfilVisitado(p=>({...p,postsCount:(p.postsCount||0)+1}));}
      setPublicationNotice('Publicado no feed e no seu perfil.');setPostEmFoco(created.id);
      if(composerDetails.current)composerDetails.current.open=false;
      for(const item of imagensPreview)if(item.src?.startsWith('blob:'))URL.revokeObjectURL(item.src);
      setNovoTexto('');setImagensPreview([]);
    }catch(error){setPublicationNotice(error.message||'Não foi possível publicar. Seu texto e as mídias foram preservados para tentar novamente.');}
    finally{setEnviandoPublicacao(false);}
  };
  const compartilharStory = async post => {
    if(!meuPerfil.autenticado){setModalAutenticacao(true);return;}
    await feed.createStory({postId:post.id});
    setPublicationNotice('Publicação compartilhada nos seus Stories por 24 horas.');
  };
  const curtirPost = async (id) => {try{const post=posts.find(p=>p.id===id);if(post)await feed.like(post);}catch(error){alert(error.message);}};
  const atualizarPost = async (id,changes) => {
    if(Object.keys(changes).some(k=>k!=='salvo'))return;
    try{const post=posts.find(p=>p.id===id);if(post)await feed.save(post,Boolean(changes.salvo));}catch(error){alert(error.message);}
  };
  const arquivarPost=async(post,wanted=true)=>{
    if(archiveActions.current.has(post.id))return;
    archiveActions.current.add(post.id);setArchiveBusyId(post.id);
    try{
      await feed.archive(post,wanted);
      if(sessionOwnerRef.current!==post.authorId)return;
      if(wanted)setProfilePosts(old=>old.filter(p=>p.id!==post.id));
      setPerfilVisitado(p=>p?.id===post.authorId?{...p,postsCount:Math.max(0,(p.postsCount||0)+(wanted?-1:1))}:p);
      setPublicationNotice(wanted?'Publicação arquivada. Só você pode vê-la em Arquivados.':'Publicação restaurada ao feed, na data original.');
    }finally{archiveActions.current.delete(post.id);if(sessionOwnerRef.current===post.authorId)setArchiveBusyId(null);}
  };
  const desarquivarPreview=async()=>{
    if(!archivedPreview)return;
    try{await arquivarPost(archivedPreview,false);setArchivedPreview(null);}
    catch{setProfileError('Não foi possível desarquivar. Tente novamente.');}
  };
  const excluirPost = async (id) => {
    const owner=sessionOwnerRef.current;
    const ownPost=posts.find(p=>p.id===id)||profilePosts.find(p=>p.id===id);
    try{
      await feed.remove(id);
      if(owner!==sessionOwnerRef.current)return;
      if(ownPost?.authorId===owner){
        setProfilePosts(old=>old.filter(p=>p.id!==id));
        setPerfilVisitado(p=>p?.id===owner?{...p,postsCount:Math.max(0,(p.postsCount||0)-1)}:p);
      }
    }catch(error){alert(error.message);}
  };

  useEffect(()=>{
    if(!postUrl||!meuPerfil.autenticado||!postsProntos)return;
    let live=true;setErroPostEmFoco('');
    if(!/^[0-9a-f-]{36}$/i.test(postUrl)){setErroPostEmFoco('Link de publicação inválido.');return;}
    feed.openPost(postUrl).then(()=>{if(live){setPostEmFoco(postUrl);setAbaAtiva('feed');}}).catch(error=>{if(live)setErroPostEmFoco(error.code==='POST_NOT_FOUND'?'Esta publicação não está disponível.':'Não foi possível abrir esta publicação.');});
    return()=>{live=false;};
  },[postUrl,meuPerfil.id,postsProntos]);

  const mudarFotoCarrossel = (
    postId,
    direcao,
    totalImagens
  ) => {
    setIndiceCarrossel((prev) => {
      const atual = prev[postId] || 0;

      let novo = atual + direcao;

      if (novo < 0) novo = totalImagens - 1;
      if (novo >= totalImagens) novo = 0;

      return {
        ...prev,
        [postId]: novo,
      };
    });
  };

  // Abre uma publicação selecionada na galeria do perfil.
  const abrirPostDaGaleria = async (postId) => {
    try{await feed.openPost(postId);setPostEmFoco(postId);setAbaAtiva('feed');}catch(error){alert('Não foi possível abrir a publicação.');}
  };

  useEffect(() => {
    if (abaAtiva !== 'feed' || postEmFoco == null) return;
    const timer = setTimeout(() => {
      document.getElementById(`jenios-post-${postEmFoco}`)?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }, 100);
    return () => clearTimeout(timer);
  }, [abaAtiva, postEmFoco]);

  const alternarSeguir = async () => {
    if(followBusy||profileBusy||!perfilVisitado?.id)return;
    setFollowBusy(true);const owner=sessionOwnerRef.current,request=profileRequest.current;
    try{const updated=await feed.toggleFollow(perfilVisitado);if(owner===sessionOwnerRef.current&&request===profileRequest.current)setPerfilVisitado(updated);}catch(error){alert(error.message);}finally{setFollowBusy(false);}
  };
  const visitarPerfil = async (usuario,tab='posts',offset=0) => {
    if(!meuPerfil.autenticado){setModalAutenticacao(true);return;}
    if(!usuario?.handle&&!usuario?.id)return;
    const request=++profileRequest.current,owner=sessionOwnerRef.current;
    setProfileBusy(true);setProfileError('');setAbaGaleria(tab);setAbaAtiva('perfil-visita');
    if(!offset){setPerfilVisitado({...visitorProfile,...usuario});setProfilePosts([]);setProfileNext(null);}
    try{
      const result=await feed.visit(usuario,offset);
      if(owner!==sessionOwnerRef.current||request!==profileRequest.current)return;
      setPerfilVisitado(result.profile);setProfilePosts(old=>offset?[...old,...result.posts.filter(p=>!old.some(x=>x.id===p.id))]:result.posts);setProfileNext(result.nextOffset);
      if(tab==='arquivados')await feed.loadArchived();
    }catch(error){if(owner===sessionOwnerRef.current&&request===profileRequest.current)setProfileError('Não foi possível carregar o perfil. Tente novamente.');}
    finally{if(owner===sessionOwnerRef.current&&request===profileRequest.current)setProfileBusy(false);}
    if(!offset)window.scrollTo({top:0,behavior:'smooth'});
  };
  const abrirLista = async (kind,offset=0) => {
    const owner=sessionOwnerRef.current;
    setModalLista(kind);setFollowError('');if(!offset){setFollowRows([]);setFollowNext(null);}
    try{const result=await feed.followList(owner,kind==='seguidores'?'followers':'following',offset);if(owner===sessionOwnerRef.current){setFollowRows(old=>offset?[...old,...result.profiles]:result.profiles);setFollowNext(result.nextOffset);}}
    catch{if(owner===sessionOwnerRef.current)setFollowError('Não foi possível carregar esta lista.');}
  };

  const copiarLinkPost = (id) => {
    const url =
      `${window.location.origin}/social?post=${id}`;

    navigator.clipboard.writeText(url);

    alert('🔗 Link do post copiado!');
  };

  const copiarLinkPerfil = (handle) => {
    const handleLimpo = handle.replace('@', '');

    const url =
      `${window.location.origin}/social?perfil=${encodeURIComponent(handleLimpo)}`;

    navigator.clipboard.writeText(url);

    alert(`🔗 Link do perfil copiado: ${url}`);
  };


  return (
    <main
      className="jenios-social-surface jenios-short-feed"
      style={{
        backgroundColor: '#f1f5f9',
        color: '#0f172a',
        minHeight: '100vh',
        paddingBottom: '60px',
        fontFamily:
          '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      }}
    ><JeniosDock active="Social" />{blocksOpen&&<SocialBlocks key={meuPerfil.id} onLoad={feed.blocks} onUnblock={feed.unblock} onClose={()=>setBlocksOpen(false)}/>}
      {/* MODAL CÂMERA */}
      {modalCamera && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0,0,0,0.9)',
            zIndex: 30000,
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            padding: '20px',
          }}
        >
          <div
            style={{
              backgroundColor: '#1e293b',
              borderRadius: '20px',
              padding: '25px',
              maxWidth: '500px',
              width: '100%',
              textAlign: 'center',
            }}
          >
            <h3 style={{ color: '#fff', marginBottom: '15px' }}>
              📸 Tirar Foto na Hora
            </h3>

            <video
              ref={videoRef}
              autoPlay
              playsInline
              style={{
                width: '100%',
                borderRadius: '10px',
                backgroundColor: '#000',
                marginBottom: '15px',
              }}
            />

            <div
              style={{
                display: 'flex',
                justifyContent: 'center',
                gap: '12px',
              }}
            >
              <button
                onClick={tirarFoto}
                style={{
                  backgroundColor: '#059669',
                  color: '#fff',
                  border: 'none',
                  padding: '10px 20px',
                  borderRadius: '8px',
                  fontWeight: 'bold',
                  cursor: 'pointer',
                }}
              >
                Capturar 🟢
              </button>

              <button
                onClick={() => setModalCamera(false)}
                style={{
                  backgroundColor: '#ef4444',
                  color: '#fff',
                  border: 'none',
                  padding: '10px 20px',
                  borderRadius: '8px',
                  fontWeight: 'bold',
                  cursor: 'pointer',
                }}
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL LISTA */}
      {modalLista && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.85)',
            zIndex: 25000,
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            padding: '20px',
          }}
        >
          <div
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '20px',
              maxWidth: '380px',
              width: '100%',
              padding: '25px',
              boxShadow: '0 25px 50px rgba(0,0,0,0.2)',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '15px',
              }}
            >
              <h3
                style={{
                  fontSize: '15px',
                  fontWeight: 'bold',
                  textTransform: 'capitalize',
                  margin: 0,
                }}
              >
                {modalLista}
              </h3>

              <button
                onClick={() => setModalLista(null)}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '18px',
                  cursor: 'pointer',
                  fontWeight: 'bold',
                }}
              >
                ✕
              </button>
            </div>

            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
                maxHeight: '250px',
                overflowY: 'auto',
              }}
            >
              {followError && <p role="alert">{followError}</p>}
              {followRows.map(person=><button key={person.id} onClick={()=>{setModalLista(null);void visitarPerfil({id:person.id,handle:person.handle});}} style={{padding:10,border:'1px solid #ddd6fe',borderRadius:8,background:'#fff',color:'#7c3aed',cursor:'pointer'}}>{person.display_name || person.handle} · @{person.handle}</button>)}
              {followNext!==null && <button onClick={()=>abrirLista(modalLista,followNext)}>Carregar mais</button>}
            </div>
          </div>
        </div>
      )}

      {/* MODAL EDITAR PERFIL */}
      {modalEditarPerfil && meuPerfil.autenticado && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.85)',
            zIndex: 20000,
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            padding: '20px',
          }}
        >
          <div
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '20px',
              maxWidth: '450px',
              width: '100%',
              padding: '30px',
              boxShadow: '0 25px 50px rgba(0,0,0,0.2)',
              display: 'flex',
              flexDirection: 'column',
              gap: '16px',
              maxHeight: '90vh',
              overflowY: 'auto',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <h3
                style={{
                  fontSize: '16px',
                  fontWeight: 'bold',
                  color: '#0f172a',
                  margin: 0,
                }}
              >
                ⚙️ Editar Perfil & Foto
              </h3>

              <button
                onClick={() => setModalEditarPerfil(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '18px',
                  cursor: 'pointer',
                  fontWeight: 'bold',
                }}
              >
                ✕
              </button>
            </div>

            <form
              aria-label="Editar perfil"
              onSubmit={salvarEdicaoPerfil}
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
              }}
            >
              <fieldset disabled={perfilSalvando} style={{border:0,padding:0,margin:0,display:'contents'}}>
              <div
                style={{
                  textAlign: 'center',
                  marginBottom: '10px',
                }}
              >
                <img
                  src={perfilRascunho.avatar}
                  alt="Avatar Atual"
                  style={{
                    width: '80px',
                    height: '80px',
                    borderRadius: '50%',
                    objectFit: 'cover',
                    border: '3px solid #7c3aed',
                    marginBottom: '8px',
                  }}
                />

                <div>
                  <label
                    style={{
                      backgroundColor: '#f1f5f9',
                      color: '#0f172a',
                      border: '1px solid #cbd5e1',
                      padding: '6px 12px',
                      borderRadius: '8px',
                      fontSize: '11px',
                      fontWeight: 'bold',
                      cursor: 'pointer',
                      display: 'inline-block',
                    }}
                  >
                    📁 Carregar Nova Foto do Dispositivo

                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleUploadAvatar}
                      style={{ display: 'none' }}
                    />
                  </label>
                </div>
              </div>

              <div>
                <label
                  style={{
                    fontSize: '11px',
                    fontWeight: 'bold',
                    color: '#64748b',
                  }}
                >
                  Ou Link da Foto (URL):
                </label>

                <input
                  type="text"
                  value={perfilRascunho.avatar===visitorProfile.avatar?'':perfilRascunho.avatar}
                  onChange={(e) =>
                    setPerfilRascunho({
                      ...perfilRascunho,
                      avatar: e.target.value,
                    })
                  }
                  style={{
                    width: '100%',
                    padding: '10px',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '12px',
                    marginTop: '4px',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              <div>
                <label
                  style={{
                    fontSize: '11px',
                    fontWeight: 'bold',
                    color: '#64748b',
                  }}
                >
                  Nome:
                </label>

                <input
                  type="text"
                  value={perfilRascunho.nome}
                  onChange={(e) =>
                    setPerfilRascunho({
                      ...perfilRascunho,
                      nome: e.target.value,
                    })
                  }
                  style={{
                    width: '100%',
                    padding: '10px',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '12px',
                    marginTop: '4px',
                    boxSizing: 'border-box',
                  }}
                  required
                />
              </div>

              <div>
                <label
                  style={{
                    fontSize: '11px',
                    fontWeight: 'bold',
                    color: '#64748b',
                  }}
                >
                  @Handle (Único no sistema):
                </label>

                <input
                  type="text"
                  value={perfilRascunho.handle}
                  onChange={(e) =>
                    setPerfilRascunho({
                      ...perfilRascunho,
                      handle: e.target.value,
                    })
                  }
                  style={{
                    width: '100%',
                    padding: '10px',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '12px',
                    marginTop: '4px',
                    boxSizing: 'border-box',
                  }}
                  required
                />

                <span
                  style={{
                    fontSize: '10px',
                    color: '#64748b',
                    display: 'block',
                    marginTop: '2px',
                  }}
                >
                  O seu link será: jenios.com.br/
                  {perfilRascunho.handle.replace('@', '')}
                </span>
              </div>

              <div>
                <label
                  style={{
                    fontSize: '11px',
                    fontWeight: 'bold',
                    color: '#64748b',
                  }}
                >
                  Cargo / Título:
                </label>

                <input
                  type="text"
                  value={perfilRascunho.cargo}
                  onChange={(e) =>
                    setPerfilRascunho({
                      ...perfilRascunho,
                      cargo: e.target.value,
                    })
                  }
                  style={{
                    width: '100%',
                    padding: '10px',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '12px',
                    marginTop: '4px',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              <div>
                <label
                  style={{
                    fontSize: '11px',
                    fontWeight: 'bold',
                    color: '#64748b',
                  }}
                >
                  Bio Completa (Fixada no Perfil):
                </label>

                <textarea
                  value={perfilRascunho.bio}
                  onChange={(e) =>
                    setPerfilRascunho({
                      ...perfilRascunho,
                      bio: e.target.value,
                    })
                  }
                  style={{
                    width: '100%',
                    height: '80px',
                    padding: '10px',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '12px',
                    marginTop: '4px',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              {perfilSaveError && <p role="alert" style={{color:'#b91c1c'}}>{perfilSaveError}</p>}
              <button
                type="submit"
                style={{
                  backgroundColor: '#7c3aed',
                  color: '#fff',
                  border: 'none',
                  padding: '12px',
                  borderRadius: '8px',
                  fontWeight: 'bold',
                  fontSize: '12px',
                  cursor: 'pointer',
                  marginTop: '8px',
                }}
              >
                {perfilSalvando?'Salvando…':'Salvar Alterações'}
              </button>
              </fieldset>
            </form>
          </div>
        </div>
      )}

      {/* CONTEÚDO PRINCIPAL */}
      <div className="jn-short-shell"
        style={{
          maxWidth: '610px',
          margin: '0 auto',
          padding: '30px 20px 0 20px',
        }}
      >
        <header className="social-main-header jn-social-compact">
          <div className="jn-social-title">
            <span aria-hidden="true" className="jn-social-mark"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="m10 8 6 4-6 4z"/></svg></span>
            <div><h1>Social</h1><p>Fotos e vídeos curtos</p></div>
          </div>
          {meuPerfil.autenticado && <div className="jn-social-header-actions">
            <Link className="social-header-link" href="/notifications" aria-label="Notificações"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg></Link>
            <details className="jn-social-account">
              <summary aria-label="Minha conta"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="12" cy="8" r="3"/><path d="M5 20v-1a7 7 0 0 1 14 0v1"/></svg></summary>
              <div>
                <button type="button" onClick={() => {void visitarPerfil(meuPerfil);}}>Meu perfil</button>
                <button type="button" onClick={() => {void visitarPerfil(meuPerfil,'arquivados');}}>Arquivados</button>
                <button type="button" onClick={() => setBlocksOpen(true)}>Contas bloqueadas</button>
                <button type="button" onClick={() => {setChatAtivo(null);setMensagensAberta(true);}}>Mensagens privadas</button>
                <button type="button" onClick={fazerLogout}>Sair</button>
              </div>
            </details>
          </div>}
        </header>

        {mensagensAberta && meuPerfil.autenticado && (
          <section className="jenios-social-direct-drawer" role="dialog" aria-label="Mensagens da Social">
            <div className="jenios-social-direct-drawer-header">
              <strong>Mensagens</strong>
              <button type="button" aria-label="Fechar Direct" onClick={()=>setMensagensAberta(false)}>×</button>
            </div>
            <SocialDirectSession initialPerson={chatAtivo}/>
          </section>
        )}

        {/* PERFIL HEADER */}
        <div
          style={{
            backgroundColor: '#ffffff',
            display: 'none',
            padding: '24px',
            borderRadius: '16px',
            border: '1px solid #e2e8f0',
            marginBottom: '25px',
            boxShadow: '0 4px 12px rgba(0,0,0,0.03)',
          }}
        >
          <div className="social-profile-row"
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              flexWrap: 'wrap',
              gap: '20px',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '20px',
                flex: 1,
                minWidth: '300px',
              }}
            >
              <img
                src={meuPerfil.avatar}
                onClick={() => window.dispatchEvent(new Event("jenios:abrir-meu-story"))}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    window.dispatchEvent(new Event("jenios:abrir-meu-story"));
                  }
                }}
                alt="Avatar"
                style={{
                  width: '85px',
                  height: '85px',
                  borderRadius: '50%',
                  objectFit: 'cover',
                  border: '3px solid #7c3aed',
                  flexShrink: 0,
                }}
              />

              <button type="button" onClick={adicionarStoryJenios} aria-label="Adicionar Story" title="Adicionar Story" style={{marginLeft:-39,marginTop:64,zIndex:2,background:'#7c3aed',color:'#fff',border:'2px solid white',borderRadius:'50%',width:28,height:28,fontSize:20,cursor:'pointer',flexShrink:0}}>+</button>
              <div>
                <h2
                  style={{
                    fontSize: '20px',
                    fontWeight: 'bold',
                    color: '#0f172a',
                    margin: '0 0 2px 0',
                  }}
                >
                  <span
                    role="button"
                    tabIndex={0}
                    onClick={() => visitarPerfil(meuPerfil)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        visitarPerfil(meuPerfil);
                      }
                    }}
                    style={{ cursor: 'pointer' }}
                  >
                    {meuPerfil.nome}
                  </span>{' '}
                  <span
                    style={{
                      fontSize: '14px',
                      color: '#7c3aed',
                    }}
                  >
                    {meuPerfil.handle}
                  </span>
                </h2>

                <span
                  style={{
                    fontSize: '12px',
                    color: '#7c3aed',
                    fontWeight: 'bold',
                    display: 'block',
                    marginBottom: '6px',
                  }}
                >
                  {meuPerfil.cargo}
                </span>

                <p
                  style={{
                    fontSize: '12px',
                    color: '#334155',
                    margin: '0 0 8px 0',
                    whiteSpace: 'pre-line',
                    lineHeight: '1.4',
                  }}
                >
                  {meuPerfil.bio}
                </p>

                <span
                  style={{
                    fontSize: '11px',
                    color: '#64748b',
                    backgroundColor: '#f1f5f9',
                    padding: '3px 8px',
                    borderRadius: '6px',
                    fontWeight: 'bold',
                  }}
                >
                  🔗 jenios.com.br/
                  {meuPerfil.handle.replace('@', '')}
                </span>
              </div>
            </div>

            <div className="social-profile-stats"
              style={{
                display: 'flex',
                gap: '16px',
                backgroundColor: '#f8fafc',
                padding: '14px 20px',
                borderRadius: '12px',
                border: '1px solid #e2e8f0',
                alignItems: 'center',
              }}
            >
              <div
                  onClick={() => visitarPerfil(meuPerfil)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      visitarPerfil(meuPerfil);
                    }
                  }}
                  style={{
                    textAlign: 'center',
                    cursor: 'pointer'
                  }}
                >
                <span
                  style={{
                    fontSize: '10px',
                    color: '#64748b',
                    display: 'block',
                    fontWeight: 'bold',
                  }}
                >
                  POSTS
                </span>
                <b style={{ fontSize: '15px', color: '#0f172a' }}>
                  {
                    posts.filter(
                      (p) => p.handle === meuPerfil.handle
                    ).length
                  }
                </b>
              </div>

              <div
                style={{
                  width: '1px',
                  height: '24px',
                  backgroundColor: '#cbd5e1',
                }}
              />

              <div
                onClick={() => abrirLista('seguidores')}
                style={{
                  textAlign: 'center',
                  cursor: 'pointer',
                }}
              >
                <span
                  style={{
                    fontSize: '10px',
                    color: '#64748b',
                    display: 'block',
                    fontWeight: 'bold',
                  }}
                >
                  SEGUIDORES
                </span>
                <b style={{ fontSize: '15px', color: '#7c3aed' }}>
                  {meuPerfil.followersCount ?? '—'}
                </b>
              </div>

              <div
                style={{
                  width: '1px',
                  height: '24px',
                  backgroundColor: '#cbd5e1',
                }}
              />

              <div
                onClick={() => abrirLista('seguindo')}
                style={{
                  textAlign: 'center',
                  cursor: 'pointer',
                }}
              >
                <span
                  style={{
                    fontSize: '10px',
                    color: '#64748b',
                    display: 'block',
                    fontWeight: 'bold',
                  }}
                >
                  SEGUINDO
                </span>
                <b style={{ fontSize: '15px', color: '#7c3aed' }}>
                  {meuPerfil.followingCount ?? '—'}
                </b>
              </div>

              <div
                style={{
                  width: '1px',
                  height: '24px',
                  backgroundColor: '#cbd5e1',
                }}
              />

              <div style={{ textAlign: 'center' }}>
                <span
                  style={{
                    fontSize: '10px',
                    color: '#64748b',
                    display: 'block',
                    fontWeight: 'bold',
                  }}
                >
                  VIEWS (30 DIAS)
                </span>

                <b style={{ fontSize: '15px', color: '#059669' }}>
                  {'—'}
                </b>
                <span title="Aguardando registro de visualizações datadas em banco compartilhado" style={{display:'block',fontSize:'9px',color:'#64748b'}}>Métrica em preparação</span><a href="/insights" onClick={e=>{if(!meuPerfil.autenticado){e.preventDefault();setModalAutenticacao(true);}}} style={{display:"block",fontSize:11,color:"#7c3aed",marginTop:4,fontWeight:700}}>Abrir Insights ↗</a>
              </div>
            </div>

            <div className="social-profile-actions"
              style={{
                display: 'flex',
                gap: '8px',
                alignItems: 'center',
              }}
            >
              <button
                onClick={() => {if(!meuPerfil.autenticado){setModalAutenticacao(true);return;}setPerfilRascunho({...meuPerfil});setPerfilSaveError('');setPerfilSalvando(false);setModalEditarPerfil(true);}}
                style={{
                  backgroundColor: '#7c3aed',
                  color: '#fff',
                  border: 'none',
                  fontSize: '11px',
                  fontWeight: 'bold',
                  padding: '10px 14px',
                  borderRadius: '8px',
                  cursor: 'pointer',
                }}
              >
                ⚙️ Editar Perfil
              </button>

              <button
                onClick={() =>
                  (window.location.href = '/dashboard-logado')
                }
                style={{
                  backgroundColor: '#f1f5f9',
                  color: '#0f172a',
                  border: '1px solid #cbd5e1',
                  fontSize: '11px',
                  fontWeight: 'bold',
                  padding: '10px 14px',
                  borderRadius: '8px',
                  cursor: 'pointer',
                }}
              >
                Sala de Controle
              </button>
            </div>
          </div>
        </div>

        {abaAtiva !== 'feed' && <button type="button" className="jn-compact-action jn-back-feed" onClick={() => {setAbaAtiva('feed');window.scrollTo(0,0);}}>‹ Fotos e vídeos</button>}

        {/* JENIOS V7: compartilhamento de transmissões do YouTube */}
        {abaAtiva === 'lives' && <SocialLives key={meuPerfil?.id} meuPerfil={meuPerfil} onLoad={feed.lives} onCreate={feed.createLive} onRemove={feed.deleteLive} onReport={feed.reportLive} />}

        {/* ABA FEED */}
        {abaAtiva === 'feed' && (
          <div className="social-feed-layout"
            style={{
              display: 'grid',
              gridTemplateColumns: 'minmax(0, 1fr)',
              gap: '14px',
            }}
          >


            {/* COLUNA PRINCIPAL */}
            <div className="social-feed-primary"
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '20px',
              }}
            >
              {meuPerfil.autenticado && <div className="jn-feed-actions">
                <details className="jn-feed-publish" ref={composerDetails} onToggle={trackFeedTools}>
                  <summary className="jn-compact-action">+ Publicar</summary>
                <form onSubmit={publicarPost}>
                  {enviandoPublicacao&&<p role="status" aria-live="polite">{uploadStage==='processing'?'Preparando o vídeo para reprodução…':uploadStage==='validating'?'Conferindo o arquivo enviado…':uploadStage==='saving'?'Salvando a publicação…':uploadPercent===null?'Preparando publicação…':`Enviando mídia: ${uploadPercent}%`}</p>}
                  <textarea
                    value={novoTexto}
                    onChange={(e) =>
                      setNovoTexto(e.target.value)
                    }
                    aria-label="Legenda opcional"
                    placeholder="Escreva uma legenda (opcional)"
                    style={{
                      width: '100%',
                      height: '80px',
                      backgroundColor: '#f8fafc',
                      border: '1px solid #cbd5e1',
                      borderRadius: '10px',
                      padding: '14px',
                      fontSize: '13px',
                      outline: 'none',
                      boxSizing: 'border-box',
                      marginBottom: '12px',
                    }}
                  />

                  <div
                    style={{
                      marginBottom: '12px',
                      padding: '9px 12px',
                      borderRadius: '8px',
                      backgroundColor: '#faf5ff',
                      border: '1px solid #e9d5ff',
                      color: '#6d28d9',
                      fontSize: '11px',
                      fontWeight: '600',
                    }}
                  >
                    Adicione fotos ou vídeos de até 90 segundos.
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      gap: '8px',
                      marginBottom: '12px',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                    }}
                  >
                    <button
                      type="button"
                      onClick={iniciarCamera}
                      style={{
                        backgroundColor: '#f1f5f9',
                        color: '#0f172a',
                        border: '1px solid #cbd5e1',
                        padding: '6px 12px',
                        borderRadius: '8px',
                        fontSize: '11px',
                        fontWeight: 'bold',
                        cursor: 'pointer',
                      }}
                    >
                      📷 Tirar Foto (Câmera)
                    </button>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      gap: '10px',
                      marginBottom: '12px',
                      overflowX: 'auto',
                      paddingBottom: '6px',
                      alignItems: 'center',
                    }}
                  >
                    {imagensPreview.map((imagem, idx) => (
                      <div
                        key={idx}
                        style={{
                          position: 'relative',
                          width: '110px',
                          minHeight: '80px',
                          borderRadius: '8px',
                          overflow: 'hidden',
                          border: '2px solid #7c3aed',
                          backgroundColor: '#000',
                          flexShrink: 0,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        {(imagem?.tipo === 'video' || imagem?.src?.startsWith('data:video/')) ? (
                          <video
                            src={imagem.src}
                            controls
                            playsInline
                            preload="metadata"
                            style={{ width: '100%', maxHeight: '150px', display: 'block' }}
                          />
                        ) : (
                        <img
                          src={
                            typeof imagem === 'string'
                              ? imagem
                              : imagem?.src
                          }
                          alt="Preview"
                          style={{
                            width: '100%',
                            height: 'auto',
                            maxHeight: '150px',
                            objectFit: 'contain',
                            display: 'block',
                          }}
                        />)}

                        <button
                          type="button"
                          onClick={() =>
                            removerFotoPreview(idx)
                          }
                          style={{
                            position: 'absolute',
                            top: '2px',
                            right: '2px',
                            backgroundColor:
                              'rgba(239,68,68,0.9)',
                            color: '#fff',
                            border: 'none',
                            borderRadius: '50%',
                            width: '20px',
                            height: '20px',
                            fontSize: '10px',
                            fontWeight: 'bold',
                            cursor: 'pointer',
                          }}
                        >
                          ✕
                        </button>
                      </div>
                    ))}

                    <label
                      style={{
                        width: '80px',
                        height: '80px',
                        borderRadius: '8px',
                        border: '2px dashed #7c3aed',
                        backgroundColor: '#faf5ff',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        flexShrink: 0,
                      }}
                    >
                      <span
                        style={{
                          fontSize: '24px',
                          color: '#7c3aed',
                          fontWeight: 'bold',
                          lineHeight: 1,
                        }}
                      >
                        +
                      </span>

                      <span
                        style={{
                          fontSize: '9px',
                          color: '#7c3aed',
                          fontWeight: 'bold',
                          marginTop: '2px',
                        }}
                      >
                        Adicionar
                      </span>

                      <input
                        type="file"
                        accept="image/*,video/*"
                        multiple
                        onChange={handleUploadCarrossel}
                        style={{ display: 'none' }}
                      />
                    </label>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'flex-end',
                    }}
                  >
                    <button
                      type="submit"
                      style={{
                        backgroundColor: '#7c3aed',
                        color: '#fff',
                        border: 'none',
                        padding: '12px 20px',
                        borderRadius: '8px',
                        fontWeight: 'bold',
                        fontSize: '12px',
                        cursor: 'pointer',
                      }}
                    >
                      Publicar
                    </button>
                  </div>
                </form>
                </details>
                <details className="jn-feed-stories" onToggle={trackFeedTools}>
                  <summary className="jn-compact-action">Stories</summary>
                  {storyUploading && <p role="status">Enviando Story…</p>}
                  {feed.storiesError && <p role="alert">{feed.storiesError} <button onClick={()=>feed.loadStories().catch(()=>{})}>Tentar novamente</button></p>}
                  {feed.storiesNext!==null && <button onClick={()=>feed.loadStories(feed.storiesNext).catch(()=>{})}>Carregar mais Stories</button>}
                  <SocialStories meuPerfil={meuPerfil} stories={storiesJenios}
                    onOpenPost={abrirPostDaGaleria} onExcluirStory={excluirStoryJenios}
                    onAdicionarStory={adicionarStoryJenios} ocultarMeuStory={false}/>
                </details>
                {publicationNotice&&<p className="jn-feed-notice" role="status">{publicationNotice}</p>}
              </div>}

              {/* POSTS */}
              <div className="jn-clips-area"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '20px',
                }}
              >
                {!meuPerfil.autenticado && <section className="jn-social-guest" aria-label="Acesso ao Social">
                  <span className="jn-social-guest-icon" aria-hidden="true"><svg viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="10" y="4" width="20" height="32" rx="5"/><path d="m17 14 9 6-9 6z"/></svg></span>
                  <h2>Seu feed em movimento</h2>
                  <p>Veja uma foto ou um vídeo por vez. Deslize para descobrir a próxima publicação.</p>
                  <button type="button" className="jn-compact-action" onClick={() => setModalAutenticacao(true)}>Entrar</button>
                </section>}
                {meuPerfil.autenticado&&!postsProntos&&<p role="status">Carregando publicações…</p>}
                {meuPerfil.autenticado&&erroPosts&&<p role="alert">{erroPosts} <button onClick={feed.retry}>Tentar novamente</button></p>}
                {erroPostEmFoco&&<p role="alert">{erroPostEmFoco}</p>}
                {meuPerfil.autenticado&&postsProntos&&!erroPosts&&mediaPosts.length===0&&!postEmFoco&&<p>Ainda não há fotos ou vídeos nesta seleção.</p>}
                {meuPerfil.autenticado&&postsProntos&&posts.length>0&&<div role="group" aria-label="Ordem das publicações"
                  className="jn-feed-filters">
                  <button type="button" aria-pressed={feed.personalized} onClick={()=>feed.setPersonalized(true)}>Para você</button>
                  <button type="button" aria-pressed={!feed.personalized} onClick={()=>feed.setPersonalized(false)}>Mais recentes</button>
                  <button type="button" onClick={feed.clearOrganicChoices}>Limpar preferências da sessão</button>
                </div>}
                {deckPosts.length>0&&<SocialClips count={deckPosts.length}
                  blocked={Boolean(feedToolsOpen||modalCamera||modalEditarPerfil||modalLista||mensagensAberta||blocksOpen||archivedPreview||modalAutenticacao)}>
                {deckPosts.map((p) => (
                  <div className="jenios-social-post-frame jn-clip-slide" key={p.id} id={`jenios-post-${p.id}`}
                    onPauseCapture={event=>feed.recordOrganicWatch(p,event)}
                    onEndedCapture={event=>feed.recordOrganicWatch(p,event)}
                    style={{outline: postEmFoco === p.id ? '2px solid #7c3aed' : 'none', borderRadius:'16px'}}>
                  <SocialPostCard
                    post={p}
                    meuPerfil={meuPerfil}
                    indiceCarrossel={indiceCarrossel[p.id] || 0}
                    onMudarFoto={mudarFotoCarrossel}
                    onCurtir={curtirPost}
                    onCompartilhar={copiarLinkPost}
                    onShareStory={compartilharStory}
                    onVisitarPerfil={visitarPerfil}
                    onAtualizarPost={atualizarPost}
                    onExcluirPost={excluirPost}
                    onArchive={arquivarPost}
                    onLoadComments={feed.comments}
                    onCreateComment={feed.comment}
                    onDeleteComment={feed.removeComment}
                    onLikeComment={feed.likeComment}
                    onReport={feed.report}
                    onBlock={feed.block}
                    extrairEmbedYoutube={extrairEmbedYoutube}
                  />
                  {meuPerfil.autenticado&&p.organicRecommendation&&p.id!==postEmFoco&&
                    <button className="jn-clips-dismiss" type="button" onClick={()=>feed.dismissOrganic(p)}>Menos publicações como esta</button>}
                  </div>
                ))}
                </SocialClips>}
                {feed.cursor&&<button disabled={feed.loading} onClick={feed.more}>{feed.loading?'Carregando…':'Carregar mais publicações'}</button>}
              </div>

              </div>

          </div>
        )}

        {/* ABA RANKING */}
        {abaAtiva === 'ranking' && (
          <div
            style={{
              backgroundColor: '#ffffff',
              border: '1px solid #e2e8f0',
              borderRadius: '16px',
              padding: '30px',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '15px',
                flexWrap: 'wrap',
                marginBottom: '22px',
              }}
            >
              <div>
                <h2
                  style={{
                    fontSize: '20px',
                    fontWeight: 'bold',
                    color: '#0f172a',
                    margin: '0 0 5px 0',
                  }}
                >
                  🏆 Ranking Semanal · Top 10
                </h2>

                <p
                  style={{
                    fontSize: '11px',
                    color: '#64748b',
                    margin: 0,
                  }}
                >
                  Ranking em preparação. Os resultados serão publicados após conferência.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setAbaAtiva('feed')}
                style={{
                  backgroundColor: '#f1f5f9',
                  color: '#0f172a',
                  border: '1px solid #cbd5e1',
                  padding: '8px 14px',
                  borderRadius: '8px',
                  fontSize: '11px',
                  fontWeight: 'bold',
                  cursor: 'pointer',
                }}
              >
                ← Voltar ao Feed
              </button>
            </div>

            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
              }}
            >
              {[].map((op) => (
                <div
                  key={op.pos}
                  onClick={() => visitarPerfil(op)}
                  style={{
                    backgroundColor: '#f8fafc',
                    border: '1px solid #e2e8f0',
                    borderRadius: '12px',
                    padding: '16px 20px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    cursor: 'pointer',
                    gap: '15px',
                    flexWrap: 'wrap',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '14px',
                    }}
                  >
                    <div
                      style={{
                        width: '32px',
                        height: '32px',
                        borderRadius: '50%',
                        backgroundColor:
                          op.pos === 1
                            ? '#fef3c7'
                            : '#e2e8f0',
                        color:
                          op.pos === 1
                            ? '#d97706'
                            : '#475569',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '11px',
                        fontWeight: '900',
                      }}
                    >
                      {op.pos}
                    </div>

                    <img
                      src={op.avatar}
                      alt={op.nome}
                      style={{
                        width: '42px',
                        height: '42px',
                        borderRadius: '50%',
                        objectFit: 'cover',
                      }}
                    />

                    <div>
                      <b
                        style={{
                          fontSize: '14px',
                          color: '#0f172a',
                          display: 'block',
                        }}
                      >
                        {op.nome}{' '}
                        <span
                          style={{
                            color: '#7c3aed',
                            fontSize: '11px',
                          }}
                        >
                          {op.handle}
                        </span>
                      </b>

                      <span
                        style={{
                          fontSize: '11px',
                          color: '#64748b',
                          display: 'block',
                        }}
                      >
                        {op.cargo}
                      </span>

                      <span
                        style={{
                          fontSize: '10px',
                          color: '#94a3b8',
                        }}
                      >
                        jenios.com.br/
                        {op.handle.replace('@', '')}
                      </span>
                    </div>
                  </div>

                  <div
                    style={{
                      textAlign: 'right',
                    }}
                  >
                    <span
                      style={{
                        fontSize: '15px',
                        fontWeight: 'bold',
                        color: '#059669',
                        display: 'block',
                      }}
                    >
                      {op.rentabilidade}
                    </span>

                    <span
                      style={{
                        fontSize: '11px',
                        color: '#7c3aed',
                        fontWeight: 'bold',
                      }}
                    >
                      Assertividade: {op.assertividade}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* PERFIL VISITADO */}
        {abaAtiva === 'perfil-visita' &&
          perfilVisitado && (
            <div
              style={{
                backgroundColor: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: '16px',
                padding: '30px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '20px',
                  gap: '10px',
                  flexWrap: 'wrap',
                }}
              >
                {perfilVisitado.id!==meuPerfil.id && <Link href={"/social/destaques?ownerId="+encodeURIComponent(perfilVisitado.id)} style={{fontSize:12,color:"#7c3aed",fontWeight:700}}>Destaques deste perfil ↗</Link>}

                <button
                  type="button"
                  onClick={() => setAbaAtiva('feed')}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#7c3aed',
                    fontWeight: 'bold',
                    fontSize: '12px',
                    cursor: 'pointer',
                    padding: 0,
                  }}
                >
                  ← Voltar ao Acesso Público
                </button>

                <button
                  type="button"
                  onClick={() =>
                    copiarLinkPerfil(
                      perfilVisitado.handle
                    )
                  }
                  style={{
                    backgroundColor: '#f1f5f9',
                    color: '#0f172a',
                    border: '1px solid #cbd5e1',
                    padding: '7px 12px',
                    borderRadius: '8px',
                    fontSize: '11px',
                    fontWeight: 'bold',
                    cursor: 'pointer',
                  }}
                >
                  🔗 Copiar Link do Perfil
                </button>
              </div>

              {/* CABEÇALHO DO PERFIL VISITADO */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '24px',
                  marginBottom: '30px',
                  flexWrap: 'wrap',
                }}
              >
                <img
                  src={perfilVisitado.avatar}
                  alt={perfilVisitado.nome}
                  style={{
                    width: '90px',
                    height: '90px',
                    borderRadius: '50%',
                    objectFit: 'cover',
                    border: '3px solid #7c3aed',
                  }}
                />

                <div
                  style={{
                    flex: 1,
                    minWidth: '250px',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      marginBottom: '8px',
                      flexWrap: 'wrap',
                    }}
                  >
                    <h2
                      style={{
                        fontSize: '20px',
                        fontWeight: 'bold',
                        color: '#0f172a',
                        margin: 0,
                      }}
                    >
                      {perfilVisitado.nome}
                    </h2>

                    <span
                      style={{
                        fontSize: '13px',
                        color: '#7c3aed',
                        fontWeight: 'bold',
                      }}
                    >
                      {perfilVisitado.handle}
                    </span>

                    {perfilVisitado.id !== meuPerfil.id && (
                      <button
                        type="button"
                        aria-pressed={Boolean(perfilVisitado.followed)}
                        disabled={profileBusy||followBusy||!perfilVisitado.id}
                        onClick={() => alternarSeguir()}
                        style={{
                          backgroundColor: Boolean(perfilVisitado.followed) ? '#f5f3ff' : '#7c3aed',
                          color: Boolean(perfilVisitado.followed) ? '#6d28d9' : '#fff',
                          border: '1px solid #7c3aed',
                          padding: '8px 16px',
                          borderRadius: '8px',
                          fontWeight: 'bold',
                          fontSize: '11px',
                          cursor: 'pointer',
                        }}
                      >
                        {Boolean(perfilVisitado.followed) ? '✓ Seguindo' : '+ Seguir'}
                      </button>
                    )}
                    {perfilVisitado.id !== meuPerfil.id && (
                      <button
                        type="button"
                        disabled={profileBusy||!perfilVisitado.id}
                        onClick={() => {setChatAtivo(perfilVisitado);setMensagensAberta(true);}}
                        style={{
                          backgroundColor: '#7c3aed',
                          color: '#fff',
                          border: 'none',
                          padding: '8px 16px',
                          borderRadius: '8px',
                          fontWeight: 'bold',
                          fontSize: '11px',
                          cursor: 'pointer',
                        }}
                      >
                        💬 Enviar Mensagem
                      </button>
                    )}
                  </div>

                  <span
                    style={{
                      fontSize: '11px',
                      color: '#64748b',
                      fontWeight: 'bold',
                      display: 'block',
                      marginBottom: '8px',
                    }}
                  >
                    {perfilVisitado.cargo}
                  </span>

                  <p
                    style={{
                      fontSize: '12px',
                      color: '#334155',
                      margin: '0 0 12px 0',
                      whiteSpace: 'pre-line',
                      lineHeight: '1.5',
                    }}
                  >
                    {perfilVisitado.bio}
                  </p>

                  <span
                    style={{
                      fontSize: '10px',
                      color: '#64748b',
                      backgroundColor: '#f1f5f9',
                      padding: '4px 8px',
                      borderRadius: '6px',
                      display: 'inline-block',
                      marginBottom: '15px',
                    }}
                  >
                    🔗 jenios.com.br/
                    {perfilVisitado.handle.replace('@', '')}
                  </span>

                  <div
                    style={{
                      display: 'flex',
                      gap: '25px',
                      fontSize: '12px',
                      flexWrap: 'wrap',
                    }}
                  >
                    <div>
                      <b>
                        {perfilVisitado.postsCount ?? '—'}
                      </b>{' '}
                      posts
                    </div>

                    <div>
                      <b>
                        {perfilVisitado.followersCount ?? '—'}
                      </b>{' '}
                      seguidores
                    </div>

                    <div>
                      <b>
                        {perfilVisitado.followingCount ?? '—'}
                      </b>{' '}
                      seguindo
                    </div>

                    {perfilVisitado.id===meuPerfil.id && meuPerfil.autenticado && <div>
                      <Link href="/insights" style={{color:'#6d28d9',fontWeight:700,textDecoration:'none'}}>Meus Insights ↗</Link>
                    </div>}
                  </div>
                </div>
              </div>


              {perfilVisitado.id===meuPerfil.id && meuPerfil.autenticado && (
                <section className="jenios-my-profile-panel" aria-label="Ferramentas privadas do Meu Perfil">
                  <div className="jenios-my-profile-heading">
                    <h3>Meu Perfil</h3>
                    <p>Suas publicações ficam salvas na grade do Feed. Arquive para ocultar ou exclua definitivamente.</p>
                  </div>
                  <nav className="jenios-my-profile-nav" aria-label="Seções do Meu Perfil">
                    <button type="button" aria-current={abaGaleria==='posts'?'page':undefined}
                      onClick={()=>setAbaGaleria('posts')}>▦ Feed</button>
                    <button type="button" aria-current={abaGaleria==='reels'?'page':undefined}
                      onClick={()=>setAbaGaleria('reels')}>▶ Reels</button>
                    <Link href={"/social/destaques?ownerId="+encodeURIComponent(meuPerfil.id)}>✦ Destaques</Link>
                    <button type="button" aria-current={abaGaleria==='arquivados'?'page':undefined}
                      onClick={()=>{setAbaGaleria('arquivados');feed.loadArchived().catch(()=>setProfileError('Não foi possível carregar seus arquivos.'));}}>▤ Arquivados</button>
                    <button type="button" onClick={()=>setBlocksOpen(true)}>⊘ Usuários bloqueados</button>
                    <button type="button" aria-current={abaGaleria==='lives'?'page':undefined}
                      onClick={()=>setAbaGaleria('lives')}>● Lives</button>
                    <button type="button" onClick={()=>{setPerfilRascunho({...meuPerfil});setPerfilSaveError('');setPerfilSalvando(false);setModalEditarPerfil(true);}}>⚙ Editar perfil</button>
                    <Link href="/insights">◷ Meus Insights</Link>
                  </nav>
                </section>
              )}

              <SocialPinnedPosts ownerId={perfilVisitado.id} accountId={meuPerfil.id} candidatePosts={profilePosts} />
              {/* PUBLICAÇÕES DO PERFIL - jenios-galeria-v2 */}
              <div style={{
                borderTop: '1px solid #e2e8f0',
                paddingTop: '20px',
                marginTop: '20px',
              }}>
                <h3 style={{
                  fontSize: '16px',
                  color: '#0f172a',
                  marginBottom: '15px',
                }}>
                  Feed de {perfilVisitado.nome}
                </h3>

                <div style={{
                  display: 'flex',
                  gap: '8px',
                  flexWrap: 'wrap',
                  marginBottom: '20px',
                }}>
                  {[
                    ['posts', 'Feed'],
                    ['fotos', 'Fotos'],
                    ['videos', 'Vídeos'],
                  ].map(([tipo, nome]) => (
                    <button
                      key={tipo}
                      type="button"
                      onClick={() => {setAbaGaleria(tipo);if(tipo==='arquivados')feed.loadArchived().catch(()=>setProfileError('Não foi possível carregar os arquivados.'));}}
                      style={{
                        padding: '10px 15px',
                        borderRadius: '9px',
                        cursor: 'pointer',
                        fontWeight: 'bold',
                        border: '1px solid #ddd6fe',
                        backgroundColor:
                          abaGaleria === tipo ? '#7c3aed' : '#fff',
                        color:
                          abaGaleria === tipo ? '#fff' : '#6d28d9',
                      }}
                    >
                      {nome}
                    </button>
                  ))}
                </div>

                {abaGaleria==='arquivados' && perfilVisitado.id===meuPerfil.id && <p style={{color:'#64748b',fontSize:12}}>Só você pode ver estas publicações. Ao desarquivar, elas voltam ao perfil na data original.</p>}
                {abaGaleria==='lives' && perfilVisitado.id===meuPerfil.id && <SocialLives key={meuPerfil?.id} meuPerfil={meuPerfil} onLoad={feed.lives} onCreate={feed.createLive} onRemove={feed.deleteLive} onReport={feed.reportLive} />}
                {profileBusy && <p role="status">Carregando perfil…</p>}
                {profileError && <p role="alert">{profileError} <button onClick={()=>visitarPerfil(perfilVisitado,abaGaleria)}>Tentar novamente</button></p>}
                {(() => {
                  if(abaGaleria==='lives')return null;
                  const publicacoes = (abaGaleria==='arquivados'?feed.archivedPosts:profilePosts).filter((p) => {
                    const ehDoPerfil =
                      p.authorId === perfilVisitado.id;

                    if (abaGaleria === 'arquivados') {
                      return (
                        perfilVisitado.id === meuPerfil.id &&
                        Boolean(p.archivedAt)
                      );
                    }

                    if (!ehDoPerfil) return false;

                    if (abaGaleria === 'fotos') {
                      return p.imagens?.some(item=>item.tipo!=='video');
                    }

                    if (abaGaleria === 'reels' || abaGaleria === 'videos') {
                      return Boolean(p.youtubeUrl || p.videoUrl || p.imagens?.some(item=>item.tipo==='video'));
                    }

                    return true;
                  });

                  if (publicacoes.length === 0) {
                    return (
                      <p style={{
                        padding: '25px',
                        textAlign: 'center',
                        color: '#64748b',
                        backgroundColor: '#f8fafc',
                        borderRadius: '10px',
                      }}>
                        Nenhuma publicação nesta categoria.
                      </p>
                    );
                  }

                  return (
                    <div style={{
                      display: 'grid',
                      gridTemplateColumns:
                        'repeat(auto-fill, minmax(160px, 1fr))',
                      gap: '12px',
                    }}>
                      {publicacoes.map((p) => {
                        const primeira = p.imagens?.[0];
                        const src = typeof primeira === 'string'
                          ? primeira
                          : primeira?.src;

                        return (
                          <div key={p.id}><button type="button"
                            onClick={() => abaGaleria==='arquivados'?setArchivedPreview(p):abrirPostDaGaleria(p.id)}
                            aria-label={`${abaGaleria==='arquivados'?'Abrir publicação arquivada':'Abrir publicação'} de ${p.autor || p.handle || 'usuário'}`}
                            
                            style={{
                            padding: 0,
                            textAlign: 'left',
                            cursor: 'pointer',
                            border: '1px solid #e2e8f0',
                            borderRadius: '10px',
                            overflow: 'hidden',
                            backgroundColor: '#fff',
                          }}>
                            <div style={{
                              height: '180px',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              backgroundColor: src ? '#000' : '#f8fafc',
                              overflow: 'hidden',
                            }}>
                              {src && primeira?.tipo==='video' ? <video src={src} muted playsInline preload="none" style={{width:'100%',height:'100%',objectFit:'contain'}}/> : src ? (
                                <img
                                  src={src}
                                  alt="Publicação"
                                  style={{
                                    width: '100%',
                                    height: '100%',
                                    objectFit: 'contain',
                                  }}
                                />
                              ) : (
                                <span style={{
                                  padding: '12px',
                                  fontSize: '12px',
                                  color: '#475569',
                                  overflowWrap: 'anywhere',
                                }}>
                                  {p.texto?.slice(0, 130) ||
                                    (p.youtubeUrl || p.videoUrl
                                      ? 'Vídeo'
                                      : 'Publicação')}
                                </span>
                              )}
                            </div>

                            <div style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              padding: '10px',
                              fontSize: '11px',
                              color: '#64748b',
                            }}>
                              <span>❤️ {p.likes || 0}</span>
                              <span>👁️ {p.views || 0}</span>
                            </div>
                          </button>
                          {p.authorId===meuPerfil.id && perfilVisitado.id===meuPerfil.id && <div className="jenios-my-post-actions">
                            <button type="button" disabled={archiveBusyId===p.id} onClick={async()=>{setProfileError('');try{await arquivarPost(p,abaGaleria!=='arquivados');}catch{setProfileError('Não foi possível atualizar o arquivo. Tente novamente.');}}}>{abaGaleria==='arquivados'?'Desarquivar':'Arquivar'}</button>
                            {abaGaleria!=='arquivados'&&<button type="button" onClick={()=>{if(window.confirm('Excluir definitivamente esta publicação do Feed e do perfil?'))void excluirPost(p.id);}}>Excluir</button>}
                          </div>}
                          </div>
                        );
                      })}
                    </div>
                  );
                })()}
                {abaGaleria!=='lives' && (abaGaleria==='arquivados'?feed.archivedNext:profileNext)!==null && <button disabled={profileBusy} onClick={()=>abaGaleria==='arquivados'?feed.loadArchived(feed.archivedNext).catch(()=>setProfileError('Não foi possível carregar mais arquivados.')):visitarPerfil(perfilVisitado,abaGaleria,profileNext)}>Carregar mais publicações</button>}
              </div>
            </div>
          )}
      </div>

      {archivedPreview && archivedPreview.authorId===meuPerfil.id && <div style={{position:'fixed',inset:0,zIndex:3000,background:'#0f172acc',display:'grid',placeItems:'center',padding:18}}>
        <section role="dialog" aria-modal="true" aria-label="Publicação arquivada" style={{background:'#fff',color:'#172554',borderRadius:16,padding:24,maxWidth:640,width:'100%',maxHeight:'85vh',overflowY:'auto',boxSizing:'border-box'}}>
          <button type="button" onClick={()=>setArchivedPreview(null)} style={{float:'right'}}>Fechar arquivo</button>
          <h2>Publicação arquivada</h2><small>Só você pode ver · {archivedPreview.tempo}</small>
          <p style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{archivedPreview.texto}</p>
          {(archivedPreview.imagens||[]).map((media,index)=>media.tipo==='video'?<video key={index} src={media.src} controls playsInline preload="metadata" style={{width:'100%',maxHeight:420}}/>:<img key={index} src={media.src} alt="Mídia arquivada" loading="lazy" style={{width:'100%',maxHeight:420,objectFit:'contain'}}/>)}
          {archivedPreview.youtubeUrl&&<a href={archivedPreview.youtubeUrl} target="_blank" rel="noopener noreferrer">Abrir vídeo do YouTube</a>}
          <button type="button" disabled={archiveBusyId===archivedPreview.id} onClick={desarquivarPreview} style={{display:'block',padding:12,marginTop:14,background:'#7c3aed',color:'#fff',border:0,borderRadius:8}}>Desarquivar publicação</button>
        </section>
      </div>}

      {/* MODAL DE AUTENTICAÇÃO */}
      {modalAutenticacao && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.88)',
            zIndex: 40000,
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            padding: '20px',
          }}
        >
          <div
            style={{
              width: '100%',
              maxWidth: '420px',
              backgroundColor: '#ffffff',
              borderRadius: '20px',
              padding: '28px',
              boxShadow: '0 25px 60px rgba(0,0,0,0.25)',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '20px',
              }}
            >
              <div>
                <h3
                  style={{
                    margin: '0 0 4px 0',
                    color: '#0f172a',
                    fontSize: '18px',
                  }}
                >
                  {modoAuth === 'login'
                    ? '🔑 Entrar na JENIOS'
                    : '🚀 Criar Conta JENIOS'}
                </h3>

                <span
                  style={{
                    fontSize: '10px',
                    color: '#64748b',
                  }}
                >
                  JENIOS Social
                </span>
              </div>

              <button
                type="button"
                onClick={() =>
                  setModalAutenticacao(false)
                }
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '18px',
                  cursor: 'pointer',
                  fontWeight: 'bold',
                  color: '#64748b',
                }}
              >
                ✕
              </button>
            </div>

            <form
              onSubmit={processarAuth}
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
              }}
            >
              {modoAuth === 'cadastro' && (
                <>
                  <div>
                    <label
                      style={{
                        display: 'block',
                        fontSize: '10px',
                        fontWeight: 'bold',
                        color: '#64748b',
                        marginBottom: '4px',
                      }}
                    >
                      Nome
                    </label>

                    <input
                      type="text"
                      value={meuPerfil.nome}
                      onChange={(e) =>
                        setMeuPerfil({
                          ...meuPerfil,
                          nome: e.target.value,
                        })
                      }
                      style={{
                        width: '100%',
                        boxSizing: 'border-box',
                        padding: '11px',
                        borderRadius: '8px',
                        border: '1px solid #cbd5e1',
                        fontSize: '12px',
                      }}
                      required
                    />
                  </div>

                  <div>
                    <label
                      style={{
                        display: 'block',
                        fontSize: '10px',
                        fontWeight: 'bold',
                        color: '#64748b',
                        marginBottom: '4px',
                      }}
                    >
                      @Handle único
                    </label>

                    <input
                      type="text"
                      value={meuPerfil.handle}
                      onChange={(e) =>
                        setMeuPerfil({
                          ...meuPerfil,
                          handle: e.target.value,
                        })
                      }
                      placeholder="@seunome"
                      style={{
                        width: '100%',
                        boxSizing: 'border-box',
                        padding: '11px',
                        borderRadius: '8px',
                        border: '1px solid #cbd5e1',
                        fontSize: '12px',
                      }}
                      required
                    />
                  </div>
                </>
              )}

              <div>
                <label
                  style={{
                    display: 'block',
                    fontSize: '10px',
                    fontWeight: 'bold',
                    color: '#64748b',
                    marginBottom: '4px',
                  }}
                >
                  E-mail
                </label>

                <input
                  type="email"
                  value={authEmail}
                  onChange={(e) =>
                    setAuthEmail(e.target.value)
                  }
                  placeholder="seu@email.com"
                  style={{
                    width: '100%',
                    boxSizing: 'border-box',
                    padding: '11px',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '12px',
                  }}
                  required
                />
              </div>

              <div>
                <label
                  style={{
                    display: 'block',
                    fontSize: '10px',
                    fontWeight: 'bold',
                    color: '#64748b',
                    marginBottom: '4px',
                  }}
                >
                  Senha
                </label>

                <input
                  type="password"
                  value={authSenha}
                  onChange={(e) =>
                    setAuthSenha(e.target.value)
                  }
                  placeholder="••••••••"
                  style={{
                    width: '100%',
                    boxSizing: 'border-box',
                    padding: '11px',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '12px',
                  }}
                  required
                />
              </div>

              <button
                type="submit"
                style={{
                  marginTop: '5px',
                  width: '100%',
                  backgroundColor: '#7c3aed',
                  color: '#ffffff',
                  border: 'none',
                  padding: '12px',
                  borderRadius: '8px',
                  fontSize: '12px',
                  fontWeight: 'bold',
                  cursor: 'pointer',
                }}
              >
                {modoAuth === 'login'
                  ? 'Entrar na Conta'
                  : 'Criar Minha Conta'}
              </button>
            </form>

            <div
              style={{
                textAlign: 'center',
                marginTop: '16px',
                paddingTop: '14px',
                borderTop: '1px solid #e2e8f0',
              }}
            >
              <span
                style={{
                  fontSize: '11px',
                  color: '#64748b',
                }}
              >
                {modoAuth === 'login'
                  ? 'Ainda não possui uma conta?'
                  : 'Já possui uma conta?'}
              </span>

              <button
                type="button"
                onClick={() =>
                  setModoAuth(
                    modoAuth === 'login'
                      ? 'cadastro'
                      : 'login'
                  )
                }
                style={{
                  marginLeft: '5px',
                  background: 'none',
                  border: 'none',
                  color: '#7c3aed',
                  fontSize: '11px',
                  fontWeight: 'bold',
                  cursor: 'pointer',
                  padding: 0,
                }}
              >
                {modoAuth === 'login'
                  ? 'Criar conta'
                  : 'Fazer login'}
              </button>
            </div>
          </div>
        </div>
      )}
      <BrandFooter tone="light" scope="Social"/>
    </main>
  );
}

export default function SocialPage() {
  return (
    <Suspense
      fallback={
        <div
          style={{
            padding: '40px',
            textAlign: 'center',
            color: '#64748b',
          }}
        >
          Carregando comunidade social...
        </div>
      }
    >
      <SocialContent />
    </Suspense>
  );
}