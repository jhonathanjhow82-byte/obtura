// Os avisos do painel no celular. Não guarda página nenhuma: o painel é sempre o que está no ar.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('push', e => {
  let a = {};
  try { a = e.data.json(); } catch { /* (veio vazio: ainda assim o celular exige mostrar algo) */ }
  e.waitUntil(self.registration.showNotification(a.title || 'Obtura', { body: a.body || 'Tem novidade no seu painel.', tag: a.tag || 'obtura', icon: 'icone-branco-192.png', badge: 'selo.png', lang: 'pt-BR', data: { url: a.url || '#inicio' } }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const u = new URL(e.notification.data?.url || '#inicio', self.registration.scope).href;
  e.waitUntil((async () => {
    for (const c of await self.clients.matchAll({ type: 'window', includeUncontrolled: true })) if (c.url.startsWith(self.registration.scope)) { c.postMessage({ ir: new URL(u).hash }); return c.focus(); }
    return self.clients.openWindow(u);
  })());
});
