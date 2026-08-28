import { useEffect, useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Copy, CheckCheck, Ban, Filter } from 'lucide-react'
import { MainLayout } from '../layouts/MainLayout'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Select } from '../components/ui/Select'
import { Badge } from '../components/ui/Badge'
import { Table, TableHead, TableBody, Th, Td } from '../components/ui/Table'
import { Dialog } from '../components/ui/Dialog'
import { accessCodeService } from '../services/accessCodeService'
import type { AccessCode } from '../types'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'

export default function AccessCodes() {
  const [codes, setCodes] = useState<AccessCode[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<'all' | 'used' | 'available'>('all')
  const [invalidateId, setInvalidateId] = useState<string | null>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const params = filter === 'used' ? { is_used: true } : filter === 'available' ? { is_used: false } : {}
      const data = await accessCodeService.list(params)
      setCodes(Array.isArray(data) ? data : data.results ?? [])
      setTotal(Array.isArray(data) ? data.length : data.count ?? 0)
    } finally {
      setLoading(false)
    }
  }, [filter])

  useEffect(() => { load() }, [load])

  const copyCode = async (code: string, id: string) => {
    await navigator.clipboard.writeText(code)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  const confirmInvalidate = async () => {
    if (!invalidateId) return
    await accessCodeService.invalidate(invalidateId)
    setInvalidateId(null)
    load()
  }

  const usedCount = codes.filter((c) => c.is_used).length
  const availableCount = codes.filter((c) => !c.is_used).length

  return (
    <MainLayout title="Códigos de Acesso" subtitle="Gerencie os códigos de acesso dos alunos">
      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <Card>
          <div className="text-center">
            <p className="text-2xl font-black text-gray-900">{total}</p>
            <p className="text-sm text-gray-500 mt-1">Total de Códigos</p>
          </div>
        </Card>
        <Card>
          <div className="text-center">
            <p className="text-2xl font-black text-green-600">{availableCount}</p>
            <p className="text-sm text-gray-500 mt-1">Disponíveis</p>
          </div>
        </Card>
        <Card>
          <div className="text-center">
            <p className="text-2xl font-black text-gray-400">{usedCount}</p>
            <p className="text-sm text-gray-500 mt-1">Utilizados</p>
          </div>
        </Card>
      </div>

      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Filter size={16} className="text-gray-400" />
          <Select
            value={filter}
            onChange={(e) => setFilter(e.target.value as 'all' | 'used' | 'available')}
            className="w-44"
          >
            <option value="all">Todos os códigos</option>
            <option value="available">Disponíveis</option>
            <option value="used">Utilizados</option>
          </Select>
        </div>
        <Link to="/access-codes/generate">
          <Button>
            <Plus size={16} /> Gerar Códigos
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
                <Th>Código</Th>
                <Th>Status</Th>
                <Th>Aluno</Th>
                <Th>Criado em</Th>
                <Th>Usado em</Th>
                <Th>Expira em</Th>
                <Th>Ações</Th>
              </tr>
            </TableHead>
            <TableBody>
              {codes.length === 0 && (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-gray-400">
                    Nenhum código encontrado
                  </td>
                </tr>
              )}
              {codes.map((code) => (
                <tr key={code.id} className="hover:bg-gray-50 transition-colors">
                  <Td>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-gray-900 tracking-widest">
                        {code.code}
                      </span>
                      <button
                        onClick={() => copyCode(code.code, code.id)}
                        className="p-1 hover:bg-gray-100 rounded text-gray-400 hover:text-gray-600 transition-colors"
                        title="Copiar"
                      >
                        {copiedId === code.id ? (
                          <CheckCheck size={14} className="text-green-500" />
                        ) : (
                          <Copy size={14} />
                        )}
                      </button>
                    </div>
                  </Td>
                  <Td>
                    <Badge variant={code.is_used ? 'gray' : 'success'}>
                      {code.is_used ? 'Utilizado' : 'Disponível'}
                    </Badge>
                  </Td>
                  <Td>
                    <span className="text-sm text-gray-600">{code.user_email ?? '—'}</span>
                  </Td>
                  <Td className="text-xs text-gray-500">
                    {format(new Date(code.created_at), "dd/MM/yyyy", { locale: ptBR })}
                  </Td>
                  <Td className="text-xs text-gray-500">
                    {code.used_at ? format(new Date(code.used_at), "dd/MM/yyyy", { locale: ptBR }) : '—'}
                  </Td>
                  <Td className="text-xs text-gray-500">
                    {code.expires_at ? format(new Date(code.expires_at), "dd/MM/yyyy", { locale: ptBR }) : '—'}
                  </Td>
                  <Td>
                    {!code.is_used && (
                      <button
                        onClick={() => setInvalidateId(code.id)}
                        className="p-1.5 hover:bg-red-50 rounded text-gray-400 hover:text-red-500 transition-colors"
                        title="Invalidar"
                      >
                        <Ban size={14} />
                      </button>
                    )}
                  </Td>
                </tr>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>

      <Dialog
        open={!!invalidateId}
        onClose={() => setInvalidateId(null)}
        title="Invalidar Código"
        size="sm"
      >
        <p className="text-gray-600 mb-6">
          Tem certeza que deseja invalidar este código? O aluno não poderá mais utilizá-lo.
        </p>
        <div className="flex gap-3">
          <Button variant="secondary" onClick={() => setInvalidateId(null)} className="flex-1">Cancelar</Button>
          <Button variant="danger" onClick={confirmInvalidate} className="flex-1">Invalidar</Button>
        </div>
      </Dialog>
    </MainLayout>
  )
}
