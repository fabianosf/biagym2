import { useSignOut } from '../hooks/useSignOut'
import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard,
  Users,
  Dumbbell,
  ListChecks,
  Key,
  BarChart3,
  LogOut,
  ChevronLeft,
  ChevronRight,
  UserPlus,
  Settings,
  X,
} from 'lucide-react'
import { useState } from 'react'
import clsx from 'clsx'
import { useAdminAuthStore } from '../store/adminAuthStore'
import { useTranslation } from '../i18n/useTranslation'
import { BrandLogo } from '../components/BrandLogo'

interface SidebarProps {
  onNavigate?: () => void
  onClose?: () => void
}

export function Sidebar({ onNavigate, onClose }: SidebarProps) {
  const [collapsed, setCollapsed] = useState(false)
  const logout = useAdminAuthStore((s: { logout: () => Promise<void> }) => s.logout)
  const { busy, signOut } = useSignOut(logout, '/login', onNavigate)
  const { t } = useTranslation()

  const navItems = [
    { to: '/', label: t('nav.dashboard'), icon: LayoutDashboard, exact: true },
    { to: '/comercial', label: 'Comercial', icon: ListChecks },
    { to: '/alunos', label: t('nav.students'), icon: Users },
    { to: '/atribuicoes', label: t('nav.assignments'), icon: UserPlus },
    { to: '/programas', label: t('nav.programs'), icon: ListChecks },
    { to: '/treinos', label: t('nav.workouts'), icon: Dumbbell },
    { to: '/codigos', label: t('nav.codes'), icon: Key },
    { to: '/analises', label: t('nav.analytics'), icon: BarChart3 },
    { to: '/configuracoes', label: t('nav.settings'), icon: Settings },
  ]

  const isMobileDrawer = Boolean(onNavigate)
  const closeDrawer = onClose ?? onNavigate

  return (
    <aside
      className={clsx(
        'bg-[var(--app-page)] border-r border-gray-200 dark:border-gray-800 flex flex-col transition-all duration-300',
        isMobileDrawer ? 'h-full w-full' : 'h-screen',
        !isMobileDrawer && (collapsed ? 'w-16' : 'w-64')
      )}
    >
      <div className="flex items-center gap-3 px-4 py-4 border-b border-gray-100 dark:border-gray-800 flex-shrink-0">
        {collapsed && !isMobileDrawer ? (
          <div className="h-10 w-10 overflow-hidden rounded-lg bg-[var(--app-page)] flex-shrink-0">
            <BrandLogo className="h-10 w-10 object-contain" />
          </div>
        ) : (
          <div className="min-w-0 flex-1">
            <BrandLogo className="h-16 w-auto max-h-16 object-contain" />
            <p className="text-xs text-gray-500 dark:text-gray-400">{t('nav.adminPanel')}</p>
          </div>
        )}
        {isMobileDrawer && closeDrawer && (
          <button
            type="button"
            onClick={closeDrawer}
            className="p-2 -mr-1 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500 dark:text-gray-400 flex-shrink-0"
            aria-label="Fechar menu"
          >
            <X size={22} />
          </button>
        )}
      </div>

      <nav className="flex-1 py-4 overflow-y-auto">
        <ul className="space-y-1 px-2">
          {navItems.map(({ to, label, icon: Icon, exact }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={exact}
                onClick={onNavigate}
                className={({ isActive }) =>
                  clsx(
                    'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-primary-50 dark:bg-primary-950/40 text-primary-600'
                      : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-gray-100'
                  )
                }
                title={collapsed && !isMobileDrawer ? label : undefined}
              >
                <Icon size={18} className="flex-shrink-0" />
                {(!collapsed || isMobileDrawer) && <span>{label}</span>}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <div className="border-t border-gray-100 dark:border-gray-800 p-2 flex-shrink-0 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
        <button
          onClick={signOut} disabled={busy} aria-label={t("nav.logout")}
          className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-gray-600 dark:text-gray-400 hover:bg-red-50 dark:hover:bg-red-950/30 hover:text-red-500 transition-colors w-full"
        >
          <LogOut size={18} className="flex-shrink-0" />
          {(!collapsed || isMobileDrawer) && <span>{t('nav.logout')}</span>}
        </button>
        {!isMobileDrawer && (
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors w-full mt-1"
          >
            {collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
            {!collapsed && <span>{t('nav.collapse')}</span>}
          </button>
        )}
      </div>
    </aside>
  )
}
