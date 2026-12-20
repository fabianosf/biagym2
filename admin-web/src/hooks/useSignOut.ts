import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useToast } from '../lib/toast'

export function useSignOut(logout: () => Promise<void>, destination: string, onDone?: () => void) {
  const navigate = useNavigate()
  const toast = useToast()
  const lock = useRef(false)
  const [busy, setBusy] = useState(false)
  async function signOut() {
    if (lock.current) return
    lock.current = true
    setBusy(true)
    try {
      await logout()
      navigate(destination, { replace: true })
      onDone?.()
    } catch {
      toast.error('Não foi possível confirmar a saída. Verifique a conexão e tente novamente.')
    } finally {
      lock.current = false
      setBusy(false)
    }
  }
  return { busy, signOut }
}
