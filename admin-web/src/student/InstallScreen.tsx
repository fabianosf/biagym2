import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { PublicShell } from './ui'

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }
let pending: InstallEvent | null = null
window.addEventListener('beforeinstallprompt', (event) => {
  // Keep the native install UI available outside the dedicated install page.
  if (window.location.pathname === '/instalar') event.preventDefault()
  pending = event as InstallEvent
})
window.addEventListener('appinstalled', () => { pending = null })

export default function InstallScreen() {
  const [platform, setPlatform] = useState<'android' | 'ios' | null>(null)
  const [installed, setInstalled] = useState(() => window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true)
  useEffect(() => {
    const done = () => setInstalled(true)
    window.addEventListener('appinstalled', done)
    return () => window.removeEventListener('appinstalled', done)
  }, [])
  async function android() {
    setPlatform('android')
    const event = pending
    if (!event) return
    pending = null
    try {
      await event.prompt()
      const choice = await event.userChoice
      if (choice.outcome === 'accepted') setInstalled(true)
    } catch { /* manual instructions remain available */ }
  }
  const button = 'w-full rounded-2xl border border-[var(--aluno-line)] bg-[var(--aluno-card)] p-4 font-bold text-left'
  return <PublicShell><div className="py-6 space-y-4">
    <h1 className="text-2xl font-extrabold text-center">Instale o Mãe Atleta</h1>
    <p className="text-center text-sm">Acesse seus treinos direto da tela inicial, sem lojas de aplicativos.</p>
    {installed ? <p role="status">Aplicativo instalado ou instalação aceita.</p> : <>
      <button type="button" className={button} onClick={() => void android()}>Android · Instalar aplicativo</button>
      <button type="button" className={button} onClick={() => setPlatform('ios')}>iPhone · Instalar aplicativo</button>
      {platform === 'android' && <p role="status" className="text-sm">Abra esta página no Chrome. No menu de três pontos, escolha Instalar aplicativo ou Adicionar à tela inicial e confirme.</p>}
      {platform === 'ios' && <p role="status" className="text-sm">Abra esta página no Safari. Toque em Compartilhar, escolha Adicionar à Tela de Início e confirme em Adicionar. Se aparecer a opção Abrir como App da Web, mantenha-a ativada.</p>}
    </>}
    {!window.isSecureContext && <p className="text-sm">A instalação requer acesso por HTTPS.</p>}
    <Link to="/aluno" className="block text-center font-semibold text-[var(--aluno-accent)]">Voltar para o aplicativo</Link>
  </div></PublicShell>
}
