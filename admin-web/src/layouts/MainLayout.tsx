import { type ReactNode, useEffect, useState } from 'react'
import { NavLink } from 'react-router-dom'
import { Dumbbell, CreditCard, LayoutDashboard, Settings, Users } from 'lucide-react'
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
    <div className="flex h-screen overflow-hidden bg-[var(--app-page)]" style={{ height: '100dvh' }}>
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
        <main className="admin-workspace flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">{children}</main>
        <AdminShortcuts />
      </div>
    </div>
  )
}

const shortcuts = [
  { to: '/', labelKey: 'nav.dashboard', shortKey: 'nav.dashboardShort', icon: LayoutDashboard, exact: true },
  { to: '/alunos', labelKey: 'nav.students', shortKey: 'nav.students', icon: Users },
  { to: '/treinos', labelKey: 'nav.workouts', shortKey: 'nav.workouts', icon: Dumbbell },
  { to: '/comercial', labelKey: 'nav.codes', shortKey: 'nav.codes', icon: CreditCard },
  { to: '/configuracoes', labelKey: 'nav.settings', shortKey: 'nav.settingsShort', icon: Settings },
]

function AdminShortcuts() {
  const { t } = useTranslation()
  return (
    <nav
      className="lg:hidden shrink-0 grid grid-cols-5 border-t border-gray-200 dark:border-gray-800 bg-[var(--app-page)] px-1 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
      aria-label="Atalhos"
    >
      {shortcuts.map(({ to, labelKey, shortKey, icon: Icon, exact }) => {
        const full = to === "/comercial" ? "Comercial" : t(labelKey)
        const short = to === "/comercial" ? "Comercial" : t(shortKey)
        return (
          <NavLink
            key={to}
            to={to}
            end={exact}
            title={full}
            aria-label={full}
            className={({ isActive }) =>
              clsx(
                'flex min-w-0 flex-col items-center gap-0.5 py-1.5 text-[10px] font-semibold text-center leading-tight',
                isActive ? 'text-primary-600' : 'text-gray-500 dark:text-gray-400'
              )
            }
          >
            <Icon size={22} aria-hidden />
            <span className="w-full min-w-0 truncate px-0.5">{short}</span>
          </NavLink>
        )
      })}
    </nav>
  )
}
