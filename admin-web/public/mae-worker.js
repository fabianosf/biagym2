// Network only. No storage of account data, paid media or authentication responses.
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()))
self.addEventListener('fetch', event => {
  const request = event.request
  if (request.method !== 'GET' || request.mode !== 'navigate') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin || !/^\/aluno(?:\/|$)/.test(url.pathname)) return
  event.respondWith(fetch(request).catch(() => new Response(
    `<!doctype html><html lang="pt-BR"><meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Mãe Atleta | Sem conexão</title>
    <style>body{background:#f9f5f6;color:#42152b;font:17px system-ui;text-align:center;padding:18vh 1rem}
    a{display:inline-block;padding:1rem;background:#81274b;color:white;border-radius:1rem;text-decoration:none}</style>
    <h1>Você está sem conexão</h1><p>Reconecte-se para acessar seus treinos.</p>
    <a href="/aluno">Tentar novamente</a></html>`,
    {status:503, headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}}
  )))
})

self.addEventListener('push', event => {
  event.waitUntil(self.registration.showNotification('Mãe Atleta', {
    body: 'Há um novo aviso para você.', icon: '/mae-192.png', tag: 'mae-avisos'
  }))
})
self.addEventListener('notificationclick', event => {
  event.notification.close()
  event.waitUntil(self.clients.openWindow('/aluno/notificacoes'))
})
