import { useEffect, useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { Search, Plus, Pencil, Trash2, UserPlus } from 'lucide-react'
import { MainLayout } from '../layouts/MainLayout'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Select } from '../components/ui/Select'
import { Badge } from '../components/ui/Badge'
import { Table, TableHead, TableBody, Th, Td } from '../components/ui/Table'
import { Dialog } from '../components/ui/Dialog'
import { programService } from '../services/programService'
import { isBrokenStorageUrl } from '../lib/supabase'
import type { Program } from '../types'

const LEVEL_LABELS: Record<string, string> = {
  iniciante: 'Iniciante',
  intermediario: 'Intermediário',
  avancado: 'Avançado',
  todos: 'Todos',
}

const LEVEL_COLORS: Record<string, 'success' | 'warning' | 'danger' | 'info' | 'gray'> = {
  iniciante: 'success',
  intermediario: 'warning',
  avancado: 'danger',
  todos: 'info',
}

export default function Programs() {
  const [programs, setPrograms] = useState<Program[]>([])
  const [_total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [levelFilter, setLevelFilter] = useState('')
  const [deleteId, setDeleteId] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const data = await programService.list({ search, level: levelFilter || undefined, page_size: 100 })
      setPrograms(Array.isArray(data) ? data : data.results ?? [])
      setTotal(Array.isArray(data) ? data.length : data.count ?? 0)
    } finally {
      setLoading(false)
    }
  }, [search, levelFilter])

  useEffect(() => { load() }, [load])

  const confirmDelete = async () => {
    if (!deleteId) return
    await programService.delete(deleteId)
    setDeleteId(null)
    load()
  }

  const move = async (index: number, direction: -1 | 1) => {
    const target = index + direction
    if (target < 0 || target >= programs.length) return
    const reordered = [...programs]
    const [item] = reordered.splice(index, 1)
    reordered.splice(target, 0, item)
    await Promise.all(
      reordered.map((program, position) =>
        program.order === position ? Promise.resolve() : programService.update(program.id, { order: position }),
      ),
    )
    load()
  }

  const toggleActive = async (program: Program) => {
    await programService.update(program.id, { is_active: !program.is_active })
    load()
  }

  return (
    <MainLayout title="Programas" subtitle="Gerencie os programas de treino">
      <div className="flex justify-between items-center mb-4">
        <div className="flex gap-3 flex-1 max-w-lg">
          <div className="relative flex-1">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <Input
              placeholder="Buscar programa..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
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
            <option value="todos">Todos</option>
          </Select>
        </div>
        <Link to="/programas/novo">
          <Button>
            <Plus size={16} /> Novo Programa
          </Button>
        </Link>
      </div>

      <Card padding="none">
        {loading ? (
          <div className="flex items-center justify-center h-40">
            <div className="animate-spin w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full" />
          </div>
        ) : (
          <Table>
            <TableHead>
              <tr>
                <Th>Programa</Th>
                <Th>Nível</Th>
                <Th>Duração</Th>
                <Th>Treinos</Th>
                <Th>Alunos</Th>
                <Th>Status</Th>
                <Th>Ações</Th>
              </tr>
            </TableHead>
            <TableBody>
              {programs.length === 0 && (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-gray-400">
                    Nenhum programa encontrado
                  </td>
                </tr>
              )}
              {programs.map((program, index) => (
                <tr key={program.id} className="hover:bg-gray-50 transition-colors">
                  <Td>
                    <div className="flex items-center gap-3">
                      {program.cover_image && !isBrokenStorageUrl(program.cover_image) ? (
                        <img
                          src={program.cover_image}
                          alt=""
                          className="w-10 h-10 rounded-lg object-cover flex-shrink-0 bg-gray-900"
                        />
                      ) : program.preview_video ? (
                        <video
                          src={program.preview_video}
                          muted
                          playsInline
                          preload="metadata"
                          className="w-10 h-10 rounded-lg object-cover flex-shrink-0 bg-gray-900"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-lg bg-gray-100 dark:bg-gray-800 flex-shrink-0" />
                      )}
                      <div>
                        <p className="font-medium text-gray-900">{program.title}</p>
                        <p className="text-xs text-gray-500 line-clamp-1">{program.description}</p>
                      </div>
                    </div>
                  </Td>
                  <Td>
                    <Badge variant={LEVEL_COLORS[program.level] ?? 'gray'}>
                      {LEVEL_LABELS[program.level] ?? program.level}
                    </Badge>
                  </Td>
                  <Td className="text-sm">{program.duration_weeks} sem.</Td>
                  <Td className="text-sm font-medium">{program.total_workouts}</Td>
                  <Td className="text-sm font-medium">{program.assigned_students_count}</Td>
                  <Td>
                    <Badge variant={program.is_active ? 'success' : 'gray'}>
                      {program.is_active ? 'Ativo' : 'Inativo'}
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
                        disabled={index === programs.length - 1}
                        className="text-xs font-medium text-gray-600 hover:text-primary-600 disabled:opacity-30"
                      >
                        Descer
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleActive(program)}
                        className={`text-xs font-medium hover:underline ${program.is_active ? 'text-amber-700' : 'text-green-600'}`}
                      >
                        {program.is_active ? 'Pausar' : 'Ativar'}
                      </button>
                      <Link
                        to={`/programas/${program.id}/atribuir`}
                        className="p-1.5 hover:bg-primary-50 rounded text-gray-400 hover:text-primary-600 transition-colors"
                        title="Atribuir alunos"
                      >
                        <UserPlus size={14} />
                      </Link>
                      <Link
                        to={`/programas/${program.id}/editar`}
                        className="p-1.5 hover:bg-blue-50 rounded text-gray-400 hover:text-blue-500 transition-colors"
                        title="Editar"
                      >
                        <Pencil size={14} />
                      </Link>
                      <button
                        onClick={() => setDeleteId(program.id)}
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
        )}
      </Card>

      <Dialog
        open={!!deleteId}
        onClose={() => setDeleteId(null)}
        title="Excluir Programa"
        size="sm"
      >
        <p className="text-gray-600 mb-6">
          Tem certeza que deseja excluir este programa? Esta ação não pode ser desfeita.
        </p>
        <div className="flex gap-3">
          <Button variant="secondary" onClick={() => setDeleteId(null)} className="flex-1">
            Cancelar
          </Button>
          <Button variant="danger" onClick={confirmDelete} className="flex-1">
            Excluir
          </Button>
        </div>
      </Dialog>
    </MainLayout>
  )
}
