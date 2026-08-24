import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Users, Dumbbell, ListChecks, Key, TrendingUp, UserCheck, UserX, Clock } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { MainLayout } from '../layouts/MainLayout'
import { Card, CardHeader, CardTitle } from '../components/ui/Card'
import { StatusBadge } from '../components/ui/Badge'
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
  Cell,
} from 'recharts'

interface StatCardProps {
  title: string
  value: number | string
  icon: LucideIcon
  color: string
  bg: string
  to?: string
}

function StatCard({ title, value, icon: Icon, color, bg, to }: StatCardProps) {
  const content = (
    <Card className="hover:shadow-md transition-shadow">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-500 font-medium">{title}</p>
          <p className="text-3xl font-black text-gray-900 mt-1">{value}</p>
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
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    dashboardService.getStats()
      .then(setStats)
      .finally(() => setLoading(false))
  }, [])

  const studentChartData = stats
    ? [
        { name: 'Ativos', value: stats.active_students, fill: '#22c55e' },
        { name: 'Pendentes', value: stats.pending_students, fill: '#f59e0b' },
        { name: 'Bloqueados', value: stats.blocked_students, fill: '#ef4444' },
      ]
    : []

  const codeChartData = stats
    ? [
        { name: 'Usados', value: stats.used_access_codes, fill: '#E91E8C' },
        { name: 'Disponíveis', value: stats.total_access_codes - stats.used_access_codes, fill: '#7C3AED' },
      ]
    : []

  if (loading) {
    return (
      <MainLayout title="Dashboard">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin w-10 h-10 border-4 border-[#E91E8C] border-t-transparent rounded-full" />
        </div>
      </MainLayout>
    )
  }

  return (
    <MainLayout title="Dashboard" subtitle="Visão geral do sistema">
      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard
          title="Total de Alunos"
          value={stats?.total_students ?? 0}
          icon={Users}
          color="text-pink-600"
          bg="bg-pink-50"
          to="/students"
        />
        <StatCard
          title="Alunos Ativos"
          value={stats?.active_students ?? 0}
          icon={UserCheck}
          color="text-green-600"
          bg="bg-green-50"
        />
        <StatCard
          title="Pendentes"
          value={stats?.pending_students ?? 0}
          icon={Clock}
          color="text-yellow-600"
          bg="bg-yellow-50"
        />
        <StatCard
          title="Bloqueados"
          value={stats?.blocked_students ?? 0}
          icon={UserX}
          color="text-red-600"
          bg="bg-red-50"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
        <StatCard
          title="Programas"
          value={stats?.total_programs ?? 0}
          icon={ListChecks}
          color="text-purple-600"
          bg="bg-purple-50"
          to="/programs"
        />
        <StatCard
          title="Treinos"
          value={stats?.total_workouts ?? 0}
          icon={Dumbbell}
          color="text-blue-600"
          bg="bg-blue-50"
          to="/workouts"
        />
        <StatCard
          title="Códigos de Acesso"
          value={stats?.total_access_codes ?? 0}
          icon={Key}
          color="text-indigo-600"
          bg="bg-indigo-50"
          to="/access-codes"
        />
      </div>

      {/* Charts + Recent */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Students chart */}
        <Card>
          <CardHeader>
            <CardTitle>Status dos Alunos</CardTitle>
          </CardHeader>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={studentChartData} barSize={36}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                {studentChartData.map((entry, i) => (
                  <Cell key={i} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>

        {/* Codes chart */}
        <Card>
          <CardHeader>
            <CardTitle>Códigos de Acesso</CardTitle>
          </CardHeader>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={codeChartData} barSize={48}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                {codeChartData.map((entry, i) => (
                  <Cell key={i} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>

        {/* Recent signups */}
        <Card>
          <CardHeader>
            <CardTitle>Cadastros Recentes</CardTitle>
            <Link to="/students" className="text-sm text-[#E91E8C] hover:underline font-medium">
              Ver todos
            </Link>
          </CardHeader>
          <div className="space-y-3">
            {stats?.recent_signups.length === 0 && (
              <p className="text-sm text-gray-400 text-center py-4">Nenhum aluno ainda</p>
            )}
            {stats?.recent_signups.map((student) => (
              <div key={student.id} className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#E91E8C] to-[#7C3AED] flex items-center justify-center flex-shrink-0">
                  <span className="text-white text-xs font-bold">
                    {student.first_name?.[0]?.toUpperCase() ?? '?'}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">
                    {student.first_name} {student.last_name}
                  </p>
                  <p className="text-xs text-gray-500 truncate">{student.email}</p>
                </div>
                <StatusBadge status={student.status} />
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Quick actions */}
      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Ações Rápidas</CardTitle>
        </CardHeader>
        <div className="flex flex-wrap gap-3">
          <Link
            to="/students"
            className="flex items-center gap-2 px-4 py-2 bg-pink-50 text-pink-700 rounded-lg text-sm font-medium hover:bg-pink-100 transition-colors"
          >
            <Users size={16} /> Gerenciar Alunos
          </Link>
          <Link
            to="/access-codes"
            className="flex items-center gap-2 px-4 py-2 bg-indigo-50 text-indigo-700 rounded-lg text-sm font-medium hover:bg-indigo-100 transition-colors"
          >
            <Key size={16} /> Gerar Códigos
          </Link>
          <Link
            to="/programs/new"
            className="flex items-center gap-2 px-4 py-2 bg-purple-50 text-purple-700 rounded-lg text-sm font-medium hover:bg-purple-100 transition-colors"
          >
            <ListChecks size={16} /> Novo Programa
          </Link>
          <Link
            to="/workouts/new"
            className="flex items-center gap-2 px-4 py-2 bg-blue-50 text-blue-700 rounded-lg text-sm font-medium hover:bg-blue-100 transition-colors"
          >
            <Dumbbell size={16} /> Novo Treino
          </Link>
          <Link
            to="/analytics"
            className="flex items-center gap-2 px-4 py-2 bg-green-50 text-green-700 rounded-lg text-sm font-medium hover:bg-green-100 transition-colors"
          >
            <TrendingUp size={16} /> Ver Analytics
          </Link>
        </div>
      </Card>
    </MainLayout>
  )
}
