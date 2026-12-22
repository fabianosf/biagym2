import {Invitations} from '../Invitations'
import {Coaching} from '../Coaching'
import { useEffect, useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { ArrowLeft, UserCheck, UserX, Dumbbell, ListChecks, Trash2, Copy, CheckCheck, KeyRound } from 'lucide-react'
import { MainLayout } from '../layouts/MainLayout'
import { Card, CardHeader, CardTitle } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Label } from '../components/ui/Label'
import { StatusBadge } from '../components/ui/Badge'
import { Table, TableHead, TableBody, Th, Td } from '../components/ui/Table'
import { studentService } from '../services/studentService'
import { assignmentService } from '../services/assignmentService'
import { getAxiosErrorMessage } from '../services/api'
import type { Student, StudentProgress, Assignment } from '../types'
import { format, subDays } from 'date-fns'
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from 'recharts'
import { ptBR } from 'date-fns/locale'

export default function StudentDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [student, setStudent] = useState<Student | null>(null)
  const [progress, setProgress] = useState<StudentProgress | null>(null)
  const [assignments, setAssignments] = useState<Assignment[]>([])
  const [loading, setLoading] = useState(true)
  const [revokingId, setRevokingId] = useState<string | null>(null)
  const [issuedCode, setIssuedCode] = useState<string | null>(null)
  const [issuing, setIssuing] = useState(false)
  const [codeCopied, setCodeCopied] = useState(false)
  const [codeError, setCodeError] = useState('')

  useEffect(() => {
    if (!id) return
    Promise.all([
      studentService.get(id),
      studentService.getProgress(id).catch(() => null),
      studentService.getAssignments(id).catch(() => []),
    ]).then(([s, p, a]) => {
      setStudent(s)
      setProgress(p)
      setAssignments(Array.isArray(a) ? a : a?.results ?? [])
    }).finally(() => setLoading(false))
  }, [id])

  const handleStatus = async (newStatus: 'active' | 'blocked' | 'pending') => {
    if (!id) return
    const updated = await studentService.updateStatus(id, newStatus)
    setStudent(updated)
  }

  const handleIssueCode = async () => {
    if (!id) return
    setIssuing(true)
    setCodeError('')
    try {
      const result = await studentService.issueCode(id)
      setIssuedCode(result.issued_code)
      setCodeCopied(false)
    } catch (err) {
      setCodeError(getAxiosErrorMessage(err, 'Não foi possível gerar o código.'))
    } finally {
      setIssuing(false)
    }
  }

  const copyIssuedCode = async () => {
    if (!issuedCode) return
    await navigator.clipboard.writeText(issuedCode)
    setCodeCopied(true)
    setTimeout(() => setCodeCopied(false), 2000)
  }

  const handleRevoke = async (assignmentId: string) => {
    setRevokingId(assignmentId)
    try {
      await assignmentService.revoke(assignmentId)
      setAssignments((prev) => prev.filter((a) => a.id !== assignmentId))
    } finally {
      setRevokingId(null)
    }
  }

  if (loading) {
    return (
      <MainLayout title="Detalhes do Aluno">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin w-10 h-10 border-4 border-primary-600 border-t-transparent rounded-full" />
        </div>
      </MainLayout>
    )
  }

  if (!student) {
    return (
      <MainLayout title="Aluno não encontrado">
        <p className="text-gray-500">Aluno não encontrado.</p>
      </MainLayout>
    )
  }

  const activity = Array.from({ length: 14 }, (_, i) => {
    const day = subDays(new Date(), 13 - i)
    const key = format(day, 'yyyy-MM-dd')
    return { day: format(day, 'dd/MM'), count: (progress?.finished_workouts ?? []).filter(item => format(new Date(item.completed_at), 'yyyy-MM-dd') === key).length }
  })

  const orderedAssignments = [...assignments].sort((a, b) => {
    const left = a.workout_data?.order ?? a.program_data?.order ?? Number.MAX_SAFE_INTEGER
    const right = b.workout_data?.order ?? b.program_data?.order ?? Number.MAX_SAFE_INTEGER
    return left - right
  })

  return (
    <MainLayout title="Detalhes do Aluno">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <button
          onClick={() => navigate(-1)}
          className="p-2 hover:bg-gray-100 rounded-lg transition-colors text-gray-500"
        >
          <ArrowLeft size={18} />
        </button>
        <div className="flex items-center gap-4 flex-1">
          <div className="w-14 h-14 rounded-2xl bg-primary-600 flex items-center justify-center">
            <span className="text-white text-xl font-black">
              {student.first_name?.[0]?.toUpperCase() ?? '?'}
            </span>
          </div>
          <div>
            <h2 className="text-xl font-bold text-gray-900">
              {student.first_name} {student.last_name}
            </h2>
            <p className="text-sm text-gray-500">{student.email}</p>
          </div>
          <div className="ml-2">
            <StatusBadge status={student.status} />
          </div>
        </div>
        <div className="flex gap-2 flex-wrap justify-end">
          <Button variant="secondary" size="sm" onClick={handleIssueCode} isLoading={issuing}>
            <KeyRound size={14} /> Novo código
          </Button>
          <Link to={`/alunos/${id}/atribuir`}>
            <Button variant="secondary" size="sm">
              <ListChecks size={14} /> Atribuir Conteúdo
            </Button>
          </Link>
          {student.status !== 'active' && (
            <Button size="sm" onClick={() => handleStatus('active')}>
              <UserCheck size={14} /> Ativar
            </Button>
          )}
          {student.status === 'active' && (
            <Button variant="danger" size="sm" onClick={() => handleStatus('blocked')}>
              <UserX size={14} /> Bloquear
            </Button>
          )}
        </div>
      </div>

      <Invitations key={student.id} id={student.id} blocked={student.status === 'blocked'}
        onGrant={() => setStudent({...student, status:'active'})} />
      {(issuedCode || codeError) && (
        <Card className="mb-6">
          <CardHeader><CardTitle>Código da aluna</CardTitle></CardHeader>
          {codeError && <p className="text-sm text-red-600">{codeError}</p>}
          {issuedCode && (
            <>
              <p className="text-sm text-gray-600">
                Entregue este código. O anterior deixa de entrar. Com ele ela cria a senha.
              </p>
              <p className="mt-4 text-3xl font-extrabold tracking-widest text-gray-900">{issuedCode}</p>
              <Button type="button" variant="secondary" className="mt-4" onClick={copyIssuedCode}>
                {codeCopied ? <CheckCheck size={16} /> : <Copy size={16} />}
                {codeCopied ? 'Copiado' : 'Copiar código'}
              </Button>
            </>
          )}
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Info */}
        <Card>
          <PersonalInfo student={student} onSaved={setStudent} />
        </Card>

        {/* Progress */}
        <Card>
          <CardHeader><CardTitle>Progresso</CardTitle></CardHeader>
          <div className="grid grid-cols-2 gap-3">
            <ProgressStat
              label="Streak Atual"
              value={`${progress?.current_streak ?? student.current_streak} dias`}
              icon="🔥"
            />
            <ProgressStat
              label="Maior Streak"
              value={`${progress?.longest_streak ?? student.longest_streak} dias`}
              icon="🏆"
            />
            <ProgressStat
              label="Treinos Concluídos"
              value={progress?.total_workouts_completed ?? 0}
              icon="✅"
            />
            <ProgressStat
              label="Taxa de Conclusão"
              value={`${progress?.completion_rate ?? 0}%`}
              icon="📈"
            />
          </div>
          {progress && <div className="mt-5">
            <h3 className="text-sm font-semibold mb-2">Atividade registrada nos últimos 14 dias</h3>
            <ResponsiveContainer width="100%" height={160}>
              <BarChart data={activity}>
                <XAxis dataKey="day" tick={{ fontSize: 10 }} />
                <YAxis allowDecimals={false} width={24} />
                <Tooltip formatter={(value) => [value, 'Treinos']} />
                <Bar dataKey="count" fill="#E91E8C" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
            <p className="text-xs text-gray-500">Baseado no histórico retornado pela API.</p>
          </div>}
          {progress && (progress.finished_workouts ?? []).length === 0 && (
            <p className="text-sm text-gray-400 mt-4">Ela ainda não finalizou treino.</p>
          )}
          {progress && (progress.finished_workouts ?? []).length > 0 && (
            <ul className="mt-4 space-y-2 border-t border-gray-100 dark:border-gray-800 pt-3">
              {(progress.finished_workouts ?? []).map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-3 text-sm">
                  <span className="font-medium text-gray-900 dark:text-gray-100 truncate">{item.workout_title}</span>
                  <span className="text-gray-500 dark:text-gray-400 whitespace-nowrap">
                    {format(new Date(item.completed_at), "dd MMM yyyy HH:mm", { locale: ptBR })}
                    {' · '}
                    {formatDuration(item.duration_seconds)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        {/* Stats summary */}
        <Card>
          <CardHeader><CardTitle>Conteúdo Atribuído</CardTitle></CardHeader>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 bg-purple-50 rounded-xl">
              <div className="flex items-center gap-2">
                <ListChecks size={16} className="text-purple-500" />
                <span className="text-sm font-medium text-gray-700">Programas</span>
              </div>
              <span className="font-bold text-gray-900">
                {assignments.filter((a) => a.program).length}
              </span>
            </div>
            <div className="flex items-center justify-between p-3 bg-blue-50 rounded-xl">
              <div className="flex items-center gap-2">
                <Dumbbell size={16} className="text-blue-500" />
                <span className="text-sm font-medium text-gray-700">Treinos Avulsos</span>
              </div>
              <span className="font-bold text-gray-900">
                {assignments.filter((a) => a.workout && !a.program).length}
              </span>
            </div>
          </div>
        </Card>
      </div>

      <Coaching key={student.id} student={student.id} phone={student.phone}/>
      {/* Assignments table */}
      <Card className="mt-6" padding="none">
        <div className="p-4 border-b border-gray-100">
          <CardTitle>Atribuições</CardTitle>
        </div>
        <Table>
          <TableHead>
            <tr>
              <Th>Conteúdo</Th>
              <Th>Tipo</Th>
              <Th>Status</Th>
              <Th>Atribuído em</Th>
              <Th>Ações</Th>
            </tr>
          </TableHead>
          <TableBody>
            {orderedAssignments.length === 0 && (
              <tr>
                <td colSpan={5} className="text-center py-10 text-gray-400">
                  Nenhuma atribuição encontrada
                </td>
              </tr>
            )}
            {orderedAssignments.map((a) => {
              const title = a.workout_data?.title || a.program_data?.title || a.workout_title || a.program_title || '—'
              const image = a.workout_data?.thumbnail_url || a.program_data?.cover_image || a.program_data?.thumbnail_url
              const video = a.workout_data?.video_url
              return (
              <tr key={a.id} className="hover:bg-gray-50">
                <Td>
                  <div className="flex items-center gap-3">
                    <AssignmentThumb image={image} video={video} />
                    <div>
                      <p className="font-medium text-gray-900">{title}</p>
                      {a.notes && <p className="text-xs text-gray-500 mt-0.5">{a.notes}</p>}
                    </div>
                  </div>
                </Td>
                <Td>
                  {a.program ? (
                    <span className="text-xs text-purple-600 font-medium">Programa</span>
                  ) : (
                    <span className="text-xs text-blue-600 font-medium">Treino</span>
                  )}
                </Td>
                <Td><StatusBadge status={a.status} /></Td>
                <Td className="text-xs text-gray-500">
                  {format(new Date(a.created_at), "dd MMM yyyy", { locale: ptBR })}
                </Td>
                <Td>
                  <button
                    onClick={() => handleRevoke(a.id)}
                    disabled={revokingId === a.id}
                    className="p-1.5 hover:bg-red-50 rounded text-gray-400 hover:text-red-500 transition-colors disabled:opacity-40"
                    title="Revogar atribuição"
                  >
                    {revokingId === a.id
                      ? <div className="w-3.5 h-3.5 border-2 border-red-400 border-t-transparent rounded-full animate-spin" />
                      : <Trash2 size={14} />
                    }
                  </button>
                </Td>
              </tr>
              )
            })}
          </TableBody>
        </Table>
      </Card>
    </MainLayout>
  )
}

function AssignmentThumb({ image, video }: { image?: string; video?: string }) {
  if (image) {
    return <img src={image} alt="" className="w-16 h-12 rounded-lg object-cover bg-gray-900 flex-shrink-0" />
  }
  if (video) {
    return (
      <video
        src={video}
        muted
        playsInline
        preload="metadata"
        className="w-16 h-12 rounded-lg object-cover bg-gray-900 flex-shrink-0"
      />
    )
  }
  return <div className="w-16 h-12 rounded-lg bg-gray-100 flex-shrink-0" />
}

function profileDraft(student: Student) {
  return {
    name: `${student.first_name} ${student.last_name}`.trim(),
    email: student.email,
    phone: student.phone ?? '',
    birth_date: student.birth_date?.slice(0, 10) ?? '',
    fitness_goal: student.fitness_goal ?? '',
    weight: student.weight != null ? String(student.weight) : '',
    height: student.height != null ? String(student.height) : '',
  }
}

function PersonalInfo({ student, onSaved }: { student: Student; onSaved: (student: Student) => void }) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(() => profileDraft(student))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const open = () => {
    setDraft(profileDraft(student))
    setError('')
    setEditing(true)
  }

  const save = async () => {
    const name = draft.name.trim()
    const email = draft.email.trim()
    if (!name) {
      setError('Informe o nome.')
      return
    }
    if (!email) {
      setError('Informe o e-mail.')
      return
    }
    const weight = draft.weight.trim() ? Number(draft.weight.replace(',', '.')) : null
    const height = draft.height.trim() ? Number(draft.height.replace(',', '.')) : null
    if (weight != null && !(weight > 0)) {
      setError('O peso precisa ser maior que zero.')
      return
    }
    if (height != null && !(height > 0)) {
      setError('A altura precisa ser maior que zero.')
      return
    }
    setSaving(true)
    setError('')
    try {
      const updated = await studentService.update(student.id, {
        name,
        email,
        phone: draft.phone.trim() || null,
        birth_date: draft.birth_date || null,
        fitness_goal: draft.fitness_goal.trim() || null,
        weight,
        height,
      })
      onSaved(updated)
      setEditing(false)
    } catch (err) {
      setError(getAxiosErrorMessage(err, 'Não foi possível salvar.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <CardHeader>
        <CardTitle>Informações Pessoais</CardTitle>
        {!editing && (
          <Button type="button" variant="secondary" size="sm" onClick={open}>Editar</Button>
        )}
      </CardHeader>
      {editing ? (
        <div className="space-y-3">
          <Field label="Nome" value={draft.name} onChange={(name) => setDraft({ ...draft, name })} />
          <Field label="E-mail" type="email" value={draft.email} onChange={(email) => setDraft({ ...draft, email })} />
          <Field label="Telefone" value={draft.phone} onChange={(phone) => setDraft({ ...draft, phone })} />
          <Field label="Nascimento" type="date" value={draft.birth_date} onChange={(birth_date) => setDraft({ ...draft, birth_date })} />
          <Field label="Objetivo" value={draft.fitness_goal} onChange={(fitness_goal) => setDraft({ ...draft, fitness_goal })} />
          <Field label="Peso (kg)" inputMode="decimal" value={draft.weight} onChange={(weight) => setDraft({ ...draft, weight })} />
          <Field label="Altura (cm)" inputMode="decimal" value={draft.height} onChange={(height) => setDraft({ ...draft, height })} />
          <InfoRow label="Cadastro" value={format(new Date(student.created_at), 'dd MMM yyyy', { locale: ptBR })} />
          {error && <p className="text-sm text-red-500">{error}</p>}
          <div className="flex gap-2">
            <Button type="button" className="flex-1" onClick={save} isLoading={saving}>Salvar</Button>
            <Button type="button" variant="secondary" className="flex-1" onClick={() => setEditing(false)} disabled={saving}>Cancelar</Button>
          </div>
        </div>
      ) : (
        <dl className="space-y-3 text-sm">
          <InfoRow label="E-mail" value={student.email} />
          <InfoRow label="Telefone" value={student.phone ?? '—'} />
          <InfoRow label="Nascimento" value={student.birth_date ? format(new Date(student.birth_date.slice(0, 10) + 'T12:00:00'), 'dd/MM/yyyy') : '—'} />
          <InfoRow label="Objetivo" value={student.fitness_goal ?? '—'} />
          <InfoRow label="Peso" value={student.weight ? `${student.weight} kg` : '—'} />
          <InfoRow label="Altura" value={student.height ? `${student.height} cm` : '—'} />
          <InfoRow label="Cadastro" value={format(new Date(student.created_at), 'dd MMM yyyy', { locale: ptBR })} />
        </dl>
      )}
    </>
  )
}

function Field({ label, value, onChange, type = 'text', inputMode }: { label: string; value: string; onChange: (value: string) => void; type?: string; inputMode?: 'decimal' }) {
  return (
    <div>
      <Label>{label}</Label>
      <Input type={type} inputMode={inputMode} value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  )
}

function InfoRow({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="flex justify-between">
      <dt className="text-gray-500">{label}</dt>
      <dd className="font-medium text-gray-900 text-right">{value}</dd>
    </div>
  )
}

function formatDuration(seconds: number) {
  const minutes = Math.round(seconds / 60)
  return minutes >= 1 ? `${minutes} min` : `${seconds} s`
}

function ProgressStat({ label, value, icon }: { label: string; value: string | number; icon: string }) {
  return (
    <div className="bg-gray-50 rounded-xl p-3 text-center">
      <p className="text-2xl mb-1">{icon}</p>
      <p className="text-lg font-black text-gray-900">{value}</p>
      <p className="text-xs text-gray-500 leading-tight">{label}</p>
    </div>
  )
}
