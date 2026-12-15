import { useEffect, useRef, useState } from 'react'
import { usePreferencesStore } from '../store/preferencesStore'
import { Bell, Menu, Moon, Sun, X } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import clsx from 'clsx'
import { useAdminAuthStore } from '../store/adminAuthStore'
import { adminApi } from '../services/api'
import type { AuthUser } from '../types'

interface HeaderProps {
  title: string
  subtitle?: string
  onMenuClick?: () => void
  menuOpen?: boolean
  onCloseMenu?: () => void
}

interface AdminNotice {
  id: string
  title: string
  message: string
  reference_id?: string | null
  is_read: boolean
  created_at: string
}

function noticeList(data: unknown): AdminNotice[] {
  if (Array.isArray(data)) return data as AdminNotice[]
  if (data && typeof data === 'object' && Array.isArray((data as { results?: AdminNotice[] }).results)) {
    return (data as { results: AdminNotice[] }).results
  }
  return []
}

export function Header({ title, subtitle, onMenuClick, menuOpen, onCloseMenu }: HeaderProps) {
  const user = useAdminAuthStore((s: { user: AuthUser | null }) => s.user)
  const theme = usePreferencesStore(s => s.theme)
  const setTheme = usePreferencesStore(s => s.setTheme)
  const navigate = useNavigate()
  const panelRef = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const [notices, setNotices] = useState<AdminNotice[]>([])
  const [unread, setUnread] = useState(0)

  const loadNotices = () => {
    adminApi.get('/notifications/').then(({ data }) => setNotices(noticeList(data))).catch(() => setNotices([]))
    adminApi.get('/notifications/unread_count/').then(({ data }) => setUnread(data.unread_count ?? 0)).catch(() => setUnread(0))
  }

  useEffect(() => {
    loadNotices()
  }, [])

  useEffect(() => {
    if (!open) return
    const onPointer = (event: MouseEvent) => {
      if (!panelRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onPointer)
    return () => document.removeEventListener('mousedown', onPointer)
  }, [open])

  const openNotice = async (notice: AdminNotice) => {
    if (!notice.is_read) {
      await adminApi.post(`/notifications/${notice.id}/mark_read/`).catch(() => undefined)
    }
    setOpen(false)
    loadNotices()
    if (notice.reference_id) navigate(`/alunos/${notice.reference_id}`)
  }

  return (
    <header
      className={clsx(
        'studio-header border-b border-gray-200 dark:border-gray-800 flex items-center justify-between px-4 sm:px-6 sticky top-0 gap-3',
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
        <button className="studio-tool" aria-label={theme === 'light' ? 'Usar tema escuro' : 'Usar tema claro'}
          onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}>
          {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
        </button>
        <div className="relative" ref={panelRef}>
          <button
            type="button"
            className="studio-tool relative"
            aria-label="Avisos"
            aria-expanded={open}
            onClick={() => {
              const next = !open
              setOpen(next)
              if (next) loadNotices()
            }}
          >
            <Bell size={18} />
            {unread > 0 && (
              <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-primary-600 text-white text-[10px] font-bold leading-4 text-center">
                {unread > 9 ? '9+' : unread}
              </span>
            )}
          </button>
          {open && (
            <div className="absolute -right-14 sm:right-0 top-full mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 shadow-lg z-20">
              <p className="px-3 py-2 text-xs font-semibold text-gray-500 dark:text-gray-400 border-b border-gray-100 dark:border-gray-800">
                Avisos
              </p>
              {notices.length === 0 ? (
                <p className="px-3 py-4 text-sm text-gray-400">Nenhum aviso</p>
              ) : (
                <ul className="max-h-80 overflow-y-auto">
                  {notices.map((notice) => (
                    <li key={notice.id}>
                      <button
                        type="button"
                        className="w-full text-left px-3 py-2 hover:bg-gray-50 dark:hover:bg-gray-800"
                        onClick={() => openNotice(notice)}
                      >
                        <p className={clsx('text-sm text-gray-900 dark:text-gray-100', !notice.is_read && 'font-semibold')}>
                          {notice.title}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400 line-clamp-2">{notice.message}</p>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
        <Link
          to="/configuracoes"
          aria-label="Minha conta"
          className="flex items-center gap-2 pl-2 border-l border-gray-200 dark:border-gray-700 hover:opacity-80 transition-opacity"
        >
          <div className="w-8 h-8 rounded-full bg-primary-600 flex items-center justify-center">
            {user?.avatar_url ? <img src={user.avatar_url} className="w-full h-full object-cover rounded-full" alt="" /> :
              <span className="text-white text-xs font-bold">{user?.first_name?.[0]?.toUpperCase() ?? 'A'}{user?.last_name?.[0]?.toUpperCase()}</span>}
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

