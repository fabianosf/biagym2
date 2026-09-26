import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Activity, BarChart3, Dumbbell, Eye, EyeOff, KeyRound, Lock, Mail, User } from 'lucide-react'
import { useStudentAuthStore } from '../store/studentAuthStore'
import { CyanButton, Field, PublicShell, useAuthTheme } from './ui'

const SEEN = 'biagym_onboarding_seen'

export function OnboardingScreen() {
  const navigate = useNavigate()
  const { dark } = useAuthTheme()
  const muted = dark ? 'text-slate-400' : 'text-slate-500'
  return (
    <PublicShell>
      <div className="min-h-dvh flex flex-col items-center justify-between px-7 py-16 text-center">
        <div>
          <div className="mx-auto mb-5 w-36 h-36 rounded-full border-2 border-[#22D3EE] flex items-center justify-center text-[#22D3EE]">
            <Activity size={72} />
          </div>
          <h1 className="text-4xl font-extrabold text-[#22D3EE]">BiaGym</h1>
          <h2 className="mt-8 text-2xl font-bold">Bem-vinda ao BiaGym</h2>
          <p className={`mt-3 leading-6 ${muted}`}>
            Treinos exclusivos para mulheres que querem força, performance e resultados reais.
          </p>
        </div>
        <div className="grid grid-cols-3 gap-3 w-full text-sm font-semibold">
          <div className="flex flex-col items-center gap-2 text-[#22D3EE]"><Dumbbell /><span className={dark ? 'text-white' : 'text-slate-900'}>Treinos exclusivos</span></div>
          <div className="flex flex-col items-center gap-2 text-[#22D3EE]"><Activity /><span className={dark ? 'text-white' : 'text-slate-900'}>Foco em mulheres</span></div>
          <div className="flex flex-col items-center gap-2 text-[#22D3EE]"><BarChart3 /><span className={dark ? 'text-white' : 'text-slate-900'}>Resultados reais</span></div>
        </div>
        <CyanButton onClick={() => { localStorage.setItem(SEEN, '1'); navigate('/aluno') }}>Começar</CyanButton>
      </div>
    </PublicShell>
  )
}

export function LoginScreen() {
  const navigate = useNavigate()
  const login = useStudentAuthStore((s) => s.login)
  const isLoading = useStudentAuthStore((s) => s.isLoading)
  const error = useStudentAuthStore((s) => s.error)
  const clearError = useStudentAuthStore((s) => s.clearError)
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [show, setShow] = useState(false)
  const { dark } = useAuthTheme()
  const muted = dark ? 'text-slate-400' : 'text-slate-500'

  useEffect(() => {
    if (!localStorage.getItem(SEEN)) navigate('/aluno/onboarding', { replace: true })
  }, [navigate])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    clearError()
    try {
      await login(email.trim().toLowerCase(), code.trim().toUpperCase())
      navigate('/aluno')
    } catch { /* store */ }
  }

  return (
    <PublicShell>
      <form onSubmit={submit} className="min-h-dvh flex flex-col items-center justify-center px-7 gap-4">
        <div className="w-24 h-24 rounded-full border-2 border-[#22D3EE] flex items-center justify-center text-[#22D3EE] mb-1">
          <User size={42} />
        </div>
        <h1 className="text-4xl font-extrabold text-[#22D3EE] mb-4">BiaGym</h1>
        {error && <p className="text-red-400 text-sm text-center">{error}</p>}
        <Field icon={<Mail size={18} />} placeholder="E-mail" value={email} onChange={setEmail} type="email" />
        <Field
          icon={<Lock size={18} />}
          placeholder="Código de Acesso"
          value={code}
          onChange={(v) => setCode(v.toUpperCase())}
          type={show ? 'text' : 'password'}
          right={<button type="button" onClick={() => setShow((v) => !v)} className="text-slate-400">{show ? <EyeOff size={18} /> : <Eye size={18} />}</button>}
        />
        <div className="w-full pt-2">
          <CyanButton type="submit">{isLoading ? 'Entrando...' : 'Entrar'}</CyanButton>
        </div>
        <p className={`text-sm ${muted}`}>Acesso exclusivo para alunos <span className="text-[#22D3EE] font-bold">BiaGym</span></p>
        <Link to="/aluno/cadastro" className="text-[#22D3EE] text-sm font-semibold">Como entrar</Link>
        <Link to="/aluno/recuperar" className="text-[#22D3EE] text-sm font-semibold">Perdi o código</Link>
        <Link to="/aluno/sem-codigo" className={`text-sm ${muted}`}>Não tenho código</Link>
      </form>
    </PublicShell>
  )
}

export function RegisterScreen() {
  const navigate = useNavigate()
  const { dark } = useAuthTheme()
  const muted = dark ? 'text-slate-400' : 'text-slate-500'

  return (
    <PublicShell>
      <div className="px-6 py-14 space-y-4 text-center">
        <div className="flex items-center justify-center gap-2 text-[#22D3EE] font-extrabold text-2xl"><Dumbbell /> BiaGym</div>
        <h1 className="text-3xl font-extrabold">Como entrar</h1>
        <ol className={`text-sm text-left space-y-3 ${muted}`}>
          <li><span className="text-[#22D3EE] font-extrabold">1.</span> O treinador cria a sua conta.</li>
          <li><span className="text-[#22D3EE] font-extrabold">2.</span> Ele te entrega o e-mail e o código.</li>
          <li><span className="text-[#22D3EE] font-extrabold">3.</span> Você entra com esses dois dados.</li>
        </ol>
        <CyanButton onClick={() => navigate('/aluno')}>Entrar com e-mail e código</CyanButton>
      </div>
    </PublicShell>
  )
}

export function ForgotScreen() {
  const navigate = useNavigate()
  const { dark } = useAuthTheme()
  const muted = dark ? 'text-slate-400' : 'text-slate-500'
  return (
    <PublicShell>
      <div className="min-h-dvh flex flex-col items-center justify-center px-7 text-center gap-4">
        <Dumbbell size={56} className="text-[#22D3EE]" />
        <h1 className="text-3xl font-extrabold">BiaGym</h1>
        <h2 className="text-2xl font-bold mt-4">Sem recuperação de senha</h2>
        <p className={muted}>O aluno não tem senha. O acesso é o código do treinador. Se perdeu o código, peça outro a ele. Esta tela não envia e-mail.</p>
        <CyanButton onClick={() => navigate('/aluno')}>Entrar com e-mail e código</CyanButton>
      </div>
    </PublicShell>
  )
}

export function NoCodeScreen() {
  const navigate = useNavigate()
  const { dark } = useAuthTheme()
  const muted = dark ? 'text-slate-400' : 'text-slate-500'
  return (
    <PublicShell>
      <div className="min-h-dvh px-7 py-10 flex flex-col gap-4">
        <button type="button" className="text-[#22D3EE] font-semibold text-left" onClick={() => navigate('/aluno')}>← Voltar ao login</button>
        <div className="mx-auto w-20 h-20 rounded-full bg-[#083344] flex items-center justify-center text-[#22D3EE]"><KeyRound size={36} /></div>
        <h1 className="text-2xl font-extrabold text-center">Não tenho código</h1>
        <p className={`text-center ${muted}`}>O acesso ao BiaGym é liberado pelo seu treinador. Peça o e-mail cadastrado e o código de acesso.</p>
        <CyanButton onClick={() => navigate('/aluno')}>Ir para o login</CyanButton>
      </div>
    </PublicShell>
  )
}
