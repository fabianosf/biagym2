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
import { getAxiosErrorMessage } from '../services/api'
import { useToast } from '../lib/toast'
import type { AccessCode } from '../types'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'

type CodeState = 'used' | 'expired' | 'available'

function codeState(code: AccessCode): CodeState {
  if (code.is_used) return 'used'
  if (code.expires_at && new Date(code.expires_at).getTime() < Date.now()) return 'expired'
  return 'available'
}

function expiryLabel(code: AccessCode) {
  if (!code.expires_at) return 'Não expira'
  return format(new Date(code.expires_at), 'dd/MM/yyyy', { locale: ptBR })
}

const stateLabel: Record<CodeState, string> = {
  used: 'Usado',
  expired: 'Expirado',
  available: 'Disponível',
}

const stateBadge: Record<CodeState, 'gray' | 'danger' | 'success'> = {
  used: 'gray',
  expired: 'danger',
  available: 'success',
}

export default function AccessCodes() {
  const toast = useToast()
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
    } catch (err: unknown) {
      toast.error(getAxiosErrorMessage(err, 'Não foi possível carregar os códigos.'))
    } finally {
      setLoading(false)
    }
  }, [filter])

  useEffect(() => { load() }, [load])

  const copyCode = async (code: string, id: string) => {
    try {
      await navigator.clipboard.writeText(code)
      setCopiedId(id)
      setTimeout(() => setCopiedId(null), 2000)
    } catch (err: unknown) {
      toast.error(getAxiosErrorMessage(err, 'Não foi possível copiar o código.'))
    }
  }

  const confirmInvalidate = async () => {
    if (!invalidateId) return
    try {
      await accessCodeService.invalidate(invalidateId)
      setInvalidateId(null)
      load()
    } catch (err: unknown) {
      toast.error(getAxiosErrorMessage(err, 'Não foi possível invalidar o código.'))
    }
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
        <Link to="/codigos/gerar">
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
        ) : codes.length === 0 ? (
          <p className="text-center py-12 text-gray-400">Nenhum código encontrado</p>
        ) : (
          <>
            <div className="sm:hidden divide-y divide-gray-100">
              {codes.map((code) => {
                const state = codeState(code)
                return (
                  <div key={code.id} className="p-4 space-y-2">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-mono font-bold text-gray-900 tracking-widest truncate">{code.code}</span>
                        <button type="button" onClick={() => copyCode(code.code, code.id)} className="p-1 text-gray-400" title="Copiar">
                          {copiedId === code.id ? <CheckCheck size={14} className="text-green-500" /> : <Copy size={14} />}
                        </button>
                      </div>
                      <Badge variant={stateBadge[state]}>{stateLabel[state]}</Badge>
                    </div>
                    <p className="text-xs text-gray-500">Criado em {format(new Date(code.created_at), 'dd/MM/yyyy', { locale: ptBR })}</p>
                    <p className="text-xs text-gray-500">Usado em {code.used_at ? format(new Date(code.used_at), 'dd/MM/yyyy', { locale: ptBR }) : '—'}</p>
                    <p className="text-xs text-gray-500">Expira em {expiryLabel(code)}</p>
                    <CodeAction code={code} state={state} onInvalidate={setInvalidateId} />
                  </div>
                )
              })}
            </div>
            <div className="hidden sm:block">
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
                  {codes.map((code) => {
                    const state = codeState(code)
                    return (
                      <tr key={code.id} className="hover:bg-gray-50 transition-colors">
                        <Td>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-gray-900 tracking-widest">{code.code}</span>
                            <button type="button" onClick={() => copyCode(code.code, code.id)} className="p-1 hover:bg-gray-100 rounded text-gray-400 hover:text-gray-600 transition-colors" title="Copiar">
                              {copiedId === code.id ? <CheckCheck size={14} className="text-green-500" /> : <Copy size={14} />}
                            </button>
                          </div>
                        </Td>
                        <Td>
                          <Badge variant={stateBadge[state]}>{stateLabel[state]}</Badge>
                        </Td>
                        <Td>
                          <span className="text-sm text-gray-600">{code.user_email ?? '—'}</span>
                        </Td>
                        <Td className="text-xs text-gray-500">{format(new Date(code.created_at), 'dd/MM/yyyy', { locale: ptBR })}</Td>
                        <Td className="text-xs text-gray-500">{code.used_at ? format(new Date(code.used_at), 'dd/MM/yyyy', { locale: ptBR }) : '—'}</Td>
                        <Td className="text-xs text-gray-500">{expiryLabel(code)}</Td>
                        <Td>
                          <CodeAction code={code} state={state} onInvalidate={setInvalidateId} />
                        </Td>
                      </tr>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          </>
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

function CodeAction({ code, state, onInvalidate }: { code: AccessCode; state: CodeState; onInvalidate: (id: string) => void }) {
  if (state === 'used' && code.user) {
    return <Link to={`/alunos/${code.user}`} className="text-sm font-semibold text-primary-600">Ver aluna</Link>
  }
  if (state === 'used') return <span className="text-sm text-gray-500">Usado</span>
  if (state === 'expired') {
    return <Link to="/codigos/gerar" className="text-sm font-semibold text-primary-600">Gerar novo</Link>
  }
  return (
    <button type="button" onClick={() => onInvalidate(code.id)} className="inline-flex items-center gap-1 text-sm font-semibold text-red-500">
      <Ban size={14} /> Invalidar
    </button>
  )
}
