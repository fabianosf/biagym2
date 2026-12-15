import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowUpRight, Eye, EyeOff, Lock, Mail } from 'lucide-react'
import { useAdminAuthStore } from '../store/adminAuthStore'
import { PrimaryButton, Field, PublicShell } from '../student/ui'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const { login, isLoading, error, clearError } = useAdminAuthStore()
  const navigate = useNavigate()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (isLoading) return
    clearError()
    try {
      await login(email.trim().toLowerCase(), password)
      navigate('/')
    } catch { /* error displayed below */ }
  }

  return (
    <PublicShell>
      <form onSubmit={handleSubmit} className="entry-form">
        <div className="entry-title">
          <p>Painel administrativo</p>
          <h1>Boas-vindas</h1>
        </div>
        {error && <p role="alert" className="entry-error">{error}</p>}
        <Field icon={<Mail size={19} />} placeholder="E-mail" type="email" value={email}
          onChange={setEmail} name="email" autoComplete="username" autoCapitalize="none" spellCheck={false} />
        <Field icon={<Lock size={19} />} placeholder="Senha" value={password}
          onChange={setPassword} name="password" autoComplete="current-password"
          type={showPassword ? 'text' : 'password'} right={
            <button type="button" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}>
              {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
            </button>
          } />
        <PrimaryButton type="submit" disabled={isLoading}>{isLoading ? 'Entrando...' : 'Entrar'}</PrimaryButton>
        <div className="entry-foot">É aluna? <Link to="/aluno">Acessar área da aluna <ArrowUpRight size={16} /></Link></div>
      </form>
    </PublicShell>
  )
}
