import { useEffect, useState } from 'react'
import { MainLayout } from '../layouts/MainLayout'
import { Card, CardHeader, CardTitle } from '../components/ui/Card'
import { dashboardService } from '../services/dashboardService'
import type { DashboardStats } from '../types'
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
} from 'recharts'

export default function Analytics() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    dashboardService.getStats()
      .then(setStats)
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <MainLayout title="Analytics">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin w-10 h-10 border-4 border-[#E91E8C] border-t-transparent rounded-full" />
        </div>
      </MainLayout>
    )
  }

  const studentStatusData = [
    { name: 'Ativos', value: stats?.active_students ?? 0, color: '#22c55e' },
    { name: 'Pendentes', value: stats?.pending_students ?? 0, color: '#f59e0b' },
    { name: 'Bloqueados', value: stats?.blocked_students ?? 0, color: '#ef4444' },
  ]

  const contentData = [
    { name: 'Programas', value: stats?.total_programs ?? 0, fill: '#7C3AED' },
    { name: 'Treinos', value: stats?.total_workouts ?? 0, fill: '#3b82f6' },
    { name: 'Atribuições', value: stats?.total_assignments ?? 0, fill: '#E91E8C' },
  ]

  const codeData = [
    { name: 'Usados', value: stats?.used_access_codes ?? 0, color: '#E91E8C' },
    {
      name: 'Disponíveis',
      value: (stats?.total_access_codes ?? 0) - (stats?.used_access_codes ?? 0),
      color: '#7C3AED',
    },
  ]

  const kpis = [
    {
      label: 'Taxa de Ativação',
      value:
        stats && stats.total_students > 0
          ? `${Math.round((stats.active_students / stats.total_students) * 100)}%`
          : '0%',
      description: 'Alunos ativos vs total',
      color: 'text-green-600',
      bg: 'bg-green-50',
    },
    {
      label: 'Taxa de Uso de Códigos',
      value:
        stats && stats.total_access_codes > 0
          ? `${Math.round((stats.used_access_codes / stats.total_access_codes) * 100)}%`
          : '0%',
      description: 'Códigos usados vs total',
      color: 'text-pink-600',
      bg: 'bg-pink-50',
    },
    {
      label: 'Alunos Pendentes',
      value: stats?.pending_students ?? 0,
      description: 'Aguardando ativação',
      color: 'text-yellow-600',
      bg: 'bg-yellow-50',
    },
    {
      label: 'Média treinos/programa',
      value:
        stats && stats.total_programs > 0
          ? (stats.total_workouts / stats.total_programs).toFixed(1)
          : '0',
      description: 'Treinos por programa',
      color: 'text-blue-600',
      bg: 'bg-blue-50',
    },
  ]

  return (
    <MainLayout title="Analytics" subtitle="Métricas e indicadores da plataforma">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {kpis.map((kpi) => (
          <Card key={kpi.label}>
            <div className={`inline-flex px-2 py-1 rounded-lg text-xs font-medium mb-2 ${kpi.bg} ${kpi.color}`}>
              {kpi.description}
            </div>
            <p className={`text-3xl font-black ${kpi.color}`}>{kpi.value}</p>
            <p className="text-sm font-medium text-gray-700 mt-1">{kpi.label}</p>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Student status pie */}
        <Card>
          <CardHeader>
            <CardTitle>Distribuição de Status dos Alunos</CardTitle>
          </CardHeader>
          <div className="flex items-center justify-center">
            <PieChart width={280} height={200}>
              <Pie
                data={studentStatusData}
                cx={140}
                cy={100}
                outerRadius={80}
                innerRadius={45}
                dataKey="value"
                label={({ name, value }) => `${name}: ${value}`}
                labelLine={false}
              >
                {studentStatusData.map((entry, index) => (
                  <Cell key={index} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </div>
          <div className="flex justify-center gap-4 mt-2">
            {studentStatusData.map((item) => (
              <div key={item.name} className="flex items-center gap-1.5">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                <span className="text-xs text-gray-600">{item.name}</span>
              </div>
            ))}
          </div>
        </Card>

        {/* Content bar chart */}
        <Card>
          <CardHeader>
            <CardTitle>Conteúdo da Plataforma</CardTitle>
          </CardHeader>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={contentData} barSize={40}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                {contentData.map((entry, i) => (
                  <Cell key={i} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>

      {/* Access codes pie */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Uso de Códigos de Acesso</CardTitle>
          </CardHeader>
          <div className="flex items-center justify-center">
            <PieChart width={200} height={180}>
              <Pie
                data={codeData}
                cx={100}
                cy={90}
                outerRadius={70}
                innerRadius={35}
                dataKey="value"
              >
                {codeData.map((entry, index) => (
                  <Cell key={index} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </div>
          <div className="flex justify-center gap-4 mt-2">
            {codeData.map((item) => (
              <div key={item.name} className="flex items-center gap-1.5">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                <span className="text-xs text-gray-600">{item.name}</span>
              </div>
            ))}
          </div>
        </Card>

        {/* Summary table */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Resumo Geral</CardTitle>
          </CardHeader>
          <div className="space-y-3">
            {[
              { label: 'Total de Alunos', value: stats?.total_students ?? 0 },
              { label: 'Alunos Ativos', value: stats?.active_students ?? 0 },
              { label: 'Alunos Pendentes', value: stats?.pending_students ?? 0 },
              { label: 'Programas Cadastrados', value: stats?.total_programs ?? 0 },
              { label: 'Treinos Cadastrados', value: stats?.total_workouts ?? 0 },
              { label: 'Total de Atribuições', value: stats?.total_assignments ?? 0 },
              { label: 'Códigos Gerados', value: stats?.total_access_codes ?? 0 },
              { label: 'Códigos Utilizados', value: stats?.used_access_codes ?? 0 },
            ].map(({ label, value }) => (
              <div key={label} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                <span className="text-sm text-gray-600">{label}</span>
                <span className="font-bold text-gray-900">{value}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </MainLayout>
  )
}
