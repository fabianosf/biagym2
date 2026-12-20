import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, Lock, Mail } from 'lucide-react'
import { useAdminAuthStore } from '../store/adminAuthStore'
import { AthleteMark, PrimaryButton, Field, PublicShell } from '../student/ui'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const { login, isLoading, error, clearError } = useAdminAuthStore()
  const navigate = useNavigate()
  const muted = 'text-[var(--aluno-muted)]'

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    clearError()
    try {
      await login(email, password)
      navigate('/')
    } catch {
      // error handled in store
    }
  }

  return (
    <PublicShell>
      <form onSubmit={handleSubmit} className="min-h-full flex flex-col items-center justify-center px-7 gap-4">
        <AthleteMark className="mb-2 h-36 w-auto max-h-36" />
        <p className={`text-sm mb-3 ${muted}`}>Painel administrativo</p>
        {error && <p className="text-red-400 text-sm text-center">{error}</p>}
        <Field
          icon={<Mail size={18} />}
          placeholder="E-mail"
          value={email}
          onChange={setEmail}
          type="email"
        />
        <Field
          icon={<Lock size={18} />}
          placeholder="Senha"
          value={password}
          onChange={setPassword}
          type={showPassword ? 'text' : 'password'}
          right={
            <button type="button" onClick={() => setShowPassword((v) => !v)} className="text-slate-400" aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}>
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          }
        />
        <div className="w-full pt-2">
          <PrimaryButton type="submit">{isLoading ? 'Entrando...' : 'Entrar'}</PrimaryButton>
        </div>
        <p className={`text-sm ${muted}`}>
          Acesso exclusivo para administradores
          <Link className="block underline" to="/aluno/recuperar">Esqueci minha senha</Link>
        </p>
        <Link to="/aluno" className="text-sm font-semibold text-[var(--aluno-accent)]">
          Entrar na área do aluno
        </Link>
      </form>
    </PublicShell>
  )
}
