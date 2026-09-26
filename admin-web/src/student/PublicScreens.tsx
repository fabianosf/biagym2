import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Activity, BarChart3, Dumbbell, Eye, EyeOff, KeyRound, Lock, Mail } from 'lucide-react'
import { useStudentAuthStore } from '../store/studentAuthStore'
import { useStudentCopy } from './copy'
import { AthleteMark, PrimaryButton, Field, PublicShell, useAuthTheme } from './ui'

const SEEN = 'biagym_onboarding_seen'

export function OnboardingScreen() {
  const navigate = useNavigate()
  const { dark } = useAuthTheme()
  const { t } = useStudentCopy()
  const muted = dark ? 'text-slate-400' : 'text-slate-500'
  return (
    <PublicShell>
      <div className="min-h-full flex flex-col items-center justify-between px-7 py-16 text-center">
        <div>
          <AthleteMark className="mx-auto mb-5 h-52 w-auto" />
          <h2 className="mt-8 text-2xl font-bold">{t.public.onboardingTitle}</h2>
          <p className={`mt-3 leading-6 ${muted}`}>
            {t.public.onboardingBody}
          </p>
        </div>
        <div className="grid grid-cols-3 gap-3 w-full text-sm font-semibold">
          <div className="flex flex-col items-center gap-2 text-[var(--aluno-accent)]"><Dumbbell /><span className={`text-xs leading-tight break-words ${dark ? 'text-white' : 'text-slate-900'}`}>Treinos exclusivos</span></div>
          <div className="flex flex-col items-center gap-2 text-[var(--aluno-accent)]"><Activity /><span className={`text-xs leading-tight break-words ${dark ? 'text-white' : 'text-slate-900'}`}>Foco em mulheres</span></div>
          <div className="flex flex-col items-center gap-2 text-[var(--aluno-accent)]"><BarChart3 /><span className={`text-xs leading-tight break-words ${dark ? 'text-white' : 'text-slate-900'}`}>Resultados reais</span></div>
        </div>
        <PrimaryButton onClick={() => { localStorage.setItem(SEEN, '1'); navigate('/aluno') }}>{t.public.start}</PrimaryButton>
      </div>
    </PublicShell>
  )
}

const passwordRules = (value: string) => [
  { ok: value.length >= 10, label: 'No mínimo 10 caracteres' },
  { ok: /[A-Z]/.test(value), label: 'Uma letra maiúscula' },
  { ok: /[a-z]/.test(value), label: 'Uma letra minúscula' },
  { ok: /\d/.test(value), label: 'Um número' },
]

export function LoginScreen() {
  const navigate = useNavigate()
  const { t } = useStudentCopy()
  const login = useStudentAuthStore((s) => s.login)
  const loginWithPassword = useStudentAuthStore((s) => s.loginWithPassword)
  const setPassword = useStudentAuthStore((s) => s.setPassword)
  const isLoading = useStudentAuthStore((s) => s.isLoading)
  const error = useStudentAuthStore((s) => s.error)
  const clearError = useStudentAuthStore((s) => s.clearError)
  const [mode, setMode] = useState<'password' | 'code' | 'choose'>('password')
  const [email, setEmail] = useState('')
  const [secret, setSecret] = useState('')
  const [password, setPasswordValue] = useState('')
  const [confirm, setConfirm] = useState('')
  const [show, setShow] = useState(false)
  const { dark } = useAuthTheme()
  const muted = dark ? 'text-slate-400' : 'text-slate-500'
  const rules = passwordRules(password)
  const passwordReady = rules.every((rule) => rule.ok) && password === confirm && password.length > 0

  useEffect(() => {
    if (!localStorage.getItem(SEEN)) navigate('/aluno/onboarding', { replace: true })
  }, [navigate])

  const switchMode = (next: 'password' | 'code') => {
    clearError()
    setSecret('')
    setShow(false)
    setMode(next)
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    clearError()
    const normalizedEmail = email.trim().toLowerCase()
    try {
      if (mode === 'password') {
        await loginWithPassword(normalizedEmail, secret)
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
      navigate('/aluno')
    } catch { /* store */ }
  }

  const eye = (
    <button type="button" onClick={() => setShow((v) => !v)} className="text-slate-400" aria-label={show ? 'Ocultar senha' : 'Mostrar senha'}>
      {show ? <EyeOff size={18} /> : <Eye size={18} />}
    </button>
  )

  return (
    <PublicShell>
      <form onSubmit={submit} className="min-h-full flex flex-col items-center justify-center px-7 gap-4">
        <AthleteMark className="mb-2 h-44 w-auto" />
        {error && <p className="text-red-400 text-sm text-center">{error}</p>}
        {mode === 'choose' ? (
          <>
            <p className={`text-sm text-center ${muted}`}>Crie a senha de {email.trim().toLowerCase()}</p>
            <Field icon={<Lock size={18} />} placeholder="Nova senha" value={password} onChange={setPasswordValue} type={show ? 'text' : 'password'} right={eye} />
            <Field icon={<Lock size={18} />} placeholder="Confirmar senha" value={confirm} onChange={setConfirm} type={show ? 'text' : 'password'} />
            <ul className="w-full text-sm space-y-1">
              {rules.map((rule) => (
                <li key={rule.label} className={rule.ok ? 'text-[var(--aluno-accent)]' : muted}>{rule.label}</li>
              ))}
              <li className={password && password === confirm ? 'text-[var(--aluno-accent)]' : muted}>As duas senhas iguais</li>
            </ul>
          </>
        ) : (
          <>
            <Field icon={<Mail size={18} />} placeholder="E-mail" value={email} onChange={setEmail} type="email" />
            <Field
              icon={<Lock size={18} />}
              placeholder={mode === 'code' ? 'Código de Acesso' : 'Senha'}
              value={secret}
              onChange={(v) => setSecret(mode === 'code' ? v.toUpperCase() : v)}
              type={show ? 'text' : 'password'}
              right={eye}
            />
          </>
        )}
        <div className="w-full pt-2">
          <PrimaryButton type="submit" disabled={isLoading || (mode === 'choose' && !passwordReady)}>
            {isLoading ? 'Entrando...' : mode === 'choose' ? 'Criar senha' : 'Entrar'}
          </PrimaryButton>
        </div>
        <p className={`text-sm ${muted}`}>{t.public.exclusive} <span className="font-brand text-lg text-[var(--aluno-accent)]">Mãe Atleta</span></p>
        {mode === 'password' && (
          <button type="button" onClick={() => switchMode('code')} className="text-[var(--aluno-accent)] text-sm font-semibold">Tenho um código</button>
        )}
        {mode === 'code' && (
          <button type="button" onClick={() => switchMode('password')} className="text-[var(--aluno-accent)] text-sm font-semibold">Entrar com senha</button>
        )}
        {mode === 'choose' && (
          <button type="button" onClick={() => switchMode('code')} className="text-[var(--aluno-accent)] text-sm font-semibold">Voltar</button>
        )}
        <Link to="/aluno/cadastro" className="text-[var(--aluno-accent)] text-sm font-semibold">Como entrar</Link>
        <Link to="/aluno/recuperar" className="text-[var(--aluno-accent)] text-sm font-semibold">Perdi o código</Link>
        <Link to="/aluno/sem-codigo" className={`text-sm ${muted}`}>Não tenho código</Link>
      </form>
    </PublicShell>
  )
}

export function RegisterScreen() {
  const navigate = useNavigate()
  const { dark } = useAuthTheme()
  const { t } = useStudentCopy()
  const muted = dark ? 'text-slate-400' : 'text-slate-500'

  return (
    <PublicShell>
      <div className="px-6 py-14 space-y-4 text-center">
        <AthleteMark className="mx-auto h-36 w-auto" />
        <h1 className="text-3xl font-extrabold">{t.public.howTitle}</h1>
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
  const { dark } = useAuthTheme()
  const { t } = useStudentCopy()
  const muted = dark ? 'text-slate-400' : 'text-slate-500'
  return (
    <PublicShell>
      <div className="min-h-full flex flex-col items-center justify-center px-7 text-center gap-4">
        <AthleteMark className="h-40 w-auto" />
        <h2 className="text-2xl font-bold mt-4">{t.public.forgotTitle}</h2>
        <p className={muted}>{t.public.forgotBody}</p>
        <PrimaryButton onClick={() => navigate('/aluno')}>{t.public.forgotCta}</PrimaryButton>
      </div>
    </PublicShell>
  )
}

export function NoCodeScreen() {
  const navigate = useNavigate()
  const { dark } = useAuthTheme()
  const { t } = useStudentCopy()
  const muted = dark ? 'text-slate-400' : 'text-slate-500'
  return (
    <PublicShell>
      <div className="min-h-full px-7 py-10 flex flex-col gap-4">
        <button type="button" className="text-[var(--aluno-accent)] font-semibold text-left" onClick={() => navigate('/aluno')}>← Voltar ao login</button>
        <div className="mx-auto w-20 h-20 rounded-full bg-[var(--aluno-card)] flex items-center justify-center text-[var(--aluno-accent)]"><KeyRound size={36} /></div>
        <h1 className="text-2xl font-extrabold text-center">{t.public.noCodeTitle}</h1>
        <p className={`text-center ${muted}`}>{t.public.noCodeBody}</p>
        <PrimaryButton onClick={() => navigate('/aluno')}>{t.public.noCodeCta}</PrimaryButton>
      </div>
    </PublicShell>
  )
}
