import {muscles} from '../muscles'
import { useEffect, useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { Search, Plus, Pencil, Trash2, Clock, Flame, UserPlus } from 'lucide-react'
import { MainLayout } from '../layouts/MainLayout'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Select } from '../components/ui/Select'
import { Badge } from '../components/ui/Badge'
import { Table, TableHead, TableBody, Th, Td } from '../components/ui/Table'
import { Dialog } from '../components/ui/Dialog'
import { workoutService } from '../services/workoutService'
import { getAxiosErrorMessage } from '../services/api'
import { useToast } from '../lib/toast'
import { isBrokenStorageUrl } from '../lib/supabase'
import type { Workout } from '../types'

const LEVEL_LABELS: Record<string, string> = {
  iniciante: 'Iniciante',
  intermediario: 'Intermediário',
  avancado: 'Avançado',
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

function WorkoutMediaThumb({
  thumbnailUrl,
  videoUrl,
  sizeClass = 'w-10 h-10',
}: {
  thumbnailUrl?: string | null
  videoUrl?: string | null
  sizeClass?: string
}) {
  const thumb = thumbnailUrl && !isBrokenStorageUrl(thumbnailUrl) ? thumbnailUrl : null
  const video = videoUrl && !isBrokenStorageUrl(videoUrl) ? videoUrl : null
  const frame = video ? (video.includes('#') ? video : `${video}#t=0.5`) : null
  const box = `${sizeClass} rounded-lg object-cover flex-shrink-0 bg-gray-900`

  if (thumb) {
    return <img src={thumb} alt="" className={box} />
  }
  if (frame) {
    return (
      <video
        src={frame}
        muted
        playsInline
        preload="metadata"
        onLoadedMetadata={(event) => {
          event.currentTarget.currentTime = 0.5
        }}
        className={box}
      />
    )
  }
  return <div className={`${sizeClass} rounded-lg bg-gray-100 flex-shrink-0`} />
}

export default function Workouts() {
  const toast = useToast()
  const [workouts, setWorkouts] = useState<Workout[]>([])
  const [_total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [levelFilter, setLevelFilter] = useState('')
  const [muscle,setMuscle]=useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [deleteId, setDeleteId] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const data = await workoutService.list({
        search,
        level: levelFilter || undefined,
        muscle: muscle || undefined,
        type: typeFilter || undefined,
        page_size: 100,
      })
      setWorkouts(Array.isArray(data) ? data : data.results ?? [])
      setTotal(Array.isArray(data) ? data.length : data.count ?? 0)
    } catch (err: unknown) {
      toast.error(getAxiosErrorMessage(err, 'Não foi possível carregar os treinos.'))
    } finally {
      setLoading(false)
    }
  }, [search, levelFilter, typeFilter, muscle])

  useEffect(() => { load() }, [load])

  const confirmDelete = async () => {
    if (!deleteId) return
    try {
      await workoutService.delete(deleteId)
      setDeleteId(null)
      load()
    } catch (err: unknown) {
      toast.error(getAxiosErrorMessage(err, 'Não foi possível excluir o treino.'))
    }
  }

  const move = async (index: number, direction: -1 | 1) => {
    const target = index + direction
    if (target < 0 || target >= workouts.length) return
    const reordered = [...workouts]
    const [item] = reordered.splice(index, 1)
    reordered.splice(target, 0, item)
    try {
      await Promise.all(
        reordered.map((workout, position) =>
          workout.order === position ? Promise.resolve() : workoutService.update(workout.id, { order: position }),
        ),
      )
      load()
    } catch (err: unknown) {
      toast.error(getAxiosErrorMessage(err, 'Não foi possível reordenar os treinos.'))
    }
  }

  const toggleActive = async (workout: Workout) => {
    await workoutService.update(workout.id, { is_active: !workout.is_active })
    load()
  }

  return (
    <MainLayout title="Treinos" subtitle="Gerencie todos os treinos">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4">
        <div className="flex gap-3 flex-wrap flex-1">
          <div className="relative">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <Input
              placeholder="Buscar treino..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 w-56"
            />
          </div>
          <Select
            value={levelFilter}
            onChange={(e) => setLevelFilter(e.target.value)}
            className="w-40"
          >
            <option value="">Todos os níveis</option>
            <option value="iniciante">Iniciante</option>
            <option value="intermediario">Intermediário</option>
            <option value="avancado">Avançado</option>
          </Select>
          <Select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="w-40"
          >
            <option value="">Todos os tipos</option>
            {Object.entries(TYPE_LABELS).map(([val, label]) => (
              <option key={val} value={val}>{label}</option>
            ))}
          </Select>
        </div>
        <Select className="w-40" aria-label="Grupo muscular" value={muscle} onChange={e=>setMuscle(e.target.value)}><option value="">Todos os grupos</option>{muscles.map(m=><option key={m}>{m}</option>)}</Select>
        <Link to="/treinos/novo">
          <Button>
            <Plus size={16} /> Novo Treino
          </Button>
        </Link>
      </div>

      <Card padding="none">
        {loading ? (
          <div className="flex items-center justify-center h-40">
            <div className="animate-spin w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full" />
          </div>
        ) : (
          <>
          <div className="sm:hidden divide-y divide-gray-100">
            {workouts.length === 0 && (
              <p className="text-center py-12 text-gray-400">Nenhum treino encontrado</p>
            )}
            {workouts.map((workout, index) => (
              <div key={workout.id} className="p-4 space-y-2">
                <div className="flex gap-3">
                  <WorkoutMediaThumb
                    thumbnailUrl={workout.thumbnail_url}
                    videoUrl={workout.video_url}
                    sizeClass="w-14 h-14"
                  />
                  <div className="min-w-0">
                    <p className="font-medium text-gray-900 truncate">{workout.title}</p>
                    <p className="text-xs text-gray-500">{workout.muscle && workout.muscle+" · "}{TYPE_LABELS[workout.type] ?? workout.type} · {LEVEL_LABELS[workout.level] ?? workout.level}</p>
                    <p className="text-xs text-gray-500">{workout.duration_minutes} min</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 flex-wrap text-xs font-medium">
                  <Link to={`/treinos/${workout.id}/atribuir`} className="text-primary-600 hover:underline">Atribuir</Link>
                  <Link to={`/treinos/${workout.id}/editar`} className="text-blue-600 hover:underline">Editar</Link>
                  <button type="button" onClick={() => toggleActive(workout)} className={workout.is_active ? 'text-amber-700' : 'text-green-600'}>
                    {workout.is_active ? 'Pausar' : 'Ativar'}
                  </button>
                  <button type="button" onClick={() => setDeleteId(workout.id)} className="text-red-600">Excluir</button>
                  <button type="button" onClick={() => move(index, -1)} disabled={index === 0} className="text-gray-600 disabled:opacity-30">Subir</button>
                  <button type="button" onClick={() => move(index, 1)} disabled={index === workouts.length - 1} className="text-gray-600 disabled:opacity-30">Descer</button>
                </div>
              </div>
            ))}
          </div>
          <div className="hidden sm:block overflow-x-auto">
          <Table className="min-w-[48rem]">
            <TableHead>
              <tr>
                <Th>Treino</Th>
                <Th>Tipo</Th>
                <Th>Nível</Th>
                <Th>Duração</Th>
                <Th>Calorias</Th>
                <Th>Programa</Th>
                <Th>Status</Th>
                <Th>Ações</Th>
              </tr>
            </TableHead>
            <TableBody>
              {workouts.length === 0 && (
                <tr>
                  <td colSpan={8} className="text-center py-12 text-gray-400">
                    Nenhum treino encontrado
                  </td>
                </tr>
              )}
              {workouts.map((workout, index) => (
                <tr key={workout.id} className="hover:bg-gray-50 transition-colors">
                  <Td>
                    <div className="flex items-center gap-3">
                      <WorkoutMediaThumb
                        thumbnailUrl={workout.thumbnail_url}
                        videoUrl={workout.video_url}
                      />
                      <div>
                        <p className="font-medium text-gray-900 max-w-[200px] truncate">{workout.title}</p>
                        <p className="text-xs text-gray-500 max-w-[200px] truncate">{workout.description}</p>
                      </div>
                    </div>
                  </Td>
                  <Td>
                    <span className="text-xs text-gray-600 font-medium">
                      {workout.muscle && workout.muscle+" · "}{TYPE_LABELS[workout.type] ?? workout.type}
                    </span>
                  </Td>
                  <Td>
                    <Badge variant={
                      workout.level === 'iniciante' ? 'success' :
                      workout.level === 'intermediario' ? 'warning' : 'danger'
                    }>
                      {LEVEL_LABELS[workout.level] ?? workout.level}
                    </Badge>
                  </Td>
                  <Td>
                    <div className="flex items-center gap-1 text-sm text-gray-600">
                      <Clock size={13} />
                      {workout.duration_minutes} min
                    </div>
                  </Td>
                  <Td>
                    {workout.calories_estimate ? (
                      <div className="flex items-center gap-1 text-sm text-orange-500">
                        <Flame size={13} />
                        {workout.calories_estimate}
                      </div>
                    ) : (
                      <span className="text-gray-400 text-sm">—</span>
                    )}
                  </Td>
                  <Td>
                    <span className="text-xs text-gray-500 max-w-[120px] truncate block">
                      {workout.program_title ?? '—'}
                    </span>
                  </Td>
                  <Td>
                    <Badge variant={workout.is_active ? 'success' : 'gray'}>
                      {workout.is_active ? 'Ativo' : 'Inativo'}
                    </Badge>
                  </Td>
                  <Td>
                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        type="button"
                        onClick={() => move(index, -1)}
                        disabled={index === 0}
                        className="text-xs font-medium text-gray-600 hover:text-primary-600 disabled:opacity-30"
                      >
                        Subir
                      </button>
                      <button
                        type="button"
                        onClick={() => move(index, 1)}
                        disabled={index === workouts.length - 1}
                        className="text-xs font-medium text-gray-600 hover:text-primary-600 disabled:opacity-30"
                      >
                        Descer
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleActive(workout)}
                        className={`text-xs font-medium hover:underline ${workout.is_active ? 'text-amber-700' : 'text-green-600'}`}
                      >
                        {workout.is_active ? 'Pausar' : 'Ativar'}
                      </button>
                      <Link
                        to={`/treinos/${workout.id}/atribuir`}
                        className="p-1.5 hover:bg-primary-50 rounded text-gray-400 hover:text-primary-600 transition-colors"
                        title="Atribuir alunos"
                      >
                        <UserPlus size={14} />
                      </Link>
                      <Link
                        to={`/treinos/${workout.id}/editar`}
                        className="p-1.5 hover:bg-blue-50 rounded text-gray-400 hover:text-blue-500 transition-colors"
                        title="Editar"
                      >
                        <Pencil size={14} />
                      </Link>
                      <button
                        onClick={() => setDeleteId(workout.id)}
                        className="p-1.5 hover:bg-red-50 rounded text-gray-400 hover:text-red-500 transition-colors"
                        title="Excluir"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </Td>
                </tr>
              ))}
            </TableBody>
          </Table>
          </div>
          </>
        )}
      </Card>

      <Dialog
        open={!!deleteId}
        onClose={() => setDeleteId(null)}
        title="Excluir Treino"
        size="sm"
      >
        <p className="text-gray-600 mb-6">
          Tem certeza que deseja excluir este treino? Esta ação não pode ser desfeita.
        </p>
        <div className="flex gap-3">
          <Button variant="secondary" onClick={() => setDeleteId(null)} className="flex-1">Cancelar</Button>
          <Button variant="danger" onClick={confirmDelete} className="flex-1">Excluir</Button>
        </div>
      </Dialog>
    </MainLayout>
  )
}
