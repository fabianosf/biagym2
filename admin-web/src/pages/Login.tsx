import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, Lock, User } from 'lucide-react'
import { useAdminAuthStore } from '../store/adminAuthStore'
import { PrimaryButton, Field, LoginShell } from '../student/ui'

export default function Login() {
  const [otp,setOtp] = useState('')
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
      await login(email, password, otp)
      navigate('/')
    } catch {
      // error handled in store
    }
  }

  return (
    <LoginShell admin>
      <form onSubmit={handleSubmit} className="login-form">
        <header><h1>Painel administrativo</h1><p className={muted}>Entre com sua conta de administradora.</p></header>
        {error && <p role="alert" className="login-error">{error}</p>}
        <Field
          icon={<User size={18} />}
          label="Login" name="email" autoComplete="username" placeholder="Usuário ou e-mail"
          value={email}
          onChange={setEmail}
          type="text"
        />
        <Field
          icon={<Lock size={18} />}
          name="password" label="Senha" autoComplete="current-password" placeholder="Digite sua senha"
          value={password}
          onChange={setPassword}
          type={showPassword ? 'text' : 'password'}
          right={
            <button type="button" onClick={() => setShowPassword((v) => !v)} className="text-slate-400" aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}>
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          }
        />
        <details className="w-full text-sm" open={!!error?.includes('autenticador')||undefined}><summary>Usar código de dois fatores</summary><input className="ma-field mt-2" aria-label="Código de autenticação" inputMode="numeric" autoComplete="one-time-code" value={otp} maxLength={6} onChange={e=>setOtp(e.target.value)}/></details>
        <div className="w-full pt-2">
          <PrimaryButton type="submit" disabled={isLoading}>{isLoading ? 'Entrando...' : 'Entrar'}</PrimaryButton>
        </div>
        <Link className="login-footer" to="/aluno">Acessar a área da aluna</Link>
      </form>
    </LoginShell>
  )
}
