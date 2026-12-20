import { Link } from 'react-router-dom'
import { useState } from 'react'
import { differenceInCalendarDays, format, parseISO, subDays } from 'date-fns'
import {
  Users,
  Dumbbell,
  ListChecks,
  Key,
  TrendingUp,
  UserCheck,
  UserX,
  Clock,
  Target,
  Flame,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { MainLayout } from '../layouts/MainLayout'
import { Card, CardHeader, CardTitle } from '../components/ui/Card'
import { StatusBadge } from '../components/ui/Badge'
import { DataLoadError } from '../components/DataLoadError'
import { useDashboardStats } from '../hooks/useDashboardStats'
import { useChartTheme } from '../hooks/useChartTheme'
import { chartColors } from '../theme/brand'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
  LineChart,
  Line,
} from 'recharts'

interface StatCardProps {
  title: string
  value: number | string
  icon: LucideIcon
  color: string
  bg: string
  to?: string
  sub?: string
}

function StatCard({ title, value, icon: Icon, color, bg, to, sub }: StatCardProps) {
  const content = (
    <Card className={to ? 'hover:shadow-md transition-shadow' : undefined}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">{title}</p>
          <p className="text-3xl font-black text-gray-900 dark:text-gray-50 mt-1 tabular-nums">{value}</p>
          {sub && <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">{sub}</p>}
        </div>
        <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${bg}`}>
          <Icon size={22} className={color} />
        </div>
      </div>
    </Card>
  )
  if (to) return <Link to={to}>{content}</Link>
  return content
}

export default function Dashboard() {
  const [period, setPeriod] = useState(() => ({
    startDate: format(subDays(new Date(), 13), 'yyyy-MM-dd'),
    endDate: format(new Date(), 'yyyy-MM-dd'),
  }))
  const [startDate, setStartDate] = useState(period.startDate)
  const [endDate, setEndDate] = useState(period.endDate)
  const [periodError, setPeriodError] = useState('')
  const { stats, loading, error, reload } = useDashboardStats(period)
  const chart = useChartTheme()

  const applyPeriod = (event: React.FormEvent) => {
    event.preventDefault()
    if (!startDate || !endDate || startDate > endDate) {
      setPeriodError('Informe uma data inicial anterior ou igual à data final.')
      return
    }
    if (differenceInCalendarDays(parseISO(endDate), parseISO(startDate)) >= 366) {
      setPeriodError('O período não pode ultrapassar 366 dias.')
      return
    }
    setPeriodError('')
    setPeriod({ startDate, endDate })
  }

  const studentChartData = stats
    ? [
        { name: 'Ativas', value: stats.active_students, fill: '#22c55e' },
        { name: 'Pendentes', value: stats.pending_students, fill: '#f59e0b' },
        { name: 'Bloqueadas', value: stats.blocked_students, fill: '#ef4444' },
      ]
    : []

  if (loading) {
    return (
      <MainLayout title="Visão geral">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin w-10 h-10 border-4 border-primary-600 border-t-transparent rounded-full" />
        </div>
      </MainLayout>
    )
  }

  if (!stats) {
    return (
      <MainLayout title="Visão geral" subtitle="Acompanhe sua turma e os treinos">
        <DataLoadError
          message={error ?? 'Não foi possível carregar os dados. Verifique se a API está rodando.'}
          onRetry={reload}
          loading={loading}
        />
      </MainLayout>
    )
  }

  return (
    <MainLayout title="Visão geral" subtitle="Acompanhe sua turma e os treinos">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        <StatCard
          title="Alunas cadastradas"
          value={stats.total_students}
          icon={Users}
          color="text-primary-600"
          bg="bg-primary-50 dark:bg-primary-950/40"
          to="/alunos"
        />
        <StatCard
          title="Alunas ativas"
          value={stats.active_students}
          icon={UserCheck}
          color="text-green-600"
          bg="bg-green-50 dark:bg-green-950/40"
          sub={`${stats.activation_rate}% ativação`}
          to="/alunos?status=active"
        />
        <StatCard
          title="Pendentes"
          value={stats.pending_students}
          icon={Clock}
          color="text-yellow-600"
          bg="bg-yellow-50 dark:bg-yellow-950/40"
          to="/alunos?status=pending"
        />
        <StatCard
          title="Bloqueadas"
          value={stats.blocked_students}
          icon={UserX}
          color="text-red-600"
          bg="bg-red-50 dark:bg-red-950/40"
          to="/alunos?status=blocked"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        <StatCard
          title="Programas"
          value={stats.total_programs}
          icon={ListChecks}
          color="text-purple-600"
          bg="bg-purple-50 dark:bg-purple-950/40"
          to="/programas"
        />
        <StatCard
          title="Treinos"
          value={stats.total_workouts}
          icon={Dumbbell}
          color="text-blue-600"
          bg="bg-blue-50 dark:bg-blue-950/40"
          to="/treinos"
        />
        <StatCard
          title="Atribuições"
          value={stats.total_assignments}
          icon={Target}
          color="text-indigo-600"
          bg="bg-indigo-50 dark:bg-indigo-950/40"
          sub={`${stats.active_assignments} ativas`}
          to="/atribuicoes"
        />
        <StatCard
          title="Treinos Completos"
          value={stats.total_completions}
          icon={Flame}
          color="text-orange-600"
          bg="bg-orange-50 dark:bg-orange-950/40"
          sub={`${stats.completions_this_week} esta semana`}
          to="/analises"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
        <StatCard title="Treinos concluídos por aluna ativa" value={stats.active_students ? (stats.total_completions / stats.active_students).toFixed(1) : '—'} icon={TrendingUp} color="text-primary-600" bg="bg-primary-50 dark:bg-primary-950/40" sub="Razão histórica: total de conclusões / alunas ativas atuais" to="/analises" />
        <StatCard title="Atribuições ativas" value={stats.total_assignments ? Math.round(100 * stats.active_assignments / stats.total_assignments) + '%' : '—'} icon={Target} color="text-indigo-600" bg="bg-indigo-50 dark:bg-indigo-950/40" to="/atribuicoes" />
        <StatCard title="Conclusões no período" value={stats.completions_by_day.reduce((total, day) => total + day.count, 0)} icon={Flame} color="text-orange-600" bg="bg-orange-50 dark:bg-orange-950/40" />
      </div>
      <form onSubmit={applyPeriod} className="flex flex-wrap items-end gap-3 mb-6">
        <label className="text-sm font-medium">
          Data inicial
          <input type="date" required value={startDate} onChange={(event) => setStartDate(event.target.value)} className="block rounded-lg border px-3 py-2 bg-white text-gray-900 dark:bg-gray-900 dark:text-gray-100 dark:border-gray-700" />
        </label>
        <label className="text-sm font-medium">
          Data final
          <input type="date" required value={endDate} onChange={(event) => setEndDate(event.target.value)} className="block rounded-lg border px-3 py-2 bg-white text-gray-900 dark:bg-gray-900 dark:text-gray-100 dark:border-gray-700" />
        </label>
        <button type="submit" className="rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white">Aplicar período</button>
        {periodError && <p role="alert" className="w-full text-sm text-red-600">{periodError}</p>}
        <p className="w-full text-xs text-gray-500">O filtro afeta as conclusões e o gráfico; os demais totais permanecem atuais ou históricos. Máximo de 366 dias.</p>
      </form>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <Card>
          <CardHeader>
            <CardTitle>Situação das alunas</CardTitle>
          </CardHeader>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={studentChartData} barSize={36}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={chart.grid} />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: chart.axis }} />
              <YAxis tick={{ fontSize: 12, fill: chart.axis }} allowDecimals={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: chart.tooltipBg,
                  borderColor: chart.tooltipBorder,
                  color: chart.tooltipText,
                }}
              />
              <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                {studentChartData.map((entry, i) => (
                  <Cell key={i} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Conclusões por dia</CardTitle>
          </CardHeader>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={stats.completions_by_day}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={chart.grid} />
              <XAxis dataKey="label" tick={{ fontSize: 10, fill: chart.axis }} />
              <YAxis tick={{ fontSize: 12, fill: chart.axis }} allowDecimals={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: chart.tooltipBg,
                  borderColor: chart.tooltipBorder,
                  color: chart.tooltipText,
                }}
              />
              <Line
                type="monotone"
                dataKey="count"
                stroke={chartColors.primary}
                strokeWidth={2}
                dot={{ fill: chartColors.primary, r: 3 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Cadastros Recentes</CardTitle>
            <Link to="/alunos" className="text-sm text-primary-600 hover:underline font-medium">
              Ver todos
            </Link>
          </CardHeader>
          <div className="space-y-3">
            {stats.recent_signups.length === 0 && (
              <p className="text-sm text-gray-400 text-center py-4">Nenhuma aluna cadastrada</p>
            )}
            {stats.recent_signups.map((student) => (
              <Link
                key={student.id}
                to={`/alunos/${student.id}`}
                className="flex items-center gap-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800/60 -mx-1 px-1 py-0.5"
              >
                <div className="w-8 h-8 rounded-full bg-primary-600 flex items-center justify-center flex-shrink-0">
                  <span className="text-white text-xs font-bold">
                    {student.first_name?.[0]?.toUpperCase() ?? '?'}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">
                    {student.first_name} {student.last_name}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{student.email}</p>
                </div>
                <StatusBadge status={student.status} />
              </Link>
            ))}
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Ações Rápidas</CardTitle>
        </CardHeader>
        <div className="flex flex-wrap gap-3">
          <Link
            to="/alunos/nova"
            className="flex items-center gap-2 px-4 py-2 bg-primary-50 dark:bg-primary-950/40 text-primary-700 dark:text-primary-300 rounded-lg text-sm font-medium hover:bg-primary-100 dark:hover:bg-primary-950/60 transition-colors"
          >
            <Users size={16} /> Nova aluna
          </Link>
          <Link
            to="/alunos"
            className="flex items-center gap-2 px-4 py-2 bg-primary-50 dark:bg-primary-950/40 text-primary-700 dark:text-primary-300 rounded-lg text-sm font-medium hover:bg-primary-100 dark:hover:bg-primary-950/60 transition-colors"
          >
            <Users size={16} /> Gerenciar alunas
          </Link>
          <Link
            to="/codigos"
            className="flex items-center gap-2 px-4 py-2 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 rounded-lg text-sm font-medium hover:bg-indigo-100 transition-colors"
          >
            <Key size={16} /> Gerar Códigos
          </Link>
          <Link
            to="/programas/novo"
            className="flex items-center gap-2 px-4 py-2 bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 rounded-lg text-sm font-medium hover:bg-purple-100 transition-colors"
          >
            <ListChecks size={16} /> Novo Programa
          </Link>
          <Link
            to="/treinos/novo"
            className="flex items-center gap-2 px-4 py-2 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 rounded-lg text-sm font-medium hover:bg-blue-100 transition-colors"
          >
            <Dumbbell size={16} /> Novo Treino
          </Link>
          <Link
            to="/analises"
            className="flex items-center gap-2 px-4 py-2 bg-green-50 dark:bg-green-950/40 text-green-700 dark:text-green-300 rounded-lg text-sm font-medium hover:bg-green-100 transition-colors"
          >
            <TrendingUp size={16} /> Ver análises
          </Link>
        </div>
      </Card>
    </MainLayout>
  )
}
