import { allPages } from '../services/pagination'
import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, CheckCircle } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { MainLayout } from '../layouts/MainLayout'
import { Card, CardHeader, CardTitle } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Label } from '../components/ui/Label'
import { Select } from '../components/ui/Select'
import { Textarea } from '../components/ui/Textarea'
import { studentService } from '../services/studentService'
import { programService } from '../services/programService'
import { workoutService } from '../services/workoutService'
import { assignmentService } from '../services/assignmentService'
import { getAxiosErrorMessage } from '../services/api'
import { useToast } from '../lib/toast'
import type { Student, Program, Workout } from '../types'

interface FormValues {
  contentType: 'program' | 'workout'
  program?: string
  workout?: string
  notes?: string
}

export default function StudentAssign() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const toast = useToast()

  const [student, setStudent] = useState<Student | null>(null)
  const [programs, setPrograms] = useState<Program[]>([])
  const [workouts, setWorkouts] = useState<Workout[]>([])
  const [success, setSuccess] = useState(false)
  const [loading, setLoading] = useState(true)

  const { register, handleSubmit, watch, formState: { isSubmitting, errors } } = useForm<FormValues>({
    defaultValues: { contentType: 'program' },
  })

  const contentType = watch('contentType')

  useEffect(() => {
    if (!id) return
    Promise.all([
      studentService.get(id),
      allPages(programService.list),
      allPages(workoutService.list),
    ]).then(([s, p, w]) => {
      setStudent(s)
      setPrograms(p)
      setWorkouts(w)
    }).catch(() => toast.error('Não foi possível carregar os dados.'))
      .finally(() => setLoading(false))
  }, [id])

  const onSubmit = async (values: FormValues) => {
    if (!id) return
    try {
      await assignmentService.create({
        user: id,
        program: values.contentType === 'program' ? values.program : undefined,
        workout: values.contentType === 'workout' ? values.workout : undefined,
        notes: values.notes,
      })
      setSuccess(true)
      toast.success('Conteúdo atribuído.')
      setTimeout(() => navigate(`/alunos/${id}`), 1500)
    } catch (err) {
      toast.error(getAxiosErrorMessage(err, 'Não foi possível atribuir o conteúdo.'))
    }
  }

  if (loading) {
    return (
      <MainLayout title="Atribuir Conteúdo">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin w-10 h-10 border-4 border-primary-600 border-t-transparent rounded-full" />
        </div>
      </MainLayout>
    )
  }

  return (
    <MainLayout title="Atribuir Conteúdo" subtitle={student ? `Para: ${student.first_name} ${student.last_name}` : ''}>
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => navigate(-1)} className="p-2 hover:bg-gray-100 rounded-lg text-gray-500 transition-colors">
          <ArrowLeft size={18} />
        </button>
        <h2 className="font-semibold text-gray-700">
          Atribuir conteúdo para <span className="text-primary-600">{student?.first_name} {student?.last_name}</span>
        </h2>
      </div>

      {success && (
        <div className="mb-4 flex items-center gap-2 p-4 bg-green-50 border border-green-200 rounded-xl text-green-700">
          <CheckCircle size={18} />
          <span className="font-medium">Conteúdo atribuído com sucesso! Redirecionando...</span>
        </div>
      )}

      <div className="max-w-xl">
        <Card>
          <CardHeader>
            <CardTitle>Selecionar Conteúdo</CardTitle>
          </CardHeader>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div>
              <Label>Tipo de conteúdo</Label>
              <div className="flex gap-3 mt-1">
                {(['program', 'workout'] as const).map((type) => (
                  <label
                    key={type}
                    className={`flex-1 flex items-center gap-2 p-3 rounded-xl border cursor-pointer transition-all ${
                      contentType === type
                        ? 'border-primary-600 bg-primary-50 text-primary-600'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <input
                      type="radio"
                      value={type}
                      {...register('contentType')}
                      className="sr-only"
                    />
                    <span className="font-medium text-sm capitalize">
                      {type === 'program' ? '📋 Programa' : '🏋️ Treino'}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            {contentType === 'program' && (
              <div>
                <Label htmlFor="program">Programa</Label>
                <Select
                  id="program"
                  {...register('program', { required: 'Selecione um programa' })}
                  error={errors.program?.message}
                >
                  <option value="">Selecione...</option>
                  {programs.map((p) => (
                    <option key={p.id} value={p.id}>{p.title}</option>
                  ))}
                </Select>
              </div>
            )}

            {contentType === 'workout' && (
              <div>
                <Label htmlFor="workout">Treino</Label>
                <Select
                  id="workout"
                  {...register('workout', { required: 'Selecione um treino' })}
                  error={errors.workout?.message}
                >
                  <option value="">Selecione...</option>
                  {workouts.map((w) => (
                    <option key={w.id} value={w.id}>{w.title} ({w.duration_minutes} min)</option>
                  ))}
                </Select>
              </div>
            )}

            <div>
              <Label htmlFor="notes">Observações (opcional)</Label>
              <Textarea
                id="notes"
                placeholder="Notas para o aluno..."
                {...register('notes')}
              />
            </div>

            <div className="flex gap-3 pt-2">
              <Button type="button" variant="secondary" onClick={() => navigate(-1)} className="flex-1">
                Cancelar
              </Button>
              <Button type="submit" isLoading={isSubmitting} className="flex-1">
                Atribuir
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </MainLayout>
  )
}
