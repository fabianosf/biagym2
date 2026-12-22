import {CheckoutLink} from '../Billing'
import {Recovery} from '../Recovery'
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Activity, BarChart3, Dumbbell, Eye, EyeOff, KeyRound, Lock, Mail } from 'lucide-react'
import { useStudentAuthStore } from '../store/studentAuthStore'
import { useStudentCopy } from './copy'
import { PrimaryButton, Field, PublicShell } from './ui'

const SEEN = 'biagym_onboarding_seen'
const LOGIN_MODE_KEY = 'biagym_login_mode'

export function OnboardingScreen() {
  const navigate = useNavigate()
  const { t } = useStudentCopy()
  const muted = 'text-[var(--aluno-muted)]'
  return (
    <PublicShell>
      <div className="flex flex-col items-center gap-8 py-6 text-center">
        <div>
          <h2 className="text-3xl font-bold">{t.public.onboardingTitle}</h2>
          <p className={`mt-3 leading-6 ${muted}`}>
            {t.public.onboardingBody}
          </p>
        </div>
        <div className="grid grid-cols-3 gap-3 w-full text-sm font-semibold">
          <div className="flex flex-col items-center gap-2 text-[var(--aluno-accent)]"><Dumbbell /><span className="text-xs leading-tight break-words text-[var(--aluno-text)]">Treinos exclusivos</span></div>
          <div className="flex flex-col items-center gap-2 text-[var(--aluno-accent)]"><Activity /><span className="text-xs leading-tight break-words text-[var(--aluno-text)]">Foco em mulheres</span></div>
          <div className="flex flex-col items-center gap-2 text-[var(--aluno-accent)]"><BarChart3 /><span className="text-xs leading-tight break-words text-[var(--aluno-text)]">Resultados reais</span></div>
        </div>
        <Link to="/aluno/demonstracao" className="text-[var(--aluno-accent)] font-semibold">Vídeos de demonstração</Link>
        <CheckoutLink />
        <Link to="/instalar" className="text-[var(--aluno-accent)] font-semibold">Instalar no Android ou iPhone</Link>
        <PrimaryButton onClick={() => { localStorage.setItem(SEEN, '1'); navigate('/aluno') }}>{t.public.start}</PrimaryButton>
      </div>
    </PublicShell>
  )
}

export function LoginScreen() {
  const navigate = useNavigate()
  const { t } = useStudentCopy()
  const login = useStudentAuthStore((s) => s.login)
  const loginWithPassword = useStudentAuthStore((s) => s.loginWithPassword)
  const setPassword = useStudentAuthStore((s) => s.setPassword)
  const isLoading = useStudentAuthStore((s) => s.isLoading)
  const error = useStudentAuthStore((s) => s.error)
  const clearError = useStudentAuthStore((s) => s.clearError)
  const [mode, setMode] = useState<'password' | 'code' | 'choose'>(() => {
    try {
      return sessionStorage.getItem(LOGIN_MODE_KEY) === 'code' ? 'code' : 'password'
    } catch {
      return 'password'
    }
  })
  const [email, setEmail] = useState('')
  const [secret, setSecret] = useState('')
  const [password, setPasswordValue] = useState('')
  const [confirm, setConfirm] = useState('')
  const [show, setShow] = useState(false)
  const muted = 'text-[var(--aluno-muted)]'
  const rules = [
    { ok: password.length >= 10, label: t.public.passwordRulesMin },
    { ok: /[A-Z]/.test(password), label: t.public.passwordRulesUpper },
    { ok: /[a-z]/.test(password), label: t.public.passwordRulesLower },
    { ok: /\d/.test(password), label: t.public.passwordRulesDigit },
  ]
  const passwordReady = rules.every((rule) => rule.ok) && password === confirm && password.length > 0

  useEffect(() => {
    if (!localStorage.getItem(SEEN)) navigate('/aluno/onboarding', { replace: true })
  }, [navigate])

  const switchMode = (next: 'password' | 'code') => {
    clearError()
    setSecret('')
    setShow(false)
    setMode(next)
    try {
      sessionStorage.setItem(LOGIN_MODE_KEY, next)
    } catch { /* ignore */ }
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    clearError()
    const normalizedEmail = email.trim().toLowerCase()
    try {
      if (mode === 'password') {
        // iOS autofill sometimes adds a trailing space
        await loginWithPassword(normalizedEmail, secret.trim())
        navigate('/aluno')
        return
      }
      if (mode === 'code') {
        const outcome = await login(normalizedEmail, secret.trim().toUpperCase())
        if (outcome === 'password') {
          setPasswordValue('')
          setConfirm('')
          setMode('choose')
          return
        }
        navigate('/aluno')
        return
      }
      if (!passwordReady) return
      await setPassword(normalizedEmail, secret.trim().toUpperCase(), password, confirm)
      try {
        sessionStorage.setItem(LOGIN_MODE_KEY, 'password')
      } catch { /* ignore */ }
      navigate('/aluno')
    } catch { /* store */ }
  }

  const eye = (
    <button type="button" onClick={() => setShow((v) => !v)} className="text-[var(--aluno-muted)]" aria-label={show ? 'Ocultar senha' : 'Mostrar senha'}>
      {show ? <EyeOff size={18} /> : <Eye size={18} />}
    </button>
  )

  return (
    <PublicShell>
      <form onSubmit={submit} className="flex flex-col items-center gap-4 py-6">
        <div className="ma-login-title w-full">
          <p>Área da aluna</p>
          <h1>{mode === 'choose' ? 'Crie sua senha' : mode === 'code' ? 'Primeiro acesso' : 'Boas-vindas'}</h1>
        </div>
        {error && <p className="text-[var(--aluno-accent)] text-sm text-center">{error}</p>}
        {mode === 'choose' ? (
          <>
            <p className={`text-sm text-center ${muted}`}>{t.public.createPasswordFor} {email.trim().toLowerCase()}</p>
            <Field icon={<Lock size={18} />} placeholder={t.public.newPassword} value={password} onChange={setPasswordValue} type={show ? 'text' : 'password'} right={eye} />
            <Field icon={<Lock size={18} />} placeholder={t.public.confirmPassword} value={confirm} onChange={setConfirm} type={show ? 'text' : 'password'} />
            <ul className="w-full text-sm space-y-1">
              {rules.map((rule) => (
                <li key={rule.label} className={rule.ok ? 'text-[var(--aluno-accent)]' : muted}>{rule.label}</li>
              ))}
              <li className={password && password === confirm ? 'text-[var(--aluno-accent)]' : muted}>{t.public.passwordRulesMatch}</li>
            </ul>
          </>
        ) : (
          <>
            <p className={`text-sm text-center ${muted}`}>
              {mode === 'code' ? t.public.codeHint : t.public.passwordHint}
            </p>
            <Field
              icon={<Mail size={18} />}
              placeholder={t.public.email}
              value={email}
              onChange={setEmail}
              type="email"
              name="email"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
            />
            <Field
              icon={<Lock size={18} />}
              placeholder={mode === 'code' ? t.public.accessCode : t.public.password}
              value={secret}
              onChange={(v) => setSecret(mode === 'code' ? v.toUpperCase() : v)}
              type={show ? 'text' : 'password'}
              name={mode === 'code' ? 'access-code' : 'password'}
              autoComplete={mode === 'code' ? 'one-time-code' : 'current-password'}
              autoCapitalize="none"
              spellCheck={false}
              right={eye}
            />
          </>
        )}
        <div className="w-full pt-2">
          <PrimaryButton type="submit" disabled={isLoading || (mode === 'choose' && !passwordReady)}>
            {isLoading ? t.public.entering : mode === 'choose' ? t.public.createPassword : t.public.enter}
          </PrimaryButton>
        </div>
        <p className={`text-sm ${muted}`}>{t.public.exclusive} <span className="font-brand text-lg text-[var(--aluno-accent)]">Mãe Atleta</span></p>
        {mode === 'password' && (
          <button type="button" onClick={() => switchMode('code')} className="text-[var(--aluno-accent)] text-sm font-semibold">{t.public.haveCode}</button>
        )}
        {mode === 'code' && (
          <button type="button" onClick={() => switchMode('password')} className="text-[var(--aluno-accent)] text-sm font-semibold">{t.public.usePassword}</button>
        )}
        {mode === 'choose' && (
          <button type="button" onClick={() => switchMode('code')} className="text-[var(--aluno-accent)] text-sm font-semibold">{t.public.back}</button>
        )}
        <CheckoutLink />
        <Link to="/instalar" className="text-[var(--aluno-accent)] text-sm font-semibold">Instalar no Android ou iPhone</Link>
        <Link to="/login" className="text-[var(--aluno-accent)] text-sm font-semibold">{t.public.trainerLogin}</Link>
        <Link to="/aluno/cadastro" className="text-[var(--aluno-accent)] text-sm font-semibold">{t.public.howToEnter}</Link>
        <Link to="/aluno/recuperar" className="text-[var(--aluno-accent)] text-sm font-semibold">Esqueci minha senha ou código</Link>
        <Link to="/aluno/sem-codigo" className={`text-sm ${muted}`}>{t.public.noCodeLink}</Link>
      </form>
    </PublicShell>
  )
}

export function RegisterScreen() {
  const navigate = useNavigate()
  const { t } = useStudentCopy()
  const muted = 'text-[var(--aluno-muted)]'

  return (
    <PublicShell>
      <div className="py-6 space-y-4 text-center">
        <h1 className="text-3xl font-extrabold">{t.public.howTitle}</h1>
        <CheckoutLink />
        <ol className={`text-sm text-left space-y-3 ${muted}`}>
          <li><span className="text-[var(--aluno-accent)] font-extrabold">1.</span> {t.public.how1}</li>
          <li><span className="text-[var(--aluno-accent)] font-extrabold">2.</span> {t.public.how2}</li>
          <li><span className="text-[var(--aluno-accent)] font-extrabold">3.</span> {t.public.how3}</li>
        </ol>
        <PrimaryButton onClick={() => navigate('/aluno')}>{t.public.howCta}</PrimaryButton>
      </div>
    </PublicShell>
  )
}

export function ForgotScreen() {
  const navigate = useNavigate()
  const { t } = useStudentCopy()
  const muted = 'text-[var(--aluno-muted)]'
  return (
    <PublicShell>
      <div className="flex flex-col items-center py-6 text-center gap-4">
        <Recovery/>
        <h2 className="text-2xl font-bold mt-4">{t.public.forgotTitle}</h2>
        <p className={muted}>{t.public.forgotBody}</p>
        <PrimaryButton
          onClick={() => {
            try {
              sessionStorage.setItem(LOGIN_MODE_KEY, 'code')
            } catch { /* ignore */ }
            navigate('/aluno')
          }}
        >
          {t.public.forgotCta}
        </PrimaryButton>
      </div>
    </PublicShell>
  )
}

export function NoCodeScreen() {
  const navigate = useNavigate()
  const { t } = useStudentCopy()
  const muted = 'text-[var(--aluno-muted)]'
  return (
    <PublicShell>
      <div className="py-6 flex flex-col gap-4">
        <button type="button" className="text-[var(--aluno-accent)] font-semibold text-left" onClick={() => navigate('/aluno')}>← {t.public.back}</button>
        <div className="mx-auto w-20 h-20 rounded-full bg-[var(--aluno-card)] flex items-center justify-center text-[var(--aluno-accent)]"><KeyRound size={36} /></div>
        <h1 className="text-2xl font-extrabold text-center">{t.public.noCodeTitle}</h1>
        <p className={`text-center ${muted}`}>{t.public.noCodeBody}</p>
        <CheckoutLink />
        <Link to="/aluno/recuperar" className="text-center underline">Receber link para criar senha</Link>
        <PrimaryButton onClick={() => navigate('/aluno')}>{t.public.noCodeCta}</PrimaryButton>
      </div>
    </PublicShell>
  )
}
