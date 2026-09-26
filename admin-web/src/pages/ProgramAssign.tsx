import { useEffect, useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { ArrowLeft, CheckCircle, ListChecks } from 'lucide-react'
import { MainLayout } from '../layouts/MainLayout'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Label } from '../components/ui/Label'
import { Textarea } from '../components/ui/Textarea'
import { StudentPicker } from '../components/StudentPicker'
import { studentService } from '../services/studentService'
import { programService } from '../services/programService'
import { assignmentService } from '../services/assignmentService'
import { useToast } from '../lib/toast'
import type { Student, Program } from '../types'

const LEVEL_LABELS: Record<string, string> = {
  todos: 'Todos os níveis',
  iniciante: 'Iniciante',
  intermediario: 'Intermediário',
  avancado: 'Avançado',
}

export default function ProgramAssign() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const toast = useToast()

  const [program, setProgram] = useState<Program | null>(null)
  const [students, setStudents] = useState<Student[]>([])
  const [selectedStudents, setSelectedStudents] = useState<Set<string>>(new Set())
  const [notes, setNotes] = useState('')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [resultCount, setResultCount] = useState<number | null>(null)

  useEffect(() => {
    if (!id || id === 'undefined') {
      setLoading(false)
      toast.error('Programa inválido.')
      navigate('/programas')
      return
    }
    Promise.all([
      programService.get(id),
      studentService.list({ page_size: 200 } as Parameters<typeof studentService.list>[0]),
    ])
      .then(([p, s]) => {
        setProgram(p)
        setStudents(Array.isArray(s) ? s : s.results ?? [])
      })
      .catch(() => {
        toast.error('Não foi possível carregar o programa.')
        navigate('/programas')
      })
      .finally(() => setLoading(false))
  }, [id, navigate, toast])

  const handleSubmit = async () => {
    if (!id || id === 'undefined' || selectedStudents.size === 0) return
    setSubmitting(true)
    try {
      const res = await assignmentService.bulkAssign({
        user_ids: [...selectedStudents],
        program_ids: [id],
        notes: notes.trim() || undefined,
      })
      const count = res.assignments.length
      setResultCount(count)
      setSelectedStudents(new Set())
      setNotes('')
      if (count > 0) {
        toast.success(
          `${count} atribuição${count !== 1 ? 'ões' : ''} criada${count !== 1 ? 's' : ''} com sucesso!`
        )
      } else {
        toast.info('Todos os alunos selecionados já tinham este programa atribuído.')
      }
    } catch (err: unknown) {
      const message =
        err && typeof err === 'object' && 'readableMessage' in err
          ? String((err as { readableMessage: string }).readableMessage)
          : 'Erro ao atribuir programa.'
      toast.error(message)
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <MainLayout title="Atribuir Programa">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin w-10 h-10 border-4 border-primary-600 border-t-transparent rounded-full" />
        </div>
      </MainLayout>
    )
  }

  if (!program) return null

  return (
    <MainLayout
      title="Atribuir Programa"
      subtitle="Selecione um ou mais alunos para receber este programa"
    >
      <div className="flex items-center gap-3 mb-6">
        <button
          onClick={() => navigate('/programas')}
          className="p-2 hover:bg-gray-100 rounded-lg text-gray-500 transition-colors"
        >
          <ArrowLeft size={18} />
        </button>
      </div>

      {resultCount !== null && resultCount > 0 && (
        <div className="mb-6 flex items-center gap-3 p-4 bg-green-50 border border-green-200 rounded-xl text-green-700">
          <CheckCircle size={20} />
          <span className="font-medium">
            {resultCount} atribuição{resultCount !== 1 ? 'ões' : ''} criada{resultCount !== 1 ? 's' : ''}!
          </span>
          <button type="button" className="ml-auto text-sm underline" onClick={() => setResultCount(null)}>
            Fechar
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card padding="none">
          <StudentPicker
            students={students}
            selectedIds={selectedStudents}
            onSelectionChange={setSelectedStudents}
          />
        </Card>

        <div className="space-y-4">
          <Card>
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-primary-100 flex items-center justify-center flex-shrink-0">
                <ListChecks size={22} className="text-primary-600" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-gray-900 text-lg">{program.title}</h3>
                <p className="text-sm text-gray-500 mt-1 line-clamp-2">{program.description}</p>
                <div className="flex flex-wrap gap-2 mt-3">
                  <span className="text-xs px-2 py-1 bg-gray-100 rounded-full text-gray-600">
                    {program.duration_weeks} semanas
                  </span>
                  <span className="text-xs px-2 py-1 bg-gray-100 rounded-full text-gray-600">
                    {LEVEL_LABELS[program.level] ?? program.level}
                  </span>
                </div>
                <Link
                  to={`/programas/${program.id}/editar`}
                  className="text-sm text-primary-600 hover:underline mt-3 inline-block"
                >
                  Editar programa
                </Link>
              </div>
            </div>
          </Card>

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

              {selectedStudents.size > 0 && (
                <div className="p-3 bg-gray-50 rounded-xl text-sm text-gray-600">
                  <span className="font-semibold text-gray-900">{selectedStudents.size}</span>
                  aluno{selectedStudents.size !== 1 ? 's' : ''} receber
                  {selectedStudents.size !== 1 ? 'ão' : 'á'} este programa
                </div>
              )}

              <Button
                onClick={handleSubmit}
                isLoading={submitting}
                disabled={selectedStudents.size === 0}
                className="w-full"
                size="lg"
              >
                Atribuir para {selectedStudents.size > 0 ? selectedStudents.size : '...'} aluno
                {selectedStudents.size !== 1 ? 's' : ''}
              </Button>

              <Button
                type="button"
                variant="secondary"
                onClick={() => navigate('/programas')}
                className="w-full"
              >
                Voltar à lista
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </MainLayout>
  )
}
