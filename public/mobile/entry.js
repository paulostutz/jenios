(() => {
  'use strict';
  let promptEvent = null;
  const installButton = () => document.querySelector('#install-button');
  const connection = () => { const notice = document.querySelector('#offline-notice'); if (notice) notice.hidden = navigator.onLine; };
  connection(); window.addEventListener('online', connection); window.addEventListener('offline', connection);
  window.addEventListener('beforeinstallprompt', event => { event.preventDefault(); promptEvent = event; const button = installButton(); if (button) button.hidden = false; });
  document.addEventListener('click', async event => {
    const button = installButton();
    if (!promptEvent || event.target !== button) return;
    const selected = promptEvent; promptEvent = null; button.hidden = true;
    try { await selected.prompt(); await selected.userChoice; } catch { /* Instructions remain available. */ }
  });
  window.addEventListener('appinstalled', () => { promptEvent = null; const button = installButton(); if (button) button.hidden = true; });
  if (location.pathname === '/mobile.html' && 'serviceWorker' in navigator && window.isSecureContext) navigator.serviceWorker.register('/jenios-mobile-sw.js', { scope: '/' }).catch(() => { /* Online flows remain usable. */ });
  const normalize = value => value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const update = input => {
    const results = document.querySelector('#jenios-service-results');
    const summary = document.querySelector('#jenios-service-result-status');
    const list = results?.querySelector('ul');
    if (!results || !summary || !list) return;
    const words = normalize(input.value.trim()).split(/\s+/).filter(Boolean);
    list.replaceChildren();
    results.hidden = words.length === 0;
    if (results.hidden) { summary.textContent = ''; return; }
    const destinations = [...document.querySelectorAll('.jenios-start a[data-jenios-dest][href]')].filter(a => {
      const searchable = normalize(a.dataset.jeniosDest + ' ' + (a.dataset.jeniosTerms || ''));
      return words.every(word => searchable.includes(word));
    });
    summary.textContent = destinations.length
      ? destinations.length === 1 ? '1 atalho encontrado.' : destinations.length + ' atalhos encontrados.'
      : 'Nenhum atalho encontrado. Tente outro nome.';
    for (const destination of destinations) {
      const [name, description] = destination.dataset.jeniosDest.split('|');
      const li = document.createElement('li'), link = document.createElement('a');
      const title = document.createElement('strong'), detail = document.createElement('small');
      link.setAttribute('href', destination.getAttribute('href'));
      title.textContent = name; detail.textContent = description;
      link.append(title, detail); li.append(link); list.append(li);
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
})();
