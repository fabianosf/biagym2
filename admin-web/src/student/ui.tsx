import { useEffect, useState, type CSSProperties } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { Home, Dumbbell, BarChart3, User, ChevronLeft, Moon, Sun, Bell } from 'lucide-react'
import { usePreferencesStore, type Theme } from '../store/preferencesStore'
import { studentContent } from './api'
import { useStudentCopy } from './copy'

function readSavedTheme(): Theme | null {
  try {
    const raw = localStorage.getItem('biagym-admin-preferences')
    if (!raw) return null
    const theme = JSON.parse(raw)?.state?.theme
    return theme === 'light' || theme === 'dark' ? theme : null
  } catch {
    return null
  }
}

/** Escuro por padrão nas telas de entrada. Se já houver escolha salva, usa ela. */
export function useAuthTheme() {
  const storeTheme = usePreferencesStore((s) => s.theme)
  const setTheme = usePreferencesStore((s) => s.setTheme)
  const [picked, setPicked] = useState<Theme | null>(null)

  useEffect(() => {
    const saved = readSavedTheme()
    if (saved) setPicked(saved)
  }, [storeTheme])

  const theme: Theme = picked ?? readSavedTheme() ?? 'dark'

  const toggle = () => {
    const next: Theme = theme === 'dark' ? 'light' : 'dark'
    setPicked(next)
    setTheme(next)
  }

  return { theme, dark: theme === 'dark', toggle }
}

export function ThemeToggle() {
  const { dark, toggle } = useAuthTheme()
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? 'Usar tema claro' : 'Usar tema escuro'}
      className="absolute top-4 right-4 z-10 w-10 h-10 rounded-full border border-[#22D3EE] text-[#22D3EE] flex items-center justify-center bg-transparent"
    >
      {dark ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  )
}

export function PublicShell({ children }: { children: React.ReactNode }) {
  const { dark } = useAuthTheme()
  return (
    <div className={dark ? 'min-h-screen bg-[#070d18] flex justify-center' : 'min-h-screen bg-slate-100 flex justify-center'}>
      <div className={`w-full max-w-[430px] min-h-screen relative shadow-2xl ${dark ? 'bg-[#0B1220] text-white' : 'bg-white text-slate-900'}`}>
        <ThemeToggle />
        {children}
      </div>
    </div>
  )
}

/** Tema gravado nas preferências. Sem escolha salva, a área logada fica escura. */
export function useShellTheme(): Theme {
  const storeTheme = usePreferencesStore((s) => s.theme)
  const [hydrated, setHydrated] = useState(() => usePreferencesStore.persist.hasHydrated())
  useEffect(() => usePreferencesStore.persist.onFinishHydration(() => setHydrated(true)), [])
  const saved = readSavedTheme()
  if (!hydrated) return saved ?? 'dark'
  if (!saved) return 'dark'
  return storeTheme
}

function shellStyle(theme: Theme): CSSProperties {
  const dark = theme === 'dark'
  return {
    ['--aluno-page' as string]: dark ? '#070d18' : '#e2e8f0',
    ['--aluno-bg' as string]: dark ? '#0B1220' : '#e8eef6',
    ['--aluno-card' as string]: dark ? '#152033' : '#ffffff',
    ['--aluno-text' as string]: dark ? '#ffffff' : '#0f172a',
    ['--aluno-muted' as string]: dark ? '#94a3b8' : '#64748b',
    ['--aluno-line' as string]: dark ? '#243044' : '#e2e8f0',
    ['--aluno-track' as string]: dark ? '#1E293B' : '#cbd5e1',
  }
}

export function Phone({ children }: { children: React.ReactNode }) {
  const theme = useShellTheme()
  return (
    <div className="min-h-screen flex justify-center bg-[var(--aluno-page)]" style={shellStyle(theme)}>
      <div className="w-full max-w-[430px] min-h-screen relative shadow-2xl bg-[var(--aluno-bg)] text-[var(--aluno-text)]">
        {children}
      </div>
    </div>
  )
}

export function StudentBell() {
  const { t } = useStudentCopy()
  const notify = usePreferencesStore((s) => s.notifyNewWorkouts)
  const [count, setCount] = useState(0)
  useEffect(() => {
    if (notify === false) {
      setCount(0)
      return
    }
    studentContent.dashboard().then((d) => setCount(d.unread_notifications || 0)).catch(() => setCount(0))
  }, [notify])
  return (
    <Link to="/aluno/notificacoes" className="relative text-[#22D3EE]" aria-label={t.notifications.title}>
      <Bell />
      {notify !== false && count > 0 && (
        <span className="absolute -top-1.5 -right-2 min-w-[18px] h-[18px] px-1 rounded-full bg-[#22D3EE] text-[#042F3A] text-[10px] font-extrabold flex items-center justify-center">
          {count > 9 ? '9+' : count}
        </span>
      )}
    </Link>
  )
}

export function TabBar() {
  const { t } = useStudentCopy()
  const item = 'flex flex-col items-center gap-1 text-[11px] font-semibold text-[var(--aluno-muted)]'
  const on = 'text-[#22D3EE]'
  return (
    <nav className="z-20 shrink-0 grid grid-cols-4 border-t border-[var(--aluno-line)] bg-[var(--aluno-bg)] px-2 py-2">
      <NavLink to="/aluno" end className={({ isActive }) => `${item} ${isActive ? on : ''}`}>
        <Home size={20} /> {t.tabs.home}
      </NavLink>
      <NavLink to="/aluno/treinos" className={({ isActive }) => `${item} ${isActive ? on : ''}`}>
        <Dumbbell size={20} /> {t.tabs.workouts}
      </NavLink>
      <NavLink to="/aluno/progresso" className={({ isActive }) => `${item} ${isActive ? on : ''}`}>
        <BarChart3 size={20} /> {t.tabs.progress}
      </NavLink>
      <NavLink to="/aluno/perfil" className={({ isActive }) => `${item} ${isActive ? on : ''}`}>
        <User size={20} /> {t.tabs.profile}
      </NavLink>
    </nav>
  )
}

export function TabsFrame({ children }: { children: React.ReactNode }) {
  return (
    <Phone>
      <div className="h-screen flex flex-col">
        <div className="flex-1 min-h-0 overflow-y-auto">{children}</div>
        <TabBar />
      </div>
    </Phone>
  )
}

export function Back({ to }: { to?: string }) {
  const navigate = useNavigate()
  return (
    <button
      type="button"
      onClick={() => (to ? navigate(to) : navigate(-1))}
      className="w-9 h-9 rounded-full bg-black/40 flex items-center justify-center text-[#22D3EE]"
    >
      <ChevronLeft size={22} />
    </button>
  )
}

export function CyanButton({ children, onClick, type = 'button' }: { children: React.ReactNode; onClick?: () => void; type?: 'button' | 'submit' }) {
  return (
    <button type={type} onClick={onClick} className="w-full h-[52px] rounded-2xl bg-[#22D3EE] text-[#042F3A] font-extrabold text-base">
      {children}
    </button>
  )
}

export function Field({
  icon,
  placeholder,
  value,
  onChange,
  type = 'text',
  right,
}: {
  icon: React.ReactNode
  placeholder: string
  value: string
  onChange: (v: string) => void
  type?: string
  right?: React.ReactNode
}) {
  const { dark } = useAuthTheme()
  return (
    <label className={`w-full flex items-center gap-3 h-[54px] px-4 rounded-2xl border ${dark ? 'border-[#243044] bg-[#121A2B]' : 'border-slate-200 bg-slate-50'}`}>
      <span className="text-slate-400">{icon}</span>
      <input
        className={`flex-1 bg-transparent outline-none placeholder:text-slate-400 ${dark ? 'text-white' : 'text-slate-900'}`}
        placeholder={placeholder}
        value={value}
        type={type}
        onChange={(e) => onChange(e.target.value)}
      />
      {right}
    </label>
  )
}

export function Ring({ percent }: { percent: number }) {
  const r = 11
  const c = 2 * Math.PI * r
  const offset = c * (1 - Math.min(100, Math.max(0, percent)) / 100)
  return (
    <svg width="28" height="28" viewBox="0 0 28 28">
      <circle cx="14" cy="14" r={r} stroke="#1E293B" strokeWidth="3" fill="none" />
      <circle cx="14" cy="14" r={r} stroke="#22D3EE" strokeWidth="3" fill="none" strokeDasharray={c} strokeDashoffset={offset} strokeLinecap="round" transform="rotate(-90 14 14)" />
    </svg>
  )
}

export function Cover({ src, video, className }: { src?: string; video?: string; className?: string }) {
  if (src) return <img src={src} alt="" className={`object-cover ${className || ''}`} />
  if (video) {
    return <video src={video} muted playsInline preload="metadata" className={`object-cover bg-black ${className || ''}`} />
  }
  return <div className={`bg-[var(--aluno-card)] ${className || ''}`} />
}
