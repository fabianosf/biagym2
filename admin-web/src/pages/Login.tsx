import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, Lock, Mail, Shield } from 'lucide-react'
import { useAdminAuthStore } from '../store/adminAuthStore'
import { CyanButton, Field, PublicShell, useAuthTheme } from '../student/ui'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const { login, isLoading, error, clearError } = useAdminAuthStore()
  const navigate = useNavigate()
  const { dark } = useAuthTheme()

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
      <form onSubmit={handleSubmit} className="min-h-screen flex flex-col items-center justify-center px-7 gap-4">
        <div className="w-24 h-24 rounded-full border-2 border-[#22D3EE] flex items-center justify-center text-[#22D3EE] mb-1">
          <Shield size={42} />
        </div>
        <h1 className="text-4xl font-extrabold text-[#22D3EE] mb-1">BiaGym</h1>
        <p className={`text-sm mb-3 ${dark ? 'text-slate-400' : 'text-slate-500'}`}>Painel administrativo</p>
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
          <CyanButton type="submit">{isLoading ? 'Entrando...' : 'Entrar'}</CyanButton>
        </div>
        <p className={`text-sm ${dark ? 'text-slate-400' : 'text-slate-500'}`}>
          Acesso exclusivo para administradores
        </p>
        <Link to="/aluno/login" className="text-[#22D3EE] text-sm font-semibold">
          Entrar na área do aluno
        </Link>
      </form>
    </PublicShell>
  )
}
