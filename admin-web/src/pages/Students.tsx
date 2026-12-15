import { useEffect, useState, useCallback } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Search, ChevronLeft, ChevronRight, UserPlus } from 'lucide-react'
import { MainLayout } from '../layouts/MainLayout'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Select } from '../components/ui/Select'
import { Table, TableHead, TableBody, Th, Td } from '../components/ui/Table'
import { StatusBadge } from '../components/ui/Badge'
import { studentService } from '../services/studentService'
import { getAxiosErrorMessage } from '../services/api'
import { useToast } from '../lib/toast'
import type { Student } from '../types'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'

const STATUS_VALUES = new Set(['active', 'pending', 'blocked'])

export default function Students() {
  const toast = useToast()
  const [params, setParams] = useSearchParams()
  const rawStatus = params.get('status') ?? ''
  const statusFilter = STATUS_VALUES.has(rawStatus) ? rawStatus : ''
  const [students, setStudents] = useState<Student[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)

  const setStatusFilter = (value: string) => {
    const next = new URLSearchParams(params)
    if (value) next.set('status', value)
    else next.delete('status')
    setParams(next)
    setPage(1)
  }

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const data = await studentService.list({ search, status: statusFilter || undefined, page })
      setStudents(Array.isArray(data) ? data : data.results ?? [])
      setTotal(Array.isArray(data) ? data.length : data.count ?? 0)
    } catch (err: unknown) {
      toast.error(getAxiosErrorMessage(err, 'Não foi possível carregar as alunas.'))
    } finally {
      setLoading(false)
    }
  }, [search, statusFilter, page])

  useEffect(() => { load() }, [load])

  const handleStatus = async (id: string, newStatus: 'active' | 'blocked') => {
    try {
      await studentService.updateStatus(id, newStatus)
      load()
    } catch (err: unknown) {
      toast.error(getAxiosErrorMessage(err, 'Não foi possível atualizar o status.'))
    }
  }

  const perPage = 20
  const totalPages = Math.ceil(total / perPage)

  return (
    <MainLayout title="Alunas" subtitle="Crie a conta e entregue o código de acesso">
      <div className="flex justify-end mb-4">
        <Link to="/alunos/nova">
          <Button>
            <UserPlus size={16} />
            Nova aluna
          </Button>
        </Link>
      </div>
      <Card padding="none">
        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3 p-4 border-b border-gray-100">
          <div className="relative flex-1">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <Input
              placeholder="Buscar por nome ou e-mail..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1) }}
              className="pl-9"
            />
          </div>
          <Select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}
            className="sm:w-44"
          >
            <option value="">Todos os status</option>
            <option value="active">Ativos</option>
            <option value="pending">Pendentes</option>
            <option value="blocked">Bloqueados</option>
          </Select>
          <div className="text-sm text-gray-500 flex items-center whitespace-nowrap">
            {total} aluna{total !== 1 ? 's' : ''}
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center h-40">
            <div className="animate-spin w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full" />
          </div>
        ) : (
          <>
          <div className="sm:hidden divide-y divide-gray-100">
            {students.length === 0 && (
              <p className="text-center py-12 text-gray-400">Nenhuma aluna encontrada</p>
            )}
            {students.map((student) => (
              <div key={student.id} className="p-4 space-y-2">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-primary-600 flex items-center justify-center flex-shrink-0">
                    <span className="text-white text-xs font-bold">{student.first_name?.[0]?.toUpperCase() ?? '?'}</span>
                  </div>
                  <div className="min-w-0">
                    <p className="font-medium text-gray-900 truncate">{student.first_name} {student.last_name}</p>
                    <p className="text-xs text-gray-500 truncate">{student.email}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <StatusBadge status={student.status} />
                  <span className="text-xs text-gray-600 dark:text-gray-300">{student.current_streak} {student.current_streak === 1 ? 'dia' : 'dias'}</span>
                </div>
                <div className="flex items-center gap-3">
                  <Link to={`/alunos/${student.id}`} className="text-xs font-medium text-primary-600 hover:underline">Ver</Link>
                  {student.status !== 'active' && (
                    <button type="button" onClick={() => handleStatus(student.id, 'active')} className="text-xs font-medium text-green-600 hover:underline">Ativar</button>
                  )}
                  {student.status !== 'blocked' && (
                    <button type="button" onClick={() => handleStatus(student.id, 'blocked')} className="text-xs font-medium text-red-600 hover:underline">Bloquear</button>
                  )}
                </div>
              </div>
            ))}
          </div>
          <div className="hidden sm:block overflow-x-auto">
          <Table>
            <TableHead>
              <tr>
                <Th>Aluna</Th>
                <Th>Status</Th>
                <Th>Sequência</Th>
                <Th>Cadastro</Th>
                <Th>Ações</Th>
              </tr>
            </TableHead>
            <TableBody>
              {students.length === 0 && (
                <tr>
                  <td colSpan={5} className="text-center py-12 text-gray-400">
                    Nenhuma aluna encontrada
                  </td>
                </tr>
              )}
              {students.map((student) => (
                <tr key={student.id} className="hover:bg-gray-50 transition-colors">
                  <Td>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-primary-600 flex items-center justify-center flex-shrink-0">
                        <span className="text-white text-xs font-bold">
                          {student.first_name?.[0]?.toUpperCase() ?? '?'}
                        </span>
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">
                          {student.first_name} {student.last_name}
                        </p>
                        <p className="text-xs text-gray-500">{student.email}</p>
                      </div>
                    </div>
                  </Td>
                  <Td><StatusBadge status={student.status} /></Td>
                  <Td>
                    <span className="text-sm font-medium text-gray-600 dark:text-gray-300">
                      {student.current_streak} {student.current_streak === 1 ? 'dia' : 'dias'}
                    </span>
                  </Td>
                  <Td className="text-xs text-gray-500">
                    {format(new Date(student.created_at), "dd MMM yyyy", { locale: ptBR })}
                  </Td>
                  <Td>
                    <div className="flex items-center gap-2">
                      <Link
                        to={`/alunos/${student.id}`}
                        className="text-xs font-medium text-primary-600 hover:underline"
                      >
                        Ver
                      </Link>
                      {student.status !== 'active' && (
                        <button
                          onClick={() => handleStatus(student.id, 'active')}
                          className="text-xs font-medium text-green-600 hover:underline"
                        >
                          Ativar
                        </button>
                      )}
                      {student.status !== 'blocked' && (
                        <button
                          onClick={() => handleStatus(student.id, 'blocked')}
                          className="text-xs font-medium text-red-600 hover:underline"
                        >
                          Bloquear
                        </button>
                      )}
                    </div>
                  </Td>
                </tr>
              ))}
            </TableBody>
          </Table>
          </div>
          </>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100">
            <p className="text-sm text-gray-500">
              Página {page} de {totalPages}
            </p>
            <div className="flex gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
              >
                <ChevronLeft size={14} />
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
              >
                <ChevronRight size={14} />
              </Button>
            </div>
          </div>
        )}
      </Card>
    </MainLayout>
  )
}
