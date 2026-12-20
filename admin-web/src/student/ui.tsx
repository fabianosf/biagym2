import { useEffect, useState, type CSSProperties } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { Home, Dumbbell, BarChart3, User, ChevronLeft, Moon, Sun, Bell, Play, HeartPulse } from 'lucide-react'
import { BrandLogo } from '../components/BrandLogo'
import { usePreferencesStore, type Theme } from '../store/preferencesStore'
import { studentContent } from './api'
import { useStudentCopy } from './copy'

const STUDENT_THEME_KEY = 'biagym-student-theme'

function readSavedTheme(): Theme | null {
  try {
    const direct = localStorage.getItem(STUDENT_THEME_KEY)
    if (direct === 'light' || direct === 'dark') return direct
    // one-time migrate from shared admin key if present
    const raw = localStorage.getItem('biagym-admin-preferences')
    if (!raw) return null
    const theme = JSON.parse(raw)?.state?.theme
    if (theme === 'light' || theme === 'dark') {
      localStorage.setItem(STUDENT_THEME_KEY, theme)
      return theme
    }
    return null
  } catch {
    return null
  }
}

function writeStudentTheme(theme: Theme) {
  try {
    localStorage.setItem(STUDENT_THEME_KEY, theme)
    window.dispatchEvent(new Event('biagym-student-theme'))
  } catch { /* ignore */ }
}

export function setStudentTheme(theme: Theme) {
  writeStudentTheme(theme)
}

/** Claro por padrão nas telas de entrada. Se já houver escolha salva, usa ela. */
export function useAuthTheme() {
  const [theme, setTheme] = useState<Theme>(() => readSavedTheme() ?? 'light')

  useEffect(() => {
    const sync = () => setTheme(readSavedTheme() ?? "light")
    window.addEventListener("biagym-student-theme", sync)
    window.addEventListener("storage",sync)
    return () => {window.removeEventListener("biagym-student-theme",sync);window.removeEventListener("storage",sync)}
  }, [])

  const toggle = () => {
    const next: Theme = theme === 'dark' ? 'light' : 'dark'
    setTheme(next)
    writeStudentTheme(next)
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
      className="absolute top-[max(1rem,env(safe-area-inset-top))] right-[max(1rem,env(safe-area-inset-right))] z-10 w-10 h-10 rounded-full border border-[var(--aluno-accent)] text-[var(--aluno-accent)] flex items-center justify-center bg-transparent"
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

export function LoginShell({children, admin = false}: {children: React.ReactNode; admin?: boolean}) {
  const theme = useShellTheme()
  return <main className="login-page" data-theme={theme} style={shellStyle(theme)}>
    <section className="login-panel">
      <div className="login-brand">
        <div className="flex items-center gap-2"><BrandLogo theme="dark" className="login-logo" /><span className="hidden md:block text-xl font-bold tracking-tight">Mãe Atleta</span></div>
        <div className="login-copy">
          <p>{admin ? 'Área da treinadora' : 'Área da aluna'}</p>
          <h2>{admin ? <>Sua turma,<br/>seu espaço.</> : <>Seu treino,<br/>no seu ritmo.</>}</h2>
        </div>
      </div>
      <div className="login-content"><ThemeToggle />{children}</div>
    </section>
  </main>
}

export function PublicShell({ children }: { children: React.ReactNode }) {
  const { theme, dark } = useAuthTheme()
  const page = dark ? '#281121' : '#F7EFF1'
  useLockPageScroll(page)
  return (
    <div className="fixed inset-0 flex justify-center overflow-hidden overscroll-none" style={{ ...shellStyle(theme), backgroundColor: page }}>
      <div className="w-full sm:max-w-[520px] h-full overflow-y-auto overscroll-none relative sm:shadow-xl sm:rounded-3xl sm:h-[min(850px,calc(100%_-_3rem))] sm:self-center bg-[var(--aluno-bg)] text-[var(--aluno-text)] pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
        <ThemeToggle />
        {children}
      </div>
    </div>
  )
}

/** Tema gravado nas preferências da aluna (chave própria). */
export function useShellTheme(): Theme {
  const [theme, setTheme] = useState<Theme>(() => readSavedTheme() ?? 'light')
  useEffect(() => {
    const sync = () => setTheme(readSavedTheme() ?? 'light')
    window.addEventListener('storage', sync)
    window.addEventListener('biagym-student-theme', sync)
    return () => {
      window.removeEventListener('storage', sync)
      window.removeEventListener('biagym-student-theme', sync)
    }
  }, [])
  return theme
}

/** Tokens da aluna (marca berry/plum). */
function shellStyle(theme: Theme): CSSProperties {
  const dark = theme === 'dark'
  return {
    ['--aluno-page' as string]: dark ? '#21101C' : '#F9F5F6',
    ['--aluno-bg' as string]: dark ? '#21101C' : '#F9F5F6',
    ['--aluno-card' as string]: dark ? '#32182A' : '#FFFFFF',
    ['--aluno-text' as string]: dark ? '#F7F7FA' : '#12131A',
    ['--aluno-muted' as string]: dark ? '#D1BEC9' : '#74636A',
    ['--aluno-line' as string]: dark ? '#4A2A3A' : '#E8DCE0',
    ['--aluno-track' as string]: dark ? '#4A2A3A' : '#E8DCE0',
    ['--aluno-accent' as string]: dark ? '#E874A2' : '#7E254B',
    ['--aluno-berry' as string]: '#A82F62',
    ['--aluno-raspberry' as string]: '#C52F68',
    ['--aluno-plum' as string]: '#4A234B',
  }
}

export function Phone({ children, pinned = false }: { children: React.ReactNode; pinned?: boolean }) {
  const theme = useShellTheme()
  const page = theme === 'dark' ? '#281121' : '#FFFFFF'
  useLockPageScroll(page)
  return (
    <div className="fixed inset-0 flex justify-center overflow-hidden overscroll-none bg-[var(--aluno-page)]" style={shellStyle(theme)}>
      {/* Full-bleed on real phones; framed column only from md up */}
      <div className="w-full md:max-w-[1200px] h-full min-h-0 flex flex-col overflow-hidden overscroll-none relative md:shadow-none bg-[var(--aluno-bg)] text-[var(--aluno-text)] pt-[env(safe-area-inset-top)]">
        {pinned ? children : (
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-none pb-[env(safe-area-inset-bottom)]">
            {children}
          </div>
        )}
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
        <span className="absolute -top-1.5 -right-2 min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--aluno-berry)] text-[#F7F7FA] text-[10px] font-extrabold flex items-center justify-center">
          {count > 9 ? '9+' : count}
        </span>
      )}
    </Link>
  )
}

export function TabBar() {
  const { t } = useStudentCopy()
  const items = [
    { to: '/aluno', label: t.tabs.home, Icon: Home },
    { to: '/aluno/treinos', label: t.tabs.workouts, Icon: Dumbbell },
    { to: '/aluno/jornada', label: 'Jornada', Icon: HeartPulse },
    { to: '/aluno/progresso', label: t.tabs.progress, Icon: BarChart3 },
    { to: '/aluno/perfil', label: t.tabs.profile, Icon: User },
  ]
  return <nav aria-label="Menu da aluna" className="z-20 shrink-0 grid grid-cols-5 md:flex md:flex-col md:w-56 md:gap-2 md:px-4 md:py-8 border-t md:border-t-0 md:border-r border-[var(--aluno-line)] bg-[var(--aluno-card)] px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
    <div className="hidden md:flex md:justify-center mb-5"><AthleteMark className="h-24 w-32 rounded-xl" /></div>
    {items.map(({ to, label, Icon }) => <NavLink key={to} to={to} end={to === '/aluno'} className={({isActive}) => 'flex flex-col md:flex-row md:px-3 md:py-3 md:rounded-xl items-center gap-1 md:gap-3 text-[11px] md:text-sm font-semibold '+(isActive?'text-[var(--aluno-accent)] md:bg-[var(--aluno-plum)]/10':'text-[var(--aluno-muted)]')}><Icon size={21} aria-hidden />{label}</NavLink>)}
  </nav>
}
export function TabsFrame({ children }: { children: React.ReactNode }) {
  return <Phone pinned><div className="flex flex-col-reverse md:flex-row h-full min-h-0">
    <TabBar />
    <main className="min-w-0 flex-1 min-h-0 overflow-y-auto md:px-8 md:py-4">{children}</main>
  </div></Phone>
}
export function AthleteMark({ className = '' }: { className?: string }) {
  const theme = useShellTheme()
  return <BrandLogo theme={theme} className={`object-contain max-h-36 ${className || 'h-14 w-auto'}`} />
}

export function Back({ to, variant = 'overlay' }: { to?: string; variant?: 'overlay' | 'plain' }) {
  const navigate = useNavigate()
  const overlay = variant === 'overlay'
  return (
    <button
      type="button"
      aria-label="Voltar"
      onClick={() => (to ? navigate(to) : navigate(-1))}
      className={
        overlay
          ? 'w-9 h-9 min-w-9 min-h-9 rounded-full bg-black/40 flex items-center justify-center text-[var(--aluno-accent)]'
          : 'w-9 h-9 min-w-9 min-h-9 rounded-full flex items-center justify-center text-[var(--aluno-accent)] border border-[var(--aluno-line)] bg-[var(--aluno-card)]'
      }
    >
      <ChevronLeft size={22} />
    </button>
  )
}

export function EmptyState({
  icon,
  title,
  actionLabel,
  onAction,
}: {
  icon?: React.ReactNode
  title: string
  actionLabel?: string
  onAction?: () => void
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center gap-3 py-10 px-4">
      <div className="w-14 h-14 rounded-2xl bg-[var(--aluno-plum)]/20 text-[var(--aluno-accent)] flex items-center justify-center">
        {icon ?? <Dumbbell size={24} />}
      </div>
      <p className="text-sm text-[var(--aluno-muted)] max-w-[16rem]">{title}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-1 px-4 h-10 rounded-full text-sm font-bold bg-[#84294E] text-white"
        >
          {actionLabel}
        </button>
      )}
    </div>
  )
}

export function PrimaryButton({
  children,
  onClick,
  type = 'button',
  disabled = false,
}: {
  children: React.ReactNode
  onClick?: () => void
  type?: 'button' | 'submit'
  disabled?: boolean
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className="w-full h-[52px] rounded-2xl bg-[#84294E] text-white font-extrabold text-base disabled:opacity-50 disabled:cursor-not-allowed"
    >
      {children}
    </button>
  )
}

/** @deprecated Use PrimaryButton — nome legado do CTA da aluna. */
export const CyanButton = PrimaryButton

export function Field({
  icon,
  placeholder,
  value,
  onChange,
  type = 'text',
  right,
  label,
  autoComplete,
  name,
  autoCapitalize,
  spellCheck,
}: {
  icon: React.ReactNode
  placeholder: string
  value: string
  onChange: (v: string) => void
  type?: string
  right?: React.ReactNode
  label?: string
  autoComplete?: string
  name?: string
  autoCapitalize?: 'none' | 'off' | 'sentences' | 'words' | 'characters'
  spellCheck?: boolean
}) {
  return (
    <label className="w-full block"><span className="block font-semibold text-sm mb-2">{label || placeholder}</span><span className="w-full flex items-center gap-3 h-[52px] px-4 rounded-2xl border border-[var(--aluno-line)] bg-[var(--aluno-card)]">
      <span className="text-[var(--aluno-muted)]" aria-hidden>{icon}</span>
      <input
        required className="min-w-0 flex-1 bg-transparent outline-none text-[var(--aluno-text)] placeholder:text-[var(--aluno-muted)]"
        placeholder={placeholder}
        value={value}
        type={type}
        name={name}
        autoComplete={autoComplete}
        autoCapitalize={autoCapitalize}
        spellCheck={spellCheck}
        aria-label={label || placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
      {right}</span>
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

export function Cover({ src, className }: { src?: string; video?: string; className?: string }) {
  const [failed, setFailed] = useState(false)
  useEffect(() => setFailed(false), [src])
  if (src && !failed) return <img src={src} alt="" loading="lazy" onError={() => setFailed(true)} className={`object-cover ${className || ''}`} />
  return <div className={`flex items-center justify-center bg-gradient-to-br from-[#EBD5DE] to-[#C59CAF] text-[#702A4A] ${className || ''}`} aria-hidden><Play size={26} /></div>
}
