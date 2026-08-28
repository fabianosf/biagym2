import { useState } from 'react'
import { Users, Search } from 'lucide-react'
import { CardTitle } from './ui/Card'
import { Input } from './ui/Input'
import type { Student } from '../types'

interface StudentPickerProps {
  students: Student[]
  selectedIds: Set<string>
  onSelectionChange: (ids: Set<string>) => void
  maxHeightClass?: string
}

export function StudentPicker({
  students,
  selectedIds,
  onSelectionChange,
  maxHeightClass = 'max-h-96',
}: StudentPickerProps) {
  const [search, setSearch] = useState('')

  const filtered = students.filter((s) => {
    const q = search.toLowerCase()
    return (
      s.email.toLowerCase().includes(q) ||
      s.first_name.toLowerCase().includes(q) ||
      s.last_name.toLowerCase().includes(q)
    )
  })

  const toggle = (id: string) => {
    const next = new Set(selectedIds)
    next.has(id) ? next.delete(id) : next.add(id)
    onSelectionChange(next)
  }

  const toggleAll = () => {
    if (selectedIds.size === filtered.length && filtered.length > 0) {
      onSelectionChange(new Set())
    } else {
      onSelectionChange(new Set(filtered.map((s) => s.id)))
    }
  }

  return (
    <>
      <div className="p-4 border-b border-gray-100">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Users size={16} className="text-primary-500" />
            <CardTitle>
              Alunos
              {selectedIds.size > 0 && (
                <span className="ml-2 px-2 py-0.5 rounded-full bg-primary-100 text-primary-700 text-xs font-bold">
                  {selectedIds.size} selecionado{selectedIds.size !== 1 ? 's' : ''}
                </span>
              )}
            </CardTitle>
          </div>
          <button
            type="button"
            onClick={toggleAll}
            className="text-xs font-medium text-primary-600 hover:underline"
          >
            {selectedIds.size === filtered.length && filtered.length > 0
              ? 'Desmarcar todos'
              : 'Selecionar todos'}
          </button>
        </div>
        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <Input
            placeholder="Buscar aluno..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 text-sm"
          />
        </div>
      </div>

      <div className={`${maxHeightClass} overflow-y-auto divide-y divide-gray-50`}>
        {filtered.length === 0 && (
          <p className="text-center py-8 text-sm text-gray-400">Nenhum aluno encontrado</p>
        )}
        {filtered.map((s) => {
          const checked = selectedIds.has(s.id)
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
                onChange={() => toggle(s.id)}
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
              <span
                className={`text-xs px-1.5 py-0.5 rounded-full font-medium flex-shrink-0 ${
                  s.status === 'active'
                    ? 'bg-green-100 text-green-700'
                    : s.status === 'pending'
                    ? 'bg-yellow-100 text-yellow-700'
                    : 'bg-red-100 text-red-700'
                }`}
              >
                {s.status === 'active' ? 'Ativo' : s.status === 'pending' ? 'Pendente' : 'Bloqueado'}
              </span>
            </label>
          )
        })}
      </div>
    </>
  )
}
