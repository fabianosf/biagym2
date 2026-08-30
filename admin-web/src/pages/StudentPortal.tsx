import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { LogOut, Flame, Dumbbell, Play } from 'lucide-react'
import { useStudentAuthStore } from '../store/studentAuthStore'
import { studentAuthService } from '../services/studentAuthService'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'

interface StudentDash {
  user: { first_name?: string; email: string; current_streak?: number }
  programs: Array<{ id: string; title: string; level: string; duration_weeks: number }>
  workouts: Array<{
    id: string
    title: string
    duration_minutes: number
    level: string
    type: string
    video_url?: string
    thumbnail_url?: string
  }>
  next_workout: { id: string; title: string; duration_minutes: number; video_url?: string } | null
  stats: { total_completed: number; current_streak: number }
}

export default function StudentPortal() {
  const { user, logout } = useStudentAuthStore()
  const navigate = useNavigate()
  const [data, setData] = useState<StudentDash | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    studentAuthService
      .getStudentDashboard()
      .then(setData)
      .catch(() => setError('Não foi possível carregar seus treinos.'))
      .finally(() => setLoading(false))
  }, [])

  const handleLogout = async () => {
    await logout()
    navigate('/aluno/login')
  }

  return (
    <div className="min-h-screen bg-gray-50 overflow-x-hidden">
      <header className="bg-white border-b border-gray-100">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-gray-400 font-semibold uppercase tracking-wide">BiaGym</p>
            <h1 className="text-lg font-bold text-gray-900">
              Olá, {user?.first_name || data?.user?.first_name || 'Aluno'}!
            </h1>
          </div>
          <Button variant="secondary" size="sm" onClick={handleLogout} className="min-h-[44px]">
            <LogOut size={14} /> Sair
          </Button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-6 sm:py-8 space-y-6 pb-8">
        {loading && (
          <div className="flex justify-center py-20">
            <div className="animate-spin w-8 h-8 border-4 border-[#E91E8C] border-t-transparent rounded-full" />
          </div>
        )}

        {error && (
          <Card>
            <p className="text-red-600 text-sm">{error}</p>
          </Card>
        )}

        {data && (
          <>
            <div className="grid grid-cols-2 gap-4">
              <Card>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-orange-50 flex items-center justify-center">
                    <Flame className="text-orange-500" size={20} />
                  </div>
                  <div>
                    <p className="text-2xl font-black text-gray-900">{data.stats.current_streak}</p>
                    <p className="text-xs text-gray-500">Sequência (dias)</p>
                  </div>
                </div>
              </Card>
              <Card>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-pink-50 flex items-center justify-center">
                    <Dumbbell className="text-[#E91E8C]" size={20} />
                  </div>
                  <div>
                    <p className="text-2xl font-black text-gray-900">{data.stats.total_completed}</p>
                    <p className="text-xs text-gray-500">Treinos concluídos</p>
                  </div>
                </div>
              </Card>
            </div>

            {data.next_workout && (
              <Card>
                <p className="text-xs font-semibold text-gray-400 uppercase mb-2">Próximo treino</p>
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <h2 className="text-lg font-bold text-gray-900">{data.next_workout.title}</h2>
                    <p className="text-sm text-gray-500">{data.next_workout.duration_minutes} min</p>
                  </div>
                  {data.next_workout.video_url && (
                    <a
                      href={data.next_workout.video_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#E91E8C] text-white text-sm font-semibold hover:opacity-90"
                    >
                      <Play size={14} /> Assistir
                    </a>
                  )}
                </div>
              </Card>
            )}

            <section>
              <h3 className="text-sm font-bold text-gray-700 mb-3">Meus treinos</h3>
              {data.workouts.length === 0 ? (
                <Card>
                  <p className="text-sm text-gray-500">
                    Nenhum treino atribuído ainda. Aguarde seu personal.
                  </p>
                </Card>
              ) : (
                <div className="space-y-3">
                  {data.workouts.map((w) => (
                    <Card key={w.id}>
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <p className="font-semibold text-gray-900">{w.title}</p>
                          <p className="text-xs text-gray-500">
                            {w.duration_minutes} min · {w.level} · {w.type}
                          </p>
                        </div>
                        {w.video_url && (
                          <a
                            href={w.video_url}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[#E91E8C] text-sm font-semibold hover:underline"
                          >
                            Abrir vídeo
                          </a>
                        )}
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </section>

            {data.programs.length > 0 && (
              <section>
                <h3 className="text-sm font-bold text-gray-700 mb-3">Meus programas</h3>
                <div className="space-y-3">
                  {data.programs.map((p) => (
                    <Card key={p.id}>
                      <p className="font-semibold text-gray-900">{p.title}</p>
                      <p className="text-xs text-gray-500">
                        {p.duration_weeks} semanas · {p.level}
                      </p>
                    </Card>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </main>
    </div>
  )
}
