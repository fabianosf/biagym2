import { useEffect, useId, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { Home, Dumbbell, BarChart3, User, ChevronLeft, Moon, Sun, Bell, Play, ArrowRight } from 'lucide-react'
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

export function PublicShell({ children, welcome = false }: { children: React.ReactNode; welcome?: boolean }) {
  const { pathname } = useLocation()
  const admin = pathname === '/login'
  const saved = useShellTheme()
  const adminTheme = usePreferencesStore(s => s.theme)
  const setTheme = usePreferencesStore(s => s.setTheme)
  const theme = admin ? adminTheme : saved
  const dark = theme === 'dark'
  const toggle = () => (admin ? setTheme : setStudentTheme)(dark ? 'light' : 'dark')
  const { locale } = useStudentCopy()
  return (
    <main className={`ma-public ${welcome ? 'ma-welcome' : ''}`} data-palette={theme}>
      <div className="entry-photo inverse-brand">
        <img src="/images/studio.webp" alt="" />
        <BrandLogo />
        <div className="entry-message" aria-hidden="true">
          {locale === 'en' ? 'Your pace.' : 'Seu ritmo.'}<br />
          <em>{locale === 'en' ? 'Your strength.' : 'Sua força.'}</em>
        </div>
      </div>
      <div className="entry-body">
        <button type="button" onClick={toggle} className="theme-switch"
          aria-label={dark ? 'Usar tema claro' : 'Usar tema escuro'}>
          {dark ? <Sun size={19} /> : <Moon size={19} />}
        </button>
        <div className="entry-content">{children}</div>
      </div>
    </main>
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

export function Phone({ children, pinned = false }: { children: React.ReactNode; pinned?: boolean }) {
  const theme = useShellTheme()
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  const page = pathname.split('/')[2] || 'inicio'
  return (
    <div data-palette={theme} className="ma-portal" data-page={page}>
      <header className="portal-header">
        <Link to="/aluno"><BrandLogo /></Link>
        <TabBar />
      </header>
      <main className={pinned ? 'portal-main' : 'portal-inner'}>{children}</main>
    </div>
  )
}

export function StudentBell({ unread }: { unread?: number } = {}) {
  const { t } = useStudentCopy()
  const notify = usePreferencesStore((s) => s.notifyNewWorkouts)
  const [count, setCount] = useState(0)
  useEffect(() => {
    if (unread !== undefined) { setCount(unread); return }
    if (notify === false) {
      setCount(0)
      return
    }
    studentContent.dashboard().then((d) => setCount(d.unread_notifications || 0)).catch(() => setCount(0))
  }, [notify, unread])
  return (
    <Link to="/aluno/notificacoes" className="student-bell" aria-label={t.notifications.title}>
      <Bell size={20} />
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
  const links = [
    { to: '/aluno', text: t.tabs.home, Icon: Home },
    { to: '/aluno/treinos', text: t.tabs.workouts, Icon: Dumbbell },
    { to: '/aluno/progresso', text: t.tabs.progress, Icon: BarChart3 },
    { to: '/aluno/perfil', text: t.tabs.profile, Icon: User },
  ]
  return <nav className="portal-nav" aria-label="Menu">
    {links.map(({ to, text, Icon }) => <NavLink key={to} to={to} end={to === '/aluno'}>
      <Icon size={21} /> {text}
    </NavLink>)}
  </nav>
}

export function TabsFrame({ children }: { children: React.ReactNode }) {
  return <Phone pinned>{children}</Phone>
}

export function AthleteMark({ className = '' }: { className?: string }) {
  return <BrandLogo className={`object-contain max-h-36 ${className || 'h-14 w-auto'}`} />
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
          ? 'w-9 h-9 min-w-9 min-h-9 rounded-full bg-black/50 flex items-center justify-center text-white'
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
          className="mt-1 px-4 h-10 rounded-full text-sm font-bold bg-[var(--aluno-accent)] text-[#F7F7FA]"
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
      className="ma-action"
    >
      {children}
      <ArrowRight size={19} aria-hidden="true" />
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
  const id = useId()
  return (
    <div className="entry-field">
      <label htmlFor={id}>{label || placeholder}</label>
      <div className="entry-control">
      <span className="text-[var(--aluno-muted)]" aria-hidden>{icon}</span>
      <input
        className="flex-1 bg-transparent outline-none text-[var(--aluno-text)] placeholder:text-[var(--aluno-muted)]"
        id={id}
        required
        placeholder={type === 'email' ? 'nome@exemplo.com' : name === 'access-code' ? 'ABC12345' : '••••••••'}
        value={value}
        type={type}
        name={name}
        autoComplete={autoComplete}
        autoCapitalize={autoCapitalize}
        spellCheck={spellCheck}
        aria-label={label || placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
      {right}
      </div>
    </div>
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
  if (src) return <img loading="lazy" decoding="async" src={src} alt="" className={`object-cover ${className || ''}`} />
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
  return (
    <div
      className={`flex items-center justify-center bg-[var(--aluno-plum)]/25 text-[var(--aluno-accent)] border border-[var(--aluno-line)] ${className || ''}`}
      aria-hidden
    >
      <Play size={22} fill="currentColor" className="opacity-80" />
    </div>
  )
}
