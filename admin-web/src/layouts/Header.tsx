import { Bell, Search, Menu, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import clsx from 'clsx'
import { useAdminAuthStore } from '../store/adminAuthStore'
import { useTranslation } from '../i18n/useTranslation'
import type { AuthUser } from '../types'

interface HeaderProps {
  title: string
  subtitle?: string
  onMenuClick?: () => void
  menuOpen?: boolean
  onCloseMenu?: () => void
}

export function Header({ title, subtitle, onMenuClick, menuOpen, onCloseMenu }: HeaderProps) {
  const user = useAdminAuthStore((s: { user: AuthUser | null }) => s.user)
  const { t } = useTranslation()

  return (
    <header
      className={clsx(
        'h-14 sm:h-16 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between px-4 sm:px-6 sticky top-0 gap-3',
        menuOpen ? 'z-40 lg:z-10' : 'z-10'
      )}
    >
      <div className="flex items-center gap-3 min-w-0 flex-1">
        <button
          type="button"
          className="lg:hidden p-2 -ml-1 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-600 dark:text-gray-300 flex-shrink-0"
          onClick={menuOpen ? onCloseMenu : onMenuClick}
          aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'}
        >
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
        <div className="min-w-0">
          <h1 className="text-lg sm:text-xl font-bold text-gray-900 dark:text-gray-100 truncate">{title}</h1>
          {subtitle && (
            <p className="text-xs text-gray-500 dark:text-gray-400 truncate hidden sm:block">{subtitle}</p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
        <div className="relative hidden md:block">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder={t('nav.search')}
            className="pl-9 pr-4 py-2 text-sm border border-gray-200 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-600 bg-gray-50 dark:bg-gray-800 dark:text-gray-100 w-56"
          />
        </div>

        <button className="relative p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors text-gray-500 dark:text-gray-400">
          <Bell size={18} />
        </button>

        <Link
          to="/settings"
          className="flex items-center gap-2 pl-2 border-l border-gray-200 dark:border-gray-700 hover:opacity-80 transition-opacity"
        >
          <div className="w-8 h-8 rounded-full bg-primary-600 flex items-center justify-center">
            <span className="text-white text-xs font-bold">
              {user?.first_name?.[0]?.toUpperCase() ?? 'A'}
            </span>
          </div>
          <div className="hidden sm:block max-w-[120px]">
            <p className="text-sm font-medium text-gray-900 dark:text-gray-100 leading-tight truncate">
              {user?.first_name ?? 'Admin'}
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{user?.email ?? ''}</p>
          </div>
        </Link>
      </div>
    </header>
  )
}
