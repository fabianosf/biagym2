import { type ReactNode, useEffect, useState } from 'react'
import { NavLink } from 'react-router-dom'
import { BarChart3, Dumbbell, Key, LayoutDashboard, Settings, Users } from 'lucide-react'
import clsx from 'clsx'
import { Sidebar } from './Sidebar'
import { Header } from './Header'
import { useTranslation } from '../i18n/useTranslation'

interface MainLayoutProps {
  title: string
  subtitle?: string
  children: ReactNode
}

export function MainLayout({ title, subtitle, children }: MainLayoutProps) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false)

  const closeMobileNav = () => setMobileNavOpen(false)

  useEffect(() => {
    if (!mobileNavOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeMobileNav()
    }
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = ''
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [mobileNavOpen])

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50 dark:bg-gray-950" style={{ height: '100dvh' }}>
      {/* Desktop sidebar */}
      <div className="hidden lg:block flex-shrink-0">
        <Sidebar />
      </div>

      {/* Mobile drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="h-full w-[min(280px,82vw)] shadow-xl flex-shrink-0">
            <Sidebar onNavigate={closeMobileNav} onClose={closeMobileNav} />
          </div>
          <button
            type="button"
            className="flex-1 min-w-[48px] bg-black/50"
            aria-label="Fechar menu"
            onClick={closeMobileNav}
          />
        </div>
      )}

      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        <Header
          title={title}
          subtitle={subtitle}
          onMenuClick={() => setMobileNavOpen(true)}
          menuOpen={mobileNavOpen}
          onCloseMenu={() => setMobileNavOpen(false)}
        />
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 pb-24 lg:pb-6">{children}</main>
        <AdminShortcuts />
      </div>
    </div>
  )
}

const shortcuts = [
  { to: '/', labelKey: 'nav.dashboard', icon: LayoutDashboard, exact: true },
  { to: '/alunos', labelKey: 'nav.students', icon: Users },
  { to: '/treinos', labelKey: 'nav.workouts', icon: Dumbbell },
  { to: '/codigos', labelKey: 'nav.codes', icon: Key },
  { to: '/analises', labelKey: 'nav.analytics', icon: BarChart3 },
  { to: '/configuracoes', labelKey: 'nav.settings', icon: Settings },
]

function AdminShortcuts() {
  const { t } = useTranslation()
  return (
    <nav className="lg:hidden shrink-0 grid grid-cols-6 border-t border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 px-1 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
      {shortcuts.map(({ to, labelKey, icon: Icon, exact }) => (
        <NavLink
          key={to}
          to={to}
          end={exact}
          className={({ isActive }) =>
            clsx(
              'flex min-w-0 flex-col items-center gap-1 py-1 text-[11px] font-semibold text-center leading-tight break-words',
              isActive ? 'text-primary-600' : 'text-gray-500 dark:text-gray-400'
            )
          }
        >
          <Icon size={20} />
          <span className="w-full min-w-0 break-words">{t(labelKey)}</span>
        </NavLink>
      ))}
    </nav>
  )
}
