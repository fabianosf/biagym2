import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, ArrowUpRight, Eye, EyeOff, Lock, Mail, Moon, Sun } from 'lucide-react'
import { useAdminAuthStore } from '../store/adminAuthStore'
import { useAuthTheme } from '../student/ui'
import '../styles/admin-login.css'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const { login, isLoading, error, clearError } = useAdminAuthStore()
  const { theme, dark, toggle } = useAuthTheme()
  const navigate = useNavigate()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (isLoading) return
    clearError()
    try {
      await login(email.trim(), password)
      navigate('/')
    } catch {
      // error handled in store
    }
  }

  return (
    <main className="ma-login" data-theme={theme}>
      <div className="ma-login-photo">
        <img src="/images/studio.webp" alt="" />
        <div className="ma-login-brand" role="img" aria-label="Mãe Atleta">
          <span className="ma-login-monogram" aria-hidden="true" />
          <span aria-hidden="true">Mãe Atleta</span>
        </div>
        <div className="ma-login-message" aria-hidden="true">
          Seu ritmo.<br />
          <em>Sua força.</em>
        </div>
      </div>

      <div className="ma-login-body">
        <button type="button" onClick={toggle} className="ma-login-theme"
          aria-label={dark ? 'Usar tema claro' : 'Usar tema escuro'}>
          {dark ? <Sun size={19} /> : <Moon size={19} />}
        </button>

        <form onSubmit={handleSubmit} className="ma-login-form">
          <div className="ma-login-title">
            <p>Painel administrativo</p>
            <h1>Boas-vindas</h1>
          </div>
          {error && <p role="alert" className="ma-login-error">{error}</p>}

          <div className="ma-login-field">
            <label htmlFor="admin-email">E-mail</label>
            <div className="ma-login-control">
              <Mail size={19} aria-hidden="true" />
              <input id="admin-email" name="email" type="email" value={email}
                onChange={(e) => setEmail(e.target.value)} placeholder="nome@exemplo.com"
                autoComplete="username" autoCapitalize="none" spellCheck={false} required />
            </div>
          </div>

          <div className="ma-login-field">
            <label htmlFor="admin-password">Senha</label>
            <div className="ma-login-control">
              <Lock size={19} aria-hidden="true" />
              <input id="admin-password" name="password" value={password}
                type={showPassword ? 'text' : 'password'} onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••" autoComplete="current-password" required />
              <button type="button" onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}>
                {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>
          </div>

          <p className="ma-login-forgot"><Link to="/aluno/recuperar">Esqueci minha senha</Link></p>

          <button type="submit" className="ma-login-submit" disabled={isLoading}>
            {isLoading ? 'Entrando...' : <>Entrar <ArrowRight size={19} /></>}
          </button>

          <div className="ma-login-foot">
            É aluna? <Link to="/aluno">Acessar área da aluna <ArrowUpRight size={16} /></Link>
          </div>
        </form>
      </div>
    </main>
  )
}
