(() => {
  'use strict';
  if (window.__jeniosEntryLoaded) return;
  window.__jeniosEntryLoaded = true;
  const connection = () => { const notice = document.querySelector('#offline-notice'); if (notice) notice.hidden = navigator.onLine; };
  connection(); window.addEventListener('online', connection); window.addEventListener('offline', connection);
  if (location.pathname === '/mobile.html' && 'serviceWorker' in navigator && window.isSecureContext) navigator.serviceWorker.register('/jenios-mobile-sw.js', { scope: '/' }).catch(() => { /* Online flows remain usable. */ });
  const normalize = value => value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const favoritesKey = 'jenios:servicos-externos:favoritos:v1';
  const initial = ['uber','ifood','mercado-livre','correios'];
  let catalog = null, volatileFavorites = null, catalogLoad = null, activeFilter = "";
  const matching = (text, words) => words.every(word => normalize(text).includes(word));
  const wordsFrom = value => normalize(value.trim()).split(/\s+/).filter(Boolean);
  const favoriteIds = () => {
    if (volatileFavorites) return volatileFavorites;
    try {
      const saved = JSON.parse(localStorage.getItem(favoritesKey));
      if (Array.isArray(saved)) return saved.filter(id=>typeof id==='string').slice(0,4);
    } catch {}
    return initial;
  };
  const serviceText = item => item.name + ' ' + item.terms + ' ' + item.tags.map(tag => catalog.groups[tag]).join(' ');
  const officialUrl = value => { try { const url = new URL(value); return url.protocol === 'https:' && !url.username && !url.password ? url.href : null; } catch { return null; } };
  const catalogLink = item => item.id==='jenios-platform-trade' && item.url==='/dashboard' ? '/dashboard' : officialUrl(item.url);
  const appendLink = (container, item, href, description, external) => {
    const link = document.createElement('a'), body = document.createElement('span'), title = document.createElement('strong'), detail = document.createElement('small');
    link.href = href;
    if (external) link.rel = 'noreferrer';
    title.textContent = item; detail.textContent = description;
    body.append(title, detail); link.append(body); container.append(link);
  };
  const refreshCatalog = () => {
    if (!catalog) return;
    const ids = favoriteIds();
    const home = document.getElementById('jn-external-favorites');
    if(home) {
      const output = document.createDocumentFragment();
      const allLink = home.querySelector('.jn-shortcut-all');
      const featured = [...new Set([...ids,'99','blablacar','airalo','google-maps','gov-br','clickbus','sympla'])].slice(0,7);

      for(const id of featured) {
        const item = catalog.items.find(service=>service.id===id);
        const href = item && catalogLink(item);
        if (!href) continue;
        appendLink(output,item.name,href,href==='/dashboard'?'Abre na Jenios':'Abre fora do Jenios',href!=='/dashboard');
        const anchor=output.lastElementChild;
        if(ids.includes(id)) anchor.dataset.savedFavorite='true';
        const image=/^\/mobile\/brands\/[a-z0-9-]+\.png$/.test(item.image||'')?item.image:officialUrl(item.image);
        const badge=document.createElement(image?'img':'span');
        if(image){
          badge.className='jn-service-logo';
          badge.alt='';
          badge.src=image;
          badge.referrerPolicy='no-referrer';
          badge.style.backgroundImage='none';
        } else if (item.icon) {
          badge.className='jn-service-logo jn-service-sprite';
          const coordinates=item.icon.split(' ').map(coord=>parseInt(coord,10)/32);
          badge.style.setProperty('--tile-x',coordinates[0]);
          badge.style.setProperty('--tile-y',coordinates[1]);
        } else {
          badge.className='jn-start-icon jn-tonal-blue';
          const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
          svg.setAttribute('viewBox','0 0 24 24'); svg.setAttribute('aria-hidden','true');
          const drawing=document.createElementNS(svg.namespaceURI,'path');
          drawing.setAttribute('d',catalog.categoryIcons?.[item.tags[0]] || 'M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z');
          svg.append(drawing); badge.append(svg);
        }
        badge.dataset.brand=id;
        badge.setAttribute('aria-hidden','true');
        anchor.prepend(badge);
      }
      if(allLink) output.append(allLink);
      home.replaceChildren(output);
    }
    const directory = document.getElementById('jn-external-catalog');
    if (!directory) return;
    const words = wordsFrom(document.getElementById('jn-external-search').value);
    const filter = activeFilter;
    let visible = 0;
    const control=document.getElementById('jn-favorites-edit');
    const editing=control?.getAttribute('aria-pressed')==='true';
    if(control)control.hidden=false;
    for(const company of directory.querySelectorAll('[data-jenios-company]')){
      company.hidden=!!filter || !matching(company.textContent,words);
      if(!company.hidden)visible++;
    }
    for(const card of directory.querySelectorAll('[data-service]')) {
      const item = catalog.items.find(service=>service.id===card.dataset.service);
      if (!item) continue;
      const selected = ids.includes(item.id);
      const inFilter = !filter || (filter==='favorites' ? selected : item.tags.some(tag=>(catalog.groupFilters?.[filter] || [filter]).includes(tag)));
      card.hidden = !matching(serviceText(item),words) || !inFilter;
      if (!card.hidden) visible++;
      const button = card.querySelector('button');
      button.hidden=!editing;
      button.textContent = selected ? 'Remover' : 'Fixar';
      button.setAttribute('aria-pressed',String(selected));
      button.setAttribute('aria-label',(selected ? 'Remover dos favoritos: ' : 'Favoritar ')+item.name);
    }
    for(const group of directory.querySelectorAll('[data-directory-group]'))group.hidden=!group.querySelector('.jn-external-card:not([hidden])');
    setDirectoryStatus(visible ? visible+' serviço(s).'+(editing?' Você pode fixar até quatro no Início.':'') : 'Nenhum serviço encontrado.');
  };
  const setDirectoryStatus = message => { const status = document.getElementById('jn-external-status'); if(status) status.textContent = message; };
  const ensureCatalog = () => {
    if(catalog || catalogLoad) return;
    catalogLoad = fetch('/mobile/servicos.json',{credentials:'omit'}).then(response=>{if(!response.ok)throw Error();return response.json();}).then(value=>{
      if(!value.groups || !Array.isArray(value.items))throw Error();
      catalog = value; refreshCatalog();
      const search=document.getElementById('jenios-service-search'); if(search?.value)update(search);
    }).catch(()=>{}).finally(()=>{catalogLoad=null;});
  };
  document.addEventListener('click', event => {
    const edit=event.target?.closest?.('#jn-favorites-edit');
    if(edit){
      const enabled=edit.getAttribute('aria-pressed')!=='true';
      edit.setAttribute('aria-pressed',String(enabled));
      edit.textContent=enabled?'Concluir edição':'Editar favoritos';
      refreshCatalog();return;
    }
    const button = event.target?.closest?.('#jn-external-catalog button[data-favorite]');
    if (!button || !catalog) return;
    const selected = favoriteIds();
    if (!selected.includes(button.dataset.favorite) && selected.length>=4) {setDirectoryStatus('Remova um favorito antes de adicionar outro.');return;}
    volatileFavorites = selected.includes(button.dataset.favorite) ? selected.filter(id=>id!==button.dataset.favorite) : [...selected,button.dataset.favorite];
    try { localStorage.setItem(favoritesKey,JSON.stringify(volatileFavorites)); } catch {}
    refreshCatalog();
  });
  document.addEventListener('input', event=>{if(event.target?.id==='jn-external-search')refreshCatalog();});
  window.addEventListener('storage', event=>{if(event.key===favoritesKey){volatileFavorites=null;refreshCatalog();}});
  const update = input => {
    const results = document.querySelector('#jenios-service-results');
    const summary = document.querySelector('#jenios-service-result-status');
    const list = results?.querySelector('ul');
    if (!results || !summary || !list) return;
    const words = wordsFrom(input.value);
    list.replaceChildren();
    results.hidden = words.length === 0;
    if (results.hidden) { summary.textContent = ''; return; }
    const destinations = [...document.querySelectorAll('.jenios-start a[data-jenios-dest][href]')].filter(a => {
      const searchable = normalize(a.dataset.jeniosDest + ' ' + (a.dataset.jeniosTerms || ''));
      return words.every(word => searchable.includes(word));
    });
    const external = catalog?.items.filter(item=>matching(serviceText(item),words) && officialUrl(item.url)) || [];
    const count = destinations.length + external.length;
    summary.textContent = count ? (count === 1 ? '1 atalho encontrado.' : count + ' atalhos encontrados.') : 'Nenhum atalho encontrado. Tente outro nome.';
    for (const destination of destinations) {
      const [name, description] = destination.dataset.jeniosDest.split('|');
      const li = document.createElement('li'); appendLink(li,name,destination.getAttribute('href'),description,false); list.append(li);
    }
    for (const item of external) {
      const li = document.createElement('li'); appendLink(li,item.name,officialUrl(item.url),'Abre fora do Jenios',true); list.append(li);
    }
  };
  // The same entry is also rendered by Next's /inicio route; delegated events
  // continue working if the user navigates away and back within the browser.
  document.addEventListener('input', event => {
    if (event.target?.id === 'jenios-service-search') update(event.target);
  });
  document.addEventListener('submit', event => {
    if (!event.target?.classList.contains('jn-start-search')) return;
    const input = event.target.querySelector('#jenios-service-search');
    if (!input) return;
    event.preventDefault(); update(input);
    document.querySelector('#jenios-service-results a')?.focus();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && event.target?.id === 'jenios-service-search') { event.target.value = ''; update(event.target); }
  });
  let lastSurface = null;
  const mount = () => {
    const surface = document.querySelector('#jn-external-catalog, #jn-external-favorites');
    const category=surface?.dataset?.selectedCategory||'';
    if (lastSurface===surface && activeFilter===category) return;
    lastSurface=surface;
    activeFilter=category;
    if(surface) {ensureCatalog(); refreshCatalog();}
  };
  new MutationObserver(mount).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['data-selected-category']});
  mount();
})();
