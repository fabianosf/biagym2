import { NavLink, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard, Users, Dumbbell, Layers3, KeyRound, BarChart3, LogOut,
  PanelLeftClose, PanelLeftOpen, UserPlus, Settings, X,
} from 'lucide-react'
import { useState } from 'react'
import { useAdminAuthStore } from '../store/adminAuthStore'
import { useTranslation } from '../i18n/useTranslation'
import { BrandLogo } from '../components/BrandLogo'

interface SidebarProps {
  onNavigate?: () => void
  onClose?: () => void
}

export function Sidebar({ onNavigate, onClose }: SidebarProps) {
  const [collapsed, setCollapsed] = useState(() => !onNavigate && localStorage.getItem('ma.sidebar') === 'compact')
  const logout = useAdminAuthStore(s => s.logout)
  const navigate = useNavigate()
  const { t, locale } = useTranslation()
  const groups = [
    { title: locale === 'pt' ? 'Gestão' : 'Workspace', links: [
      { to: '/', key: 'dashboard', Icon: LayoutDashboard },
      { to: '/alunos', key: 'students', Icon: Users },
      { to: '/analises', key: 'analytics', Icon: BarChart3 },
    ] },
    { title: locale === 'pt' ? 'Treinamento' : 'Training', links: [
      { to: '/programas', key: 'programs', Icon: Layers3 },
      { to: '/treinos', key: 'workouts', Icon: Dumbbell },
      { to: '/atribuicoes', key: 'assignments', Icon: UserPlus },
      { to: '/codigos', key: 'codes', Icon: KeyRound },
    ] },
  ]
  const action = t(collapsed ? 'nav.expand' : 'nav.collapse')
  return (
    <aside className={`studio-side ${collapsed ? 'compact' : ''} ${onNavigate ? 'drawer' : ''}`}>
      <div className="side-brand">
        <BrandLogo compact={collapsed} />
        {onNavigate && <button aria-label="Fechar menu" onClick={onClose}><X size={21} /></button>}
      </div>
      <nav aria-label="Menu principal">
        {groups.map(group => <div key={group.title}>
          {!collapsed && <p>{group.title}</p>}
          {group.links.map(({ to, key, Icon }) => {
            const label = t(`nav.${key}`)
            return <NavLink key={key} to={to} end={to === '/'} onClick={onNavigate} aria-label={label} title={collapsed ? label : undefined}>
              <Icon size={19} />{!collapsed && label}
            </NavLink>
          })}
        </div>)}
      </nav>
      <footer>
        <NavLink to="/configuracoes" onClick={onNavigate} aria-label={t('nav.settings')} title={t('nav.settings')}>
          <Settings size={19} />{!collapsed && t('nav.settings')}
        </NavLink>
        <button aria-label={t('nav.logout')} title={t('nav.logout')} onClick={async () => {
          await logout()
          navigate('/login')
          onNavigate?.()
        }}><LogOut size={19} />{!collapsed && t('nav.logout')}</button>
        {!onNavigate && <button className="side-fold" aria-label={action} title={action} onClick={() => {
          setCollapsed(!collapsed)
          localStorage.setItem('ma.sidebar', collapsed ? 'open' : 'compact')
        }}>
          {collapsed ? <PanelLeftOpen size={18} /> : <><PanelLeftClose size={18} />{action}</>}
        </button>}
      </footer>
    </aside>
  )
}
