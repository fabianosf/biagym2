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
      className={`absolute top-4 right-4 z-10 w-10 h-10 rounded-full border flex items-center justify-center bg-transparent ${dark ? 'border-[#FF2800] text-[#FF2800]' : 'border-[#C40000] text-[#C40000]'}`}
    >
      {dark ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  )
}

function useLockPageScroll(page: string) {
  useEffect(() => {
    const html = document.documentElement
    const body = document.body
    const prevHtmlBg = html.style.backgroundColor
    const prevBodyBg = body.style.backgroundColor
    const prevHtmlOverflow = html.style.overflow
    const prevBodyOverflow = body.style.overflow
    const prevOverscroll = body.style.overscrollBehavior
    html.style.backgroundColor = page
    body.style.backgroundColor = page
    html.style.overflow = 'hidden'
    body.style.overflow = 'hidden'
    body.style.overscrollBehavior = 'none'
    return () => {
      html.style.backgroundColor = prevHtmlBg
      body.style.backgroundColor = prevBodyBg
      html.style.overflow = prevHtmlOverflow
      body.style.overflow = prevBodyOverflow
      body.style.overscrollBehavior = prevOverscroll
    }
  }, [page])
}

export function PublicShell({ children }: { children: React.ReactNode }) {
  const { theme, dark } = useAuthTheme()
  const page = dark ? '#0A0A0A' : '#E7E0D6'
  useLockPageScroll(page)
  return (
    <div className="fixed inset-0 flex justify-center overflow-hidden overscroll-none" style={{ ...shellStyle(theme), backgroundColor: page }}>
      <div className={`w-full max-w-[430px] h-full overflow-y-auto overscroll-none relative shadow-2xl ${dark ? 'bg-[#111111] text-white' : 'bg-[#F6F3EE] text-[#1C1917]'}`}>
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
    ['--aluno-page' as string]: dark ? '#0A0A0A' : '#E7E0D6',
    ['--aluno-bg' as string]: dark ? '#111111' : '#F6F3EE',
    ['--aluno-card' as string]: dark ? '#1A1A1A' : '#FFFFFF',
    ['--aluno-text' as string]: dark ? '#ffffff' : '#1C1917',
    ['--aluno-muted' as string]: dark ? '#A3A3A3' : '#57534E',
    ['--aluno-line' as string]: dark ? '#2A2A2A' : '#E7E0D6',
    ['--aluno-track' as string]: dark ? '#2A2A2A' : '#E7E0D6',
    ['--aluno-accent' as string]: dark ? '#FF2800' : '#C40000',
  }
}

export function Phone({ children }: { children: React.ReactNode }) {
  const theme = useShellTheme()
  const page = theme === 'dark' ? '#0A0A0A' : '#E7E0D6'
  useLockPageScroll(page)
  return (
    <div className="fixed inset-0 flex justify-center overflow-hidden overscroll-none bg-[var(--aluno-page)]" style={shellStyle(theme)}>
      <div className="w-full max-w-[430px] h-full overflow-y-auto overscroll-none relative shadow-2xl bg-[var(--aluno-bg)] text-[var(--aluno-text)]">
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
    <Link to="/aluno/notificacoes" className="relative text-[var(--aluno-accent)]" aria-label={t.notifications.title}>
      <Bell />
      {notify !== false && count > 0 && (
        <span className="absolute -top-1.5 -right-2 min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--aluno-accent)] text-white text-[10px] font-extrabold flex items-center justify-center">
          {count > 9 ? '9+' : count}
        </span>
      )}
    </Link>
  )
}

export function TabBar() {
  const { t } = useStudentCopy()
  const item = 'flex flex-col items-center gap-1 text-[11px] font-semibold text-[var(--aluno-muted)]'
  const on = 'text-[var(--aluno-accent)]'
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
      <div className="h-full min-h-0 flex flex-col">
        <div className="flex-1 min-h-0 overflow-y-auto">{children}</div>
        <TabBar />
      </div>
    </Phone>
  )
}

export function AthleteMark({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 214" className={className} fill="currentColor" aria-hidden="true">
      <path d="M74 34C54 22 36 32 40 52C42 66 34 74 48 66C40 78 54 74 64 60C70 48 72 38 80 36Z" />
      <circle cx="92" cy="42" r="17" />
      <path d="M78 56C70 68 74 84 82 98C74 108 78 122 90 128H112C122 118 124 104 116 90C126 80 130 66 120 56C110 48 90 48 78 56Z" />
      <path d="M112 74C126 66 140 62 148 70C152 84 140 94 126 96C116 97 108 90 108 82C108 76 110 74 112 74Z" />
      <path d="M80 80C64 90 50 104 42 118C36 112 48 96 64 86C72 80 78 76 80 80Z" />
      <path d="M104 124C114 146 120 172 122 194C132 202 146 198 148 186C140 182 136 170 134 158C130 136 122 148 114 128C110 118 100 116 104 124Z" />
      <path d="M86 126C74 148 66 174 64 196C54 204 40 198 40 186C48 182 54 170 58 156C62 136 70 148 78 128C82 118 90 116 86 126Z" />
    </svg>
  )
}

export function Back({ to }: { to?: string }) {
  const navigate = useNavigate()
  return (
    <button
      type="button"
      onClick={() => (to ? navigate(to) : navigate(-1))}
      className="w-9 h-9 rounded-full bg-black/40 flex items-center justify-center text-[var(--aluno-accent)]"
    >
      <ChevronLeft size={22} />
    </button>
  )
}

export function CyanButton({ children, onClick, type = 'button' }: { children: React.ReactNode; onClick?: () => void; type?: 'button' | 'submit' }) {
  return (
    <button type={type} onClick={onClick} className="w-full h-[52px] rounded-2xl bg-[var(--aluno-accent)] text-white font-extrabold text-base">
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
    <label className={`w-full flex items-center gap-3 h-[54px] px-4 rounded-2xl border ${dark ? 'border-[#2A2A2A] bg-[#1A1A1A]' : 'border-[#E7E0D6] bg-white'}`}>
      <span className={dark ? 'text-slate-400' : 'text-[#57534E]'}>{icon}</span>
      <input
        className={`flex-1 bg-transparent outline-none ${dark ? 'text-white placeholder:text-slate-400' : 'text-[#1C1917] placeholder:text-[#57534E]'}`}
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
      <circle cx="14" cy="14" r={r} stroke="var(--aluno-track)" strokeWidth="3" fill="none" />
      <circle cx="14" cy="14" r={r} stroke="var(--aluno-accent)" strokeWidth="3" fill="none" strokeDasharray={c} strokeDashoffset={offset} strokeLinecap="round" transform="rotate(-90 14 14)" />
    </svg>
  )
}

export function Cover({ src, video, className }: { src?: string; video?: string; className?: string }) {
  if (src) return <img src={src} alt="" className={`object-cover ${className || ''}`} />
  if (video) {
    const frame = video.includes('#') ? video : `${video}#t=0.5`
    return (
      <video
        src={frame}
        muted
        playsInline
        preload="metadata"
        onLoadedMetadata={(event) => {
          event.currentTarget.currentTime = 0.5
        }}
        className={`object-cover bg-black ${className || ''}`}
      />
    )
  }
  return <div className={`bg-[var(--aluno-card)] ${className || ''}`} />
}
