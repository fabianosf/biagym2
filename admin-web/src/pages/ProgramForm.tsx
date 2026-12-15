import { useEffect, useState, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { MainLayout } from '../layouts/MainLayout'
import { Card, CardHeader, CardTitle } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Label } from '../components/ui/Label'
import { Select } from '../components/ui/Select'
import { Textarea } from '../components/ui/Textarea'
import { FileUpload } from '../components/ui/FileUpload'
import { programService } from '../services/programService'
import { useToast } from '../lib/toast'
import type { ProgramFormData } from '../types'

export default function ProgramForm() {
  const { id: routeId } = useParams<{ id?: string }>()
  const id = routeId && routeId !== 'new' && routeId !== 'undefined' ? routeId : undefined
  const isEdit = Boolean(id)
  const navigate = useNavigate()
  const toast = useToast()
  const savingRef = useRef(false)
  const [coverUrl, setCoverUrl] = useState('')

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { isSubmitting, errors },
  } = useForm<ProgramFormData>({
    defaultValues: { is_active: true, order: 0, duration_weeks: 4, level: 'todos' },
  })

  useEffect(() => {
    if (!id) return
    programService.get(id).then((p) => {
      reset({
        title: p.title,
        description: p.description,
        cover_image: p.cover_image ?? '',
        duration_weeks: p.duration_weeks,
        level: p.level,
        is_active: p.is_active,
        order: p.order,
      })
      setCoverUrl(p.cover_image ?? '')
    }).catch(() => { toast.error('Não foi possível carregar o programa.'); navigate('/programas') })
  }, [id, reset])

  const onSubmit = async (values: ProgramFormData) => {
    if (savingRef.current) return
    savingRef.current = true

    const payload = { ...values, cover_image: coverUrl || null }
    try {
      if (isEdit && id) {
        await programService.update(id, payload)
        toast.success('Programa atualizado com sucesso!')
        navigate('/programas')
      } else {
        const created = await programService.create(payload)
        if (!created?.id) {
          toast.success('Programa criado com sucesso!')
          toast.info('Use "Atribuir alunos" na lista de programas.')
          navigate('/programas')
          return
        }
        toast.success('Programa criado! Agora selecione os alunos.')
        navigate(`/programas/${created.id}/atribuir`)
      }
    } catch (err: any) {
      toast.error(err?.readableMessage ?? 'Erro ao salvar programa.')
      savingRef.current = false
    }
  }

  return (
    <MainLayout title={isEdit ? 'Editar Programa' : 'Novo Programa'}>
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => navigate(-1)} className="p-2 hover:bg-gray-100 rounded-lg text-gray-500 transition-colors">
          <ArrowLeft size={18} />
        </button>
      </div>

      <div className="max-w-2xl">
        <Card>
          <CardHeader>
            <CardTitle>{isEdit ? 'Editar Programa' : 'Criar Novo Programa'}</CardTitle>
          </CardHeader>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div>
              <Label htmlFor="title">Título *</Label>
              <Input
                id="title"
                placeholder="Ex: Programa 30 Dias Iniciante"
                {...register('title', { required: 'Título é obrigatório' })}
                error={errors.title?.message}
              />
            </div>

            <div>
              <Label htmlFor="description">Descrição *</Label>
              <Textarea
                id="description"
                placeholder="Descreva o programa..."
                rows={3}
                {...register('description', { required: 'Descrição é obrigatória' })}
                error={errors.description?.message}
              />
            </div>

            <FileUpload
              kind="image"
              folder="programs"
              value={coverUrl}
              onChange={(url) => { setCoverUrl(url); setValue('cover_image', url) }}
              label="Imagem de Capa"
              hint="JPG, PNG ou WebP — até 10 MB"
            />

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="duration_weeks">Duração (semanas) *</Label>
                <Input
                  id="duration_weeks"
                  type="number"
                  min={1}
                  {...register('duration_weeks', {
                    required: 'Obrigatório',
                    valueAsNumber: true,
                    min: { value: 1, message: 'Mínimo 1 semana' },
                  })}
                  error={errors.duration_weeks?.message}
                />
              </div>

              <div>
                <Label htmlFor="level">Nível *</Label>
                <Select id="level" {...register('level')}>
                  <option value="todos">Todos os Níveis</option>
                  <option value="iniciante">Iniciante</option>
                  <option value="intermediario">Intermediário</option>
                  <option value="avancado">Avançado</option>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="order">Ordem de exibição</Label>
                <Input
                  id="order"
                  type="number"
                  min={0}
                  {...register('order', { valueAsNumber: true })}
                />
              </div>

              <div className="flex items-end gap-3 pb-1">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    {...register('is_active')}
                    className="w-4 h-4 accent-primary-600"
                  />
                  <span className="text-sm font-medium text-gray-700">Programa ativo</span>
                </label>
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <Button type="button" variant="secondary" onClick={() => navigate('/programas')} className="flex-1">
                Cancelar
              </Button>
              <Button type="submit" isLoading={isSubmitting} className="flex-1">
                {isEdit ? 'Salvar Alterações' : 'Criar Programa'}
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </MainLayout>
  )
}
