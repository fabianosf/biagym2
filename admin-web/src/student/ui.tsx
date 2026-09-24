import { useEffect, useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { Home, Dumbbell, BarChart3, User, ChevronLeft, Moon, Sun } from 'lucide-react'
import { usePreferencesStore, type Theme } from '../store/preferencesStore'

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

export function Phone({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#070d18] flex justify-center">
      <div className="w-full max-w-[430px] min-h-screen bg-[#0B1220] text-white relative shadow-2xl">
        {children}
      </div>
    </div>
  )
}

export function TabBar() {
  const item = 'flex flex-col items-center gap-1 text-[11px] font-semibold text-slate-400'
  const on = 'text-[#22D3EE]'
  return (
    <nav className="sticky bottom-0 z-20 grid grid-cols-4 border-t border-[#243044] bg-[#0B1220] px-2 py-2">
      <NavLink to="/aluno" end className={({ isActive }) => `${item} ${isActive ? on : ''}`}>
        <Home size={20} /> Início
      </NavLink>
      <NavLink to="/aluno/treinos" className={({ isActive }) => `${item} ${isActive ? on : ''}`}>
        <Dumbbell size={20} /> Treinos
      </NavLink>
      <NavLink to="/aluno/progresso" className={({ isActive }) => `${item} ${isActive ? on : ''}`}>
        <BarChart3 size={20} /> Progresso
      </NavLink>
      <NavLink to="/aluno/perfil" className={({ isActive }) => `${item} ${isActive ? on : ''}`}>
        <User size={20} /> Perfil
      </NavLink>
    </nav>
  )
}

export function TabsFrame({ children }: { children: React.ReactNode }) {
  return (
    <Phone>
      <div className="min-h-screen flex flex-col">
        <div className="flex-1">{children}</div>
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
  return <div className={`bg-[#152033] ${className || ''}`} />
}
