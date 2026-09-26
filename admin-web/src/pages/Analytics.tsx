import { Link } from 'react-router-dom'
import { MainLayout } from '../layouts/MainLayout'
import { Card, CardHeader, CardTitle } from '../components/ui/Card'
import { Badge } from '../components/ui/Badge'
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
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
} from 'recharts'

const LEVEL_LABELS: Record<string, string> = {
  iniciante: 'Iniciante',
  intermediario: 'Intermediário',
  avancado: 'Avançado',
  todos: 'Todos',
}

const TYPE_LABELS: Record<string, string> = {
  casa: 'Em Casa',
  academia: 'Academia',
  hiit: 'HIIT',
  mobilidade: 'Mobilidade',
  forca: 'Força',
  cardio: 'Cardio',
  yoga: 'Yoga',
  pilates: 'Pilates',
}

const SITUATION_LABELS = {
  em_dia: { label: 'Em dia', variant: 'success' as const },
  sem_treinar: { label: 'Sem treinar', variant: 'warning' as const },
  sem_atribuicao: { label: 'Sem treino atribuído', variant: 'gray' as const },
}

function formatFollowupDate(value: string | null) {
  if (!value) return '—'
  return new Date(value).toLocaleDateString('pt-BR')
}

export default function Analytics() {
  const { stats, loading, error, reload } = useDashboardStats()
  const chart = useChartTheme()

  if (loading) {
    return (
      <MainLayout title="Análises">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin w-10 h-10 border-4 border-primary-600 border-t-transparent rounded-full" />
        </div>
      </MainLayout>
    )
  }

  if (!stats) {
    return (
      <MainLayout title="Análises" subtitle="Métricas e indicadores da plataforma">
        <DataLoadError
          message={error ?? 'Não foi possível carregar analytics.'}
          onRetry={reload}
          loading={loading}
        />
      </MainLayout>
    )
  }

  const studentStatusData = [
    { name: 'Ativos', value: stats.active_students, color: '#22c55e' },
    { name: 'Pendentes', value: stats.pending_students, color: '#f59e0b' },
    { name: 'Bloqueados', value: stats.blocked_students, color: '#ef4444' },
  ]

  const assignmentData = [
    { name: 'Programas', value: stats.program_assignments, fill: chartColors.accent },
    { name: 'Treinos', value: stats.workout_assignments, fill: chartColors.primary },
  ]

  const levelData = stats.workouts_by_level.map((row) => ({
    name: LEVEL_LABELS[row.level] ?? row.level,
    value: row.count,
    fill: '#3b82f6',
  }))

  const typeData = stats.workouts_by_type.map((row) => ({
    name: TYPE_LABELS[row.type] ?? row.type,
    value: row.count,
    fill: chartColors.primary,
  }))

  const kpis = [
    {
      label: 'Engajamento',
      value: `${stats.engagement_rate}%`,
      description: `${stats.engaged_students} alunos ativos treinaram`,
      color: 'text-green-600 dark:text-green-400',
      bg: 'bg-green-50 dark:bg-green-950/40',
    },
    {
      label: 'Taxa de Ativação',
      value: `${stats.activation_rate}%`,
      description: 'Alunos ativos vs total',
      color: 'text-primary-600 dark:text-primary-400',
      bg: 'bg-primary-50 dark:bg-primary-950/40',
    },
    {
      label: 'Completos (7 dias)',
      value: stats.completions_this_week,
      description: `${stats.completions_this_month} no mês`,
      color: 'text-orange-600 dark:text-orange-400',
      bg: 'bg-orange-50 dark:bg-orange-950/40',
    },
    {
      label: 'Atribuições ativas',
      value: stats.active_assignments,
      description: `${stats.total_assignments} no total`,
      color: 'text-indigo-600 dark:text-indigo-400',
      bg: 'bg-indigo-50 dark:bg-indigo-950/40',
    },
    {
      label: 'Uso de Códigos',
      value: `${stats.code_usage_rate}%`,
      description: `${stats.used_access_codes}/${stats.total_access_codes} usados`,
      color: 'text-purple-600 dark:text-purple-400',
      bg: 'bg-purple-50 dark:bg-purple-950/40',
    },
    {
      label: 'Treinos / Programa',
      value: stats.avg_workouts_per_program,
      description: 'Média na biblioteca',
      color: 'text-blue-600 dark:text-blue-400',
      bg: 'bg-blue-50 dark:bg-blue-950/40',
    },
  ]

  const tooltipStyle = {
    backgroundColor: chart.tooltipBg,
    borderColor: chart.tooltipBorder,
    color: chart.tooltipText,
  }

  return (
    <MainLayout title="Análises" subtitle="Métricas e indicadores da plataforma">
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Acompanhamento das alunas</CardTitle>
        </CardHeader>
        {stats.student_followup.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-6">Nenhuma aluna cadastrada</p>
        ) : (
          <ul className="divide-y divide-gray-100 dark:divide-gray-800">
            {stats.student_followup.map((student) => {
              const situation = SITUATION_LABELS[student.situation]
              return (
                <li key={student.id}>
                  <Link
                    to={`/alunos/${student.id}`}
                    className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between hover:bg-gray-50 dark:hover:bg-gray-800/40 -mx-2 px-2 rounded-lg"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-gray-900 dark:text-gray-100 truncate">{student.name}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{student.email}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-gray-600 dark:text-gray-300">
                      <span>Atribuídos <strong className="text-gray-900 dark:text-gray-50 tabular-nums">{student.assigned_workouts}</strong></span>
                      <span>Feitos <strong className="text-gray-900 dark:text-gray-50 tabular-nums">{student.completions}</strong></span>
                      <span>Último <strong className="text-gray-900 dark:text-gray-50">{formatFollowupDate(student.last_completed_at)}</strong></span>
                      <Badge variant={situation.variant}>{situation.label}</Badge>
                    </div>
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
      </Card>

      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 mb-6">
        {kpis.map((kpi) => (
          <Card key={kpi.label}>
            <div
              className={`inline-flex px-2 py-1 rounded-lg text-xs font-medium mb-2 ${kpi.bg} ${kpi.color}`}
            >
              {kpi.description}
            </div>
            <p className={`text-3xl font-black tabular-nums ${kpi.color}`}>{kpi.value}</p>
            <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mt-1">{kpi.label}</p>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <Card>
          <CardHeader>
            <CardTitle>Treinos completados (14 dias)</CardTitle>
          </CardHeader>
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={stats.completions_by_day}>
              <defs>
                <linearGradient id="completionGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={chartColors.primary} stopOpacity={0.35} />
                  <stop offset="95%" stopColor={chartColors.primary} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={chart.grid} />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: chart.axis }} />
              <YAxis tick={{ fontSize: 12, fill: chart.axis }} allowDecimals={false} />
              <Tooltip contentStyle={tooltipStyle} />
              <Area
                type="monotone"
                dataKey="count"
                stroke={chartColors.primary}
                fill="url(#completionGrad)"
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Novos cadastros (6 semanas)</CardTitle>
          </CardHeader>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={stats.signups_by_week} barSize={32}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={chart.grid} />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: chart.axis }} />
              <YAxis tick={{ fontSize: 12, fill: chart.axis }} allowDecimals={false} />
              <Tooltip contentStyle={tooltipStyle} />
              <Bar dataKey="count" fill={chartColors.accent} radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <Card>
          <CardHeader>
            <CardTitle>Status dos Alunos</CardTitle>
          </CardHeader>
          <div className="flex flex-col items-center">
            <PieChart width={220} height={180}>
              <Pie
                data={studentStatusData}
                cx={110}
                cy={90}
                outerRadius={70}
                innerRadius={42}
                dataKey="value"
              >
                {studentStatusData.map((entry, index) => (
                  <Cell key={index} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip contentStyle={tooltipStyle} />
            </PieChart>
            <ul className="w-full space-y-2 pt-2">
              {studentStatusData.map((entry) => (
                <li key={entry.name} className="flex items-center justify-between gap-3 text-sm">
                  <span className="flex items-center gap-2 text-gray-700 dark:text-gray-200">
                    <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: entry.color }} />
                    {entry.name}
                  </span>
                  <span className="font-semibold text-gray-900 dark:text-gray-50 tabular-nums">{entry.value}</span>
                </li>
              ))}
            </ul>
          </div>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Atribuições por tipo</CardTitle>
          </CardHeader>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={assignmentData} barSize={48}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={chart.grid} />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: chart.axis }} />
              <YAxis tick={{ fontSize: 12, fill: chart.axis }} allowDecimals={false} />
              <Tooltip contentStyle={tooltipStyle} />
              <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                {assignmentData.map((entry, i) => (
                  <Cell key={i} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Conteúdo ativo</CardTitle>
          </CardHeader>
          <div className="space-y-3 pt-2">
            {[
              { label: 'Programas', value: stats.total_programs, color: 'bg-purple-500' },
              { label: 'Treinos', value: stats.total_workouts, color: 'bg-blue-500' },
              { label: 'Completos totais', value: stats.total_completions, color: 'bg-primary-500' },
            ].map((row) => (
              <div key={row.label} className="flex items-center gap-3">
                <div className={`w-2 h-8 rounded-full ${row.color}`} />
                <div className="flex-1">
                  <p className="text-sm text-gray-500 dark:text-gray-400">{row.label}</p>
                  <p className="text-xl font-bold text-gray-900 dark:text-gray-50 tabular-nums">
                    {row.value}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <Card>
          <CardHeader>
            <CardTitle>Treinos por nível</CardTitle>
          </CardHeader>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={levelData} layout="vertical" barSize={20}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={chart.grid} />
              <XAxis type="number" tick={{ fontSize: 12, fill: chart.axis }} allowDecimals={false} />
              <YAxis
                type="category"
                dataKey="name"
                width={90}
                tick={{ fontSize: 11, fill: chart.axis }}
              />
              <Tooltip contentStyle={tooltipStyle} />
              <Bar dataKey="value" fill="#3b82f6" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Treinos por tipo</CardTitle>
          </CardHeader>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={typeData} layout="vertical" barSize={20}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={chart.grid} />
              <XAxis type="number" tick={{ fontSize: 12, fill: chart.axis }} allowDecimals={false} />
              <YAxis
                type="category"
                dataKey="name"
                width={90}
                tick={{ fontSize: 11, fill: chart.axis }}
              />
              <Tooltip contentStyle={tooltipStyle} />
              <Bar dataKey="value" fill={chartColors.primary} radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Top alunos (completos)</CardTitle>
          </CardHeader>
          <div className="space-y-3">
            {stats.top_students.length === 0 && (
              <p className="text-sm text-gray-400 text-center py-6">Sem dados ainda</p>
            )}
            {stats.top_students.map((student, i) => (
              <div
                key={student.id}
                className="flex items-center gap-3 py-2 border-b border-gray-50 dark:border-gray-800 last:border-0"
              >
                <span className="w-7 h-7 rounded-full bg-primary-100 dark:bg-primary-950/50 text-primary-600 dark:text-primary-400 text-xs font-bold flex items-center justify-center">
                  {i + 1}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">
                    {student.name}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{student.email}</p>
                </div>
                <span className="text-sm font-bold text-gray-900 dark:text-gray-50 tabular-nums">
                  {student.completions}
                </span>
              </div>
            ))}
            <Link
              to="/alunos"
              className="text-sm text-primary-600 hover:underline font-medium block text-center pt-2"
            >
              Ver todos os alunos
            </Link>
          </div>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Treinos mais populares</CardTitle>
          </CardHeader>
          <div className="space-y-3">
            {stats.popular_workouts.length === 0 && (
              <p className="text-sm text-gray-400 text-center py-6">Sem completos ainda</p>
            )}
            {stats.popular_workouts.map((workout, i) => (
              <div
                key={workout.id}
                className="flex items-center gap-3 py-2 border-b border-gray-50 dark:border-gray-800 last:border-0"
              >
                <span className="w-7 h-7 rounded-full bg-blue-100 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 text-xs font-bold flex items-center justify-center">
                  {i + 1}
                </span>
                <p className="flex-1 text-sm font-medium text-gray-900 dark:text-gray-100 truncate">
                  {workout.title}
                </p>
                <span className="text-sm font-bold text-gray-900 dark:text-gray-50 tabular-nums">
                  {workout.completions}
                </span>
              </div>
            ))}
            <Link
              to="/treinos"
              className="text-sm text-primary-600 hover:underline font-medium block text-center pt-2"
            >
              Ver biblioteca de treinos
            </Link>
          </div>
        </Card>
      </div>
    </MainLayout>
  )
}
