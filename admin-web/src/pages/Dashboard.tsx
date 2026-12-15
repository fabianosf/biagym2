import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Users, Dumbbell, Layers3, KeyRound, UserPlus, Plus, ArrowUpRight, ChevronRight,
  CheckCircle2, ClipboardList, type LucideIcon,
} from 'lucide-react'
import { AreaChart, Area, Tooltip, XAxis, YAxis, CartesianGrid, ResponsiveContainer } from 'recharts'
import { MainLayout } from '../layouts/MainLayout'
import { Card, CardHeader, CardTitle } from '../components/ui/Card'
import { StatusBadge } from '../components/ui/Badge'
import { DataLoadError } from '../components/DataLoadError'
import { useDashboardStats } from '../hooks/useDashboardStats'
import { useChartTheme } from '../hooks/useChartTheme'
import { useAdminAuthStore } from '../store/adminAuthStore'
import { useTranslation } from '../i18n/useTranslation'
import type { DashboardStats } from '../types'

function Metric({ title, value, icon: Icon, to }: { title: string; value: number; icon: LucideIcon; to: string }) {
  return <Link to={to} className="dash-metric">
    <span className="metric-symbol"><Icon size={20} /></span>
    <span><span>{title}</span><b>{value.toLocaleString('pt-BR')}</b></span>
    <ArrowUpRight className="metric-arrow" size={16} />
  </Link>
}

function Activity({ stats, pt }: { stats: DashboardStats; pt: boolean }) {
  const [days, setDays] = useState(14)
  const chart = useChartTheme()
  const data = stats.completions_by_day.slice(-days)
  const label = pt ? 'Treinos concluídos' : 'Workouts completed'
  const count = data.reduce((sum, d) => sum + d.count, 0)
  return <Card className="dash-activity">
    <CardHeader>
      <CardTitle>{label}</CardTitle>
      <div className="period-choice">
        {[7, 14].map(n => <button key={n} onClick={() => setDays(n)} aria-pressed={days === n}>{n} {pt ? 'dias' : 'days'}</button>)}
      </div>
    </CardHeader>
    <p className="dash-total">{count} <span>{pt ? 'no período' : 'in this period'}</span></p>
    <div role="img" aria-label={data.map(d => `${d.label}: ${d.count}`).join('; ')} className="dash-chart">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ left: -24, right: 16, top: 12, bottom: 0 }}>
          <defs>
            <linearGradient id="activity-fill" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="var(--accent)" stopOpacity=".24" />
              <stop offset="100%" stopColor="var(--accent)" stopOpacity=".01" />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="var(--stroke)" strokeDasharray="4 5" />
          <XAxis dataKey="label" axisLine={false} tickLine={false} tickMargin={10} minTickGap={17} tick={{ fontSize: 11, fill: chart.axis }} />
          <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: chart.axis }} />
          <Tooltip contentStyle={{ borderRadius: 12, borderColor: chart.tooltipBorder, background: chart.tooltipBg, color: chart.tooltipText }} />
          <Area name={label} type="monotone" dataKey="count" stroke="var(--accent)" strokeWidth={2.75}
            fill="url(#activity-fill)" activeDot={{ r: 5 }} isAnimationActive={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  </Card>
}

function Accounts({ stats, pt }: { stats: DashboardStats; pt: boolean }) {
  const states = [
    { name: pt ? 'Ativas' : 'Active', status: 'active', value: stats.active_students, color: 'var(--accent)' },
    { name: pt ? 'Pendentes' : 'Pending', status: 'pending', value: stats.pending_students, color: '#e39a48' },
    { name: pt ? 'Bloqueadas' : 'Blocked', status: 'blocked', value: stats.blocked_students, color: '#a29aaa' },
  ]
  const pct = 100 / (stats.total_students || 1)
  let position = 0
  const stops = states.map(s => {
    const start = position
    position += s.value * pct
    return `${s.color} ${start}% ${position}%`
  })
  return <Card className="dash-accounts">
    <CardHeader><CardTitle>{pt ? 'Status das alunas' : 'Member status'}</CardTitle>
      <Link to="/alunos" className="text-link">{pt ? 'Ver todas' : 'See all'} <ChevronRight size={15} /></Link>
    </CardHeader>
    <div className="status-body">
      <div className="status-ring" style={{ background: stats.total_students ? `conic-gradient(${stops.join(',')})` : 'var(--track)' }}>
        <div><strong>{stats.activation_rate}%</strong><span>{pt ? 'ativação' : 'activation'}</span></div>
      </div>
      <div className="status-list">
        {states.map(s => <Link key={s.status} to={`/alunos?status=${s.status}`}>
          <i style={{ background: s.color }} />{s.name}<b>{s.value}</b>
        </Link>)}
      </div>
    </div>
  </Card>
}

export default function Dashboard() {
  const { stats, loading, error, reload } = useDashboardStats()
  const user = useAdminAuthStore(s => s.user)
  const { locale, t } = useTranslation()
  const pt = locale === 'pt'
  const date = new Intl.DateTimeFormat(pt ? 'pt-BR' : 'en-US', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Sao_Paulo',
  }).format(new Date())
  const name = user?.first_name?.trim()
  const shortcuts = [
    { to: '/programas/novo', label: pt ? 'Novo programa' : 'New program', Icon: Layers3 },
    { to: '/codigos/gerar', label: pt ? 'Gerar códigos' : 'Create codes', Icon: KeyRound },
    { to: '/atribuicoes', label: pt ? 'Atribuições' : 'Assignments', Icon: ClipboardList, count: stats?.total_assignments },
    { to: '/analises', label: pt ? 'Treinos nesta semana' : 'Sessions this week', Icon: CheckCircle2, count: stats?.completions_this_week },
  ]
  return (
    <MainLayout title={t('nav.dashboard')}>
      <div className="dash-head">
        <div>
          <h2>{pt ? 'Olá' : 'Hello'}{name ? `, ${name}` : ''}<span>.</span></h2>
          <p>{date}</p>
        </div>
        <div className="dash-buttons">
          <Link to="/treinos/novo" className="btn-secondary"><Plus size={18} />{pt ? 'Novo treino' : 'New workout'}</Link>
          <Link to="/alunos/nova" className="btn-primary"><UserPlus size={17} />{pt ? 'Nova aluna' : 'New member'}</Link>
        </div>
      </div>
      {loading ? <div className="dash-loading" role="status" aria-label={pt ? 'Carregando' : 'Loading'} />
        : !stats ? <DataLoadError message={error ?? 'Não foi possível carregar os dados.'} onRetry={reload} loading={loading} />
        : <>
          <div className="dash-metrics">
            <Metric title={pt ? 'Total de alunas' : 'Members'} value={stats.total_students} icon={Users} to="/alunos" />
            <Metric title={t('nav.programs')} value={stats.total_programs} icon={Layers3} to="/programas" />
            <Metric title={t('nav.workouts')} value={stats.total_workouts} icon={Dumbbell} to="/treinos" />
            <Metric title={pt ? 'Conclusões' : 'Completions'} value={stats.total_completions} icon={CheckCircle2} to="/analises" />
          </div>
          <div className="dash-sections">
            <Activity stats={stats} pt={pt} />
            <Accounts stats={stats} pt={pt} />
            <Card>
              <CardHeader>
                <CardTitle>{pt ? 'Cadastros recentes' : 'Recent signups'}</CardTitle>
                <Link to="/alunos" className="text-link">{pt ? 'Ver todas' : 'See all'}<ChevronRight size={15} /></Link>
              </CardHeader>
              {!stats.recent_signups.length && <p className="empty-copy">{pt ? 'Nenhuma aluna cadastrada.' : 'No members yet.'}</p>}
              {stats.recent_signups.map(s => (
                <Link key={s.id} to={`/alunos/${s.id}`} className="dash-row">
                  <span className="dash-avatar">{s.first_name?.[0]?.toUpperCase() || s.email?.[0]}</span>
                  <span className="min-w-0 flex-1">
                    <b className="block truncate">{s.first_name} {s.last_name}</b>
                    <span className="block truncate text-xs text-gray-500">{s.email}</span>
                  </span>
                  <StatusBadge status={s.status} /><ChevronRight size={16} />
                </Link>
              ))}
            </Card>
            <Card>
              <CardHeader><CardTitle>{pt ? 'Ações rápidas' : 'Quick actions'}</CardTitle></CardHeader>
              {shortcuts.map(({ to, label, Icon, count }) =>
                <Link key={to} to={to} className="dash-row"><Icon size={18} /><span className="flex-1">{label}</span>{count}<ChevronRight size={16} /></Link>
              )}
            </Card>
          </div>
        </>}
    </MainLayout>
  )
}
