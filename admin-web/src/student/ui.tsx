import { useEffect, useState, type CSSProperties } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { Home, Dumbbell, BarChart3, User, ChevronLeft, Moon, Sun, Bell, Play } from 'lucide-react'
import { AuthPhoto } from '../components/AuthPhoto'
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
    const saved = readSavedTheme()
    if (saved) setTheme(saved)
  }, [])

  const toggle = () => {
    const next: Theme = theme === 'dark' ? 'light' : 'dark'
    setTheme(next)
    writeStudentTheme(next)
  }

  return { theme, dark: theme === 'dark', toggle }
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
  const { theme, dark, toggle } = useAuthTheme()
  useLockPageScroll(dark ? '#281121' : '#FFFFFF')
  return (
    <main className="ma-login ma-login-student" data-theme={theme} style={shellStyle(theme)}>
      <AuthPhoto />
      <div className="ma-login-body">
        <button type="button" onClick={toggle} className="ma-login-theme"
          aria-label={dark ? 'Usar tema claro' : 'Usar tema escuro'}>
          {dark ? <Sun size={19} /> : <Moon size={19} />}
        </button>
        <div className="ma-login-content">{children}</div>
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

/** Tokens da aluna (marca berry/plum). */
function shellStyle(theme: Theme): CSSProperties {
  const dark = theme === 'dark'
  return {
    colorScheme: dark ? 'dark' : 'light',
    ['--aluno-page' as string]: dark ? '#1A0C16' : '#F4EAEE',
    ['--aluno-bg' as string]: dark ? '#281121' : '#FFFFFF',
    ['--aluno-card' as string]: dark ? '#32182A' : '#FFFFFF',
    ['--aluno-text' as string]: dark ? '#F7F7FA' : '#12131A',
    ['--aluno-muted' as string]: dark ? '#B7B9C4' : '#5C6070',
    ['--aluno-line' as string]: dark ? '#4A2A3A' : '#D9DAE1',
    ['--aluno-track' as string]: dark ? '#4A2A3A' : '#D9DAE1',
    ['--aluno-accent' as string]: dark ? '#C52F68' : '#681C35',
    ['--aluno-berry' as string]: '#A82F62',
    ['--aluno-raspberry' as string]: '#C52F68',
    ['--aluno-plum' as string]: '#4A234B',
  }
}

export function Phone({ children, pinned = false }: { children: React.ReactNode; pinned?: boolean }) {
  const theme = useShellTheme()
  const page = theme === 'dark' ? '#1A0C16' : '#F4EAEE'
  useLockPageScroll(page)
  return (
    <div className="fixed inset-0 flex justify-center overflow-hidden overscroll-none bg-[var(--aluno-page)]" style={shellStyle(theme)}>
      <div className={`w-full h-full min-h-0 flex flex-col overflow-hidden relative text-[var(--aluno-text)] pt-[env(safe-area-inset-top)] ${pinned ? 'md:flex-col-reverse bg-[var(--aluno-surface)]' : 'md:max-w-[430px] md:shadow-xl bg-[var(--aluno-bg)]'}`}
        style={pinned ? {
          '--aluno-surface': theme === 'dark' ? '#23101D' : '#FAF7F8',
          '--aluno-accent': theme === 'dark' ? '#FF99BE' : '#781F43',
          '--aluno-line': theme === 'dark' ? '#573348' : '#E9DFE4',
        } as CSSProperties : undefined}>
        {pinned ? children : (
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-none no-scrollbar pb-[env(safe-area-inset-bottom)]">
            {children}
          </div>
        )}
      </div>
    </div>
  )
}

export function StudentBell({ unread }: { unread?: number } = {}) {
  const { t } = useStudentCopy()
  const notify = usePreferencesStore((s) => s.notifyNewWorkouts)
  const [count, setCount] = useState(0)
  useEffect(() => {
    if (notify === false || unread !== undefined) {
      setCount(0)
      return
    }
    studentContent.dashboard().then((d) => setCount(d.unread_notifications || 0)).catch(() => setCount(0))
  }, [notify, unread])
  const total = unread ?? count
  return (
    <Link to="/aluno/notificacoes" className="relative grid place-items-center shrink-0 w-11 h-11 rounded-full bg-[var(--aluno-card)] border border-[var(--aluno-line)] text-[var(--aluno-accent)] hover:border-current" aria-label={t.notifications.title}>
      <Bell size={20} />
      {notify !== false && total > 0 && (
        <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--aluno-berry)] text-[#F7F7FA] text-[10px] font-extrabold flex items-center justify-center">
          {total > 9 ? '9+' : total}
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
    { to: '/aluno/progresso', label: t.tabs.progress, Icon: BarChart3 },
    { to: '/aluno/perfil', label: t.tabs.profile, Icon: User },
  ]
  return (
    <nav className="shrink-0 border-t md:border-t-0 md:border-b border-[var(--aluno-line)] bg-[var(--aluno-card)]">
      <div className="mx-auto max-w-5xl grid grid-cols-4 md:flex items-center gap-1 px-2 md:px-8 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] md:py-2">
        <div className="hidden md:flex items-center mr-auto font-extrabold text-[var(--aluno-accent)]">
          <AthleteMark className="h-12 w-12" /> Mãe Atleta
        </div>
        {items.map(({ to, label, Icon }) => (
          <NavLink key={to} to={to} end className={({ isActive }) =>
            `flex flex-col md:flex-row justify-center items-center gap-1 md:gap-2 py-2 md:px-4 md:py-3 rounded-xl text-[11px] min-[375px]:text-xs md:text-sm font-bold transition-colors ${
              isActive ? 'text-[var(--aluno-accent)] bg-[var(--aluno-page)]' : 'text-[var(--aluno-muted)] hover:text-[var(--aluno-accent)]'
            }`}>
            <Icon size={20} aria-hidden />{label}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}

export function TabsFrame({ children }: { children: React.ReactNode }) {
  return (
    <Phone pinned>
      <main className="flex-1 min-h-0 overflow-y-auto">
        <div className="max-w-5xl mx-auto md:px-4 md:pt-2 break-words [&_a]:transition-colors [&_a:hover]:border-[var(--aluno-accent)] [&_:focus-visible]:outline-[var(--aluno-accent)]">{children}</div>
      </main>
      <TabBar />
    </Phone>
  )
}

export function AthleteMark({ className = '' }: { className?: string }) {
  const dark = useShellTheme() === 'dark'
  return (
    <img
      src={dark ? '/logo-escuro.jpg' : '/logo-branco.jpg'}
      alt="Mãe Atleta"
      className={`ma-athlete-mark object-contain max-h-36 ${dark ? 'mix-blend-lighten' : 'mix-blend-multiply'} ${className || 'h-14 w-auto'}`}
    />
  )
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
          className="mt-1 px-4 h-11 rounded-full text-sm font-bold bg-[var(--aluno-berry)] text-white hover:bg-[var(--aluno-plum)]"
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
      className="w-full h-[52px] rounded-2xl bg-[var(--aluno-accent)] text-[#F7F7FA] font-extrabold text-base disabled:opacity-50 disabled:cursor-not-allowed"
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
    <label className="w-full flex items-center gap-3 h-[54px] px-4 rounded-2xl border border-[var(--aluno-line)] bg-[var(--aluno-card)]">
      <span className="text-[var(--aluno-muted)]" aria-hidden>{icon}</span>
      <input
        className="flex-1 bg-transparent outline-none text-[var(--aluno-text)] placeholder:text-[var(--aluno-muted)]"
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
  const [failedImage, setFailedImage] = useState<string>()
  const [failedVideo, setFailedVideo] = useState<string>()
  if (src && src !== failedImage) return <img src={src} alt="" onError={() => setFailedImage(src)} className={`object-cover ${className || ''}`} />
  if (video && video !== failedVideo) {
    const frame = video.includes('#') ? video : `${video}#t=0.5`
    return (
      <video
        src={frame}
        onError={() => setFailedVideo(video)}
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
