import { Bell, Search } from 'lucide-react'
import { useAuthStore } from '../store/authStore'
import type { AuthUser } from '../types'

interface HeaderProps {
  title: string
  subtitle?: string
}

export function Header({ title, subtitle }: HeaderProps) {
  const user = useAuthStore((s: { user: AuthUser | null }) => s.user)

  return (
    <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-6 sticky top-0 z-10">
      <div>
        <h1 className="text-xl font-bold text-gray-900">{title}</h1>
        {subtitle && <p className="text-xs text-gray-500">{subtitle}</p>}
      </div>

      <div className="flex items-center gap-3">
        <div className="relative hidden md:block">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Buscar..."
            className="pl-9 pr-4 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-200 focus:border-[#E91E8C] bg-gray-50 w-56"
          />
        </div>

        <button className="relative p-2 hover:bg-gray-100 rounded-lg transition-colors text-gray-500">
          <Bell size={18} />
        </button>

        <div className="flex items-center gap-2 pl-2 border-l border-gray-200">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#E91E8C] to-[#7C3AED] flex items-center justify-center">
            <span className="text-white text-xs font-bold">
              {user?.first_name?.[0]?.toUpperCase() ?? 'A'}
            </span>
          </div>
          <div className="hidden sm:block">
            <p className="text-sm font-medium text-gray-900 leading-tight">
              {user?.first_name ?? 'Admin'}
            </p>
            <p className="text-xs text-gray-500">{user?.email ?? ''}</p>
          </div>
        </div>
      </div>
    </header>
  )
}
