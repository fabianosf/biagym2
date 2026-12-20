import { useEffect, useState } from 'react'

// This app doesn't register a worker. A previous project may share the dev port.
// Offer a targeted reset, never delete unrelated caches or production workers.
export function LocalWorkerNotice() {
  const [worker, setWorker] = useState<ServiceWorkerRegistration>()
  const [message, setMessage] = useState('')
  useEffect(() => {
    if (!import.meta.env.DEV || !['localhost','127.0.0.1'].includes(location.hostname)
        || !navigator.serviceWorker?.controller) return
    navigator.serviceWorker.getRegistration('/').then(reg => {
      if (reg?.scope === location.origin + '/' && reg.active?.scriptURL === location.origin + '/sw.js') {
        setWorker(reg)
      }
    }).catch(() => {})
  }, [])
  if (!worker) return null
  return <aside role="status" className="fixed z-[100] bottom-4 inset-x-4 mx-auto max-w-lg rounded-xl bg-stone-900 text-white p-4 shadow-lg text-sm">
    <p>{message || 'Um serviço antigo (sw.js) controla esta porta e pode impedir a navegação.'}</p>
    <button className="mt-3 font-bold underline" onClick={async () => {
      try {
        await worker.unregister()
        location.reload()
      } catch {
        setMessage('Não foi possível remover o serviço. Confira os Service Workers no navegador.')
      }
    }}>Remover serviço local e recarregar</button>
    <button className="ml-4" onClick={() => setWorker(undefined)}>Fechar</button>
  </aside>
}
