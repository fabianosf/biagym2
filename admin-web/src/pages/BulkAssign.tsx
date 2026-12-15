import { allPages } from '../services/pagination'
import { useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, CheckCircle, Users, Search, ListChecks, Dumbbell } from 'lucide-react'
import { MainLayout } from '../layouts/MainLayout'
import { Card, CardTitle } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Label } from '../components/ui/Label'
import { Textarea } from '../components/ui/Textarea'
import { studentService } from '../services/studentService'
import { programService } from '../services/programService'
import { workoutService } from '../services/workoutService'
import { assignmentService } from '../services/assignmentService'
import { getAxiosErrorMessage } from '../services/api'
import { useToast } from '../lib/toast'
import type { Student, Program, Workout } from '../types'

type ContentMode = 'program' | 'workout'

export default function BulkAssign() {
  const navigate = useNavigate()
  const toast = useToast()

  // Data
  const [students, setStudents] = useState<Student[]>([])
  const [programs, setPrograms] = useState<Program[]>([])
  const [workouts, setWorkouts] = useState<Workout[]>([])
  const [loading, setLoading] = useState(true)

  // Selection
  const [selectedStudents, setSelectedStudents] = useState<Set<string>>(new Set())
  const [contentMode, setContentMode] = useState<ContentMode>('program')
  const [selectedContent, setSelectedContent] = useState<Set<string>>(new Set())
  const [notes, setNotes] = useState('')

  // UI
  const [studentSearch, setStudentSearch] = useState('')
  const [contentSearch, setContentSearch] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState<{ count: number } | null>(null)

  useEffect(() => {
    Promise.all([
      allPages(studentService.list),
      allPages(programService.list),
      allPages(workoutService.list),
    ]).then(([s, p, w]) => {
      setStudents(s)
      setPrograms(p)
      setWorkouts(w)
    }).catch(() => toast.error('Não foi possível carregar as atribuições. Atualize a página.'))
      .finally(() => setLoading(false))
  }, [])

  // Reset content selection when mode changes
  useEffect(() => { setSelectedContent(new Set()) }, [contentMode])

  const filteredStudents = students.filter((s) => {
    const q = studentSearch.toLowerCase()
    return (
      s.email.toLowerCase().includes(q) ||
      s.first_name.toLowerCase().includes(q) ||
      s.last_name.toLowerCase().includes(q)
    )
  })

  const contentItems = contentMode === 'program' ? programs : workouts
  const filteredContent = contentItems.filter((c) =>
    c.title.toLowerCase().includes(contentSearch.toLowerCase())
  )

  const toggleStudent = useCallback((id: string) => {
    setSelectedStudents((prev) => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }, [])

  const toggleContent = useCallback((id: string) => {
    setSelectedContent((prev) => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }, [])

  const toggleAllStudents = () => {
    if (selectedStudents.size === filteredStudents.length) {
      setSelectedStudents(new Set())
    } else {
      setSelectedStudents(new Set(filteredStudents.map((s) => s.id)))
    }
  }

  const handleSubmit = async () => {
    if (selectedStudents.size === 0 || selectedContent.size === 0) return
    setSubmitting(true)
    try {
      const res = await assignmentService.bulkAssign({
        user_ids: [...selectedStudents],
        program_ids: contentMode === 'program' ? [...selectedContent] : undefined,
        workout_ids: contentMode === 'workout' ? [...selectedContent] : undefined,
        notes: notes.trim() || undefined,
      })
      setResult({ count: res.assignments.length })
      setSelectedStudents(new Set())
      setSelectedContent(new Set())
      setNotes('')
      toast.success(`${res.assignments.length} atribuição${res.assignments.length === 1 ? '' : 'ões'} criada${res.assignments.length === 1 ? '' : 's'}.`)
    } catch (err) {
      toast.error(getAxiosErrorMessage(err, 'Não foi possível atribuir em massa.'))
    } finally {
      setSubmitting(false)
    }
  }

  const canSubmit = selectedStudents.size > 0 && selectedContent.size > 0

  if (loading) {
    return (
      <MainLayout title="Atribuição em Massa">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin w-10 h-10 border-4 border-primary-600 border-t-transparent rounded-full" />
        </div>
      </MainLayout>
    )
  }

  return (
    <MainLayout
      title="Atribuição em Massa"
      subtitle="Atribua programas ou treinos para múltiplos alunos de uma vez"
    >
      <div className="flex items-center gap-3 mb-6">
        <button
          onClick={() => navigate(-1)}
          className="p-2 hover:bg-gray-100 rounded-lg text-gray-500 transition-colors"
        >
          <ArrowLeft size={18} />
        </button>
      </div>

      {result && (
        <div className="mb-6 flex items-center gap-3 p-4 bg-green-50 border border-green-200 rounded-xl text-green-700">
          <CheckCircle size={20} />
          <span className="font-medium">
            {result.count} atribuição{result.count !== 1 ? 'ões' : ''} criada{result.count !== 1 ? 's' : ''} com sucesso!
          </span>
          <button
            className="ml-auto text-sm underline"
            onClick={() => setResult(null)}
          >
            Fechar
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* ── Coluna 1: Alunos ── */}
        <Card padding="none">
          <div className="p-4 border-b border-gray-100">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Users size={16} className="text-primary-500" />
                <CardTitle>
                  Alunos
                  {selectedStudents.size > 0 && (
                    <span className="ml-2 px-2 py-0.5 rounded-full bg-primary-100 text-primary-700 text-xs font-bold">
                      {selectedStudents.size} selecionado{selectedStudents.size !== 1 ? 's' : ''}
                    </span>
                  )}
                </CardTitle>
              </div>
              <button
                onClick={toggleAllStudents}
                className="text-xs font-medium text-primary-600 hover:underline"
              >
                {selectedStudents.size === filteredStudents.length && filteredStudents.length > 0
                  ? 'Desmarcar todos'
                  : 'Selecionar todos'}
              </button>
            </div>
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <Input
                placeholder="Buscar aluno..."
                value={studentSearch}
                onChange={(e) => setStudentSearch(e.target.value)}
                className="pl-9 text-sm"
              />
            </div>
          </div>

          <div className="max-h-96 overflow-y-auto divide-y divide-gray-50">
            {filteredStudents.length === 0 && (
              <p className="text-center py-8 text-sm text-gray-400">Nenhum aluno encontrado</p>
            )}
            {filteredStudents.map((s) => {
              const checked = selectedStudents.has(s.id)
              return (
                <label
                  key={s.id}
                  className={`flex items-center gap-3 px-4 py-3 cursor-pointer transition-colors ${
                    checked ? 'bg-primary-50' : 'hover:bg-gray-50'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleStudent(s.id)}
                    className="w-4 h-4 accent-primary-600 flex-shrink-0"
                  />
                  <div className="w-8 h-8 rounded-full bg-primary-600 flex items-center justify-center flex-shrink-0">
                    <span className="text-white text-xs font-bold">
                      {s.first_name?.[0]?.toUpperCase() ?? '?'}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm font-medium truncate ${checked ? 'text-primary-600' : 'text-gray-900'}`}>
                      {s.first_name} {s.last_name}
                    </p>
                    <p className="text-xs text-gray-500 truncate">{s.email}</p>
                  </div>
                  <span className={`text-xs px-1.5 py-0.5 rounded-full font-medium flex-shrink-0 ${
                    s.status === 'active'
                      ? 'bg-green-100 text-green-700'
                      : s.status === 'pending'
                      ? 'bg-yellow-100 text-yellow-700'
                      : 'bg-red-100 text-red-700'
                  }`}>
                    {s.status === 'active' ? 'Ativo' : s.status === 'pending' ? 'Pendente' : 'Bloqueado'}
                  </span>
                </label>
              )
            })}
          </div>
        </Card>

        {/* ── Coluna 2: Conteúdo ── */}
        <div className="space-y-4">
          <Card padding="none">
            {/* Mode selector */}
            <div className="p-4 border-b border-gray-100">
              <div className="flex gap-2 mb-3">
                {(['program', 'workout'] as ContentMode[]).map((mode) => (
                  <button
                    key={mode}
                    onClick={() => setContentMode(mode)}
                    className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-medium border transition-all ${
                      contentMode === mode
                        ? 'border-primary-600 bg-primary-50 text-primary-600'
                        : 'border-gray-200 text-gray-600 hover:border-gray-300'
                    }`}
                  >
                    {mode === 'program'
                      ? <><ListChecks size={15} /> Programas</>
                      : <><Dumbbell size={15} /> Treinos</>
                    }
                    {selectedContent.size > 0 && contentMode === mode && (
                      <span className="px-1.5 py-0.5 rounded-full bg-primary-200 text-primary-800 text-xs font-bold">
                        {selectedContent.size}
                      </span>
                    )}
                  </button>
                ))}
              </div>
              <div className="relative">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <Input
                  placeholder={`Buscar ${contentMode === 'program' ? 'programa' : 'treino'}...`}
                  value={contentSearch}
                  onChange={(e) => setContentSearch(e.target.value)}
                  className="pl-9 text-sm"
                />
              </div>
            </div>

            <div className="max-h-56 overflow-y-auto divide-y divide-gray-50">
              {filteredContent.length === 0 && (
                <p className="text-center py-6 text-sm text-gray-400">Nenhum item encontrado</p>
              )}
              {filteredContent.map((item) => {
                const checked = selectedContent.has(item.id)
                return (
                  <label
                    key={item.id}
                    className={`flex items-center gap-3 px-4 py-3 cursor-pointer transition-colors ${
                      checked ? 'bg-primary-50' : 'hover:bg-gray-50'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleContent(item.id)}
                      className="w-4 h-4 accent-primary-600 flex-shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm font-medium truncate ${checked ? 'text-primary-600' : 'text-gray-900'}`}>
                        {item.title}
                      </p>
                      {'duration_minutes' in item && (
                        <p className="text-xs text-gray-500">{item.duration_minutes} min</p>
                      )}
                      {'duration_weeks' in item && (
                        <p className="text-xs text-gray-500">{item.duration_weeks} semanas</p>
                      )}
                    </div>
                  </label>
                )
              })}
            </div>
          </Card>

          {/* Notes + Submit */}
          <Card>
            <div className="space-y-4">
              <div>
                <Label htmlFor="notes">Observação (opcional)</Label>
                <Textarea
                  id="notes"
                  placeholder="Notas para os alunos..."
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>

              {/* Summary */}
              {canSubmit && (
                <div className="p-3 bg-gray-50 rounded-xl text-sm text-gray-600 space-y-1">
                  <p>
                    <span className="font-semibold text-gray-900">{selectedStudents.size}</span>{' '}
                    aluno{selectedStudents.size !== 1 ? 's' : ''} selecionado{selectedStudents.size !== 1 ? 's' : ''}
                  </p>
                  <p>
                    <span className="font-semibold text-gray-900">{selectedContent.size}</span>{' '}
                    {contentMode === 'program'
                      ? `programa${selectedContent.size !== 1 ? 's' : ''}`
                      : `treino${selectedContent.size !== 1 ? 's' : ''}`}{' '}
                    selecionado{selectedContent.size !== 1 ? 's' : ''}
                  </p>
                  <p className="text-primary-600 font-medium">
                    Total: {selectedStudents.size * selectedContent.size} atribuição{
                      selectedStudents.size * selectedContent.size !== 1 ? 'ões' : ''
                    } a criar
                  </p>
                </div>
              )}

              <Button
                onClick={handleSubmit}
                isLoading={submitting}
                disabled={!canSubmit}
                className="w-full"
                size="lg"
              >
                Atribuir para {selectedStudents.size > 0 ? selectedStudents.size : '...'} aluno{selectedStudents.size !== 1 ? 's' : ''}
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </MainLayout>
  )
}
