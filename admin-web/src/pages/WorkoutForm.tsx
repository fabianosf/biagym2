import {videoCover} from '../lib/videoCover'
import {useSupabaseUpload} from '../hooks/useSupabaseUpload'
import { useEffect, useState, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, Plus, X } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { MainLayout } from '../layouts/MainLayout'
import { Card, CardHeader, CardTitle } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Label } from '../components/ui/Label'
import { Select } from '../components/ui/Select'
import { Textarea } from '../components/ui/Textarea'
import { FileUpload } from '../components/ui/FileUpload'
import { workoutService } from '../services/workoutService'
import { programService } from '../services/programService'
import { useToast } from '../lib/toast'
import type { WorkoutFormData, Program } from '../types'

export default function WorkoutForm() {
  const { id: routeId } = useParams<{ id?: string }>()
  const id = routeId && routeId !== 'new' && routeId !== 'undefined' ? routeId : undefined
  const isEdit = Boolean(id)
  const navigate = useNavigate()
  const toast = useToast()
  const coverUpload=useSupabaseUpload('image','covers')
  const savingRef = useRef(false)
  const [programs, setPrograms] = useState<Program[]>([])
  const [equipment, setEquipment] = useState<string[]>([])
  const [newEquipment, setNewEquipment] = useState('')
  const [videoUrl, setVideoUrl] = useState('')
  const [thumbnailUrl, setThumbnailUrl] = useState('')

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { isSubmitting, errors },
  } = useForm<WorkoutFormData>({
    defaultValues: {
      is_active: true,
      order: 0,
      level: 'iniciante',
      type: 'casa',
      equipment: [],
    },
  })

  useEffect(() => {
    programService.list().then((data) => {
      setPrograms(Array.isArray(data) ? data : data.results ?? [])
    })

    if (!id) return
    workoutService.get(id).then((w) => {
      reset({
        program: w.program ?? '',
        title: w.title,
        description: w.description,
        instructions: w.instructions ?? '',
        video_url: w.video_url,
        thumbnail_url: w.thumbnail_url ?? '',
        duration_minutes: w.duration_minutes,
        level: w.level,
        calories_estimate: w.calories_estimate ?? undefined,
        type: w.type,
        is_active: w.is_active,
        order: w.order,
      })
      setEquipment(w.equipment ?? [])
      setVideoUrl(w.video_url ?? '')
      setThumbnailUrl(w.thumbnail_url ?? '')
    })
  }, [id, reset])

  const addEquipment = () => {
    const trimmed = newEquipment.trim()
    if (trimmed && !equipment.includes(trimmed)) {
      setEquipment([...equipment, trimmed])
    }
    setNewEquipment('')
  }

  const removeEquipment = (item: string) => {
    setEquipment(equipment.filter((e) => e !== item))
  }

  const onSubmit = async (values: WorkoutFormData) => {
    if (savingRef.current) return
    if (!videoUrl?.trim()) {
      toast.error('Envie ou cole a URL do vídeo do treino.')
      return
    }
    savingRef.current = true

    const payload = {
      ...values,
      program: values.program || undefined,
      equipment,
      video_url: videoUrl,
      thumbnail_url: thumbnailUrl || undefined,
    }

    try {
      if (isEdit && id) {
        await workoutService.update(id, payload)
        toast.success('Treino atualizado com sucesso!')
        navigate('/treinos')
      } else {
        const created = await workoutService.create(payload)
        if (!created?.id) {
          toast.success('Treino criado com sucesso!')
          toast.info('Use "Atribuir alunos" na lista de treinos.')
          navigate('/treinos')
          return
        }
        toast.success('Treino criado! Agora selecione os alunos.')
        navigate(`/treinos/${created.id}/atribuir`)
      }
    } catch (err: any) {
      toast.error(err?.readableMessage ?? 'Erro ao salvar treino.')
      savingRef.current = false
    }
  }

  return (
    <MainLayout title={isEdit ? 'Editar Treino' : 'Novo Treino'}>
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => navigate(-1)} className="p-2 hover:bg-gray-100 rounded-lg text-gray-500 transition-colors">
          <ArrowLeft size={18} />
        </button>
      </div>

      <div className="max-w-2xl">
        <Card>
          <CardHeader>
            <CardTitle>{isEdit ? 'Editar Treino' : 'Criar Novo Treino'}</CardTitle>
          </CardHeader>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div>
              <Label htmlFor="program">Programa (opcional)</Label>
              <Select id="program" {...register('program')}>
                <option value="">Sem programa (treino avulso)</option>
                {programs.map((p) => (
                  <option key={p.id} value={p.id}>{p.title}</option>
                ))}
              </Select>
            </div>

            <div>
              <Label htmlFor="title">Título *</Label>
              <Input
                id="title"
                placeholder="Ex: Treino Full Body 30min"
                {...register('title', { required: 'Título é obrigatório' })}
                error={errors.title?.message}
              />
            </div>

            <div>
              <Label htmlFor="description">Descrição *</Label>
              <Textarea
                id="description"
                placeholder="Descreva o treino..."
                rows={3}
                {...register('description', { required: 'Descrição é obrigatória' })}
                error={errors.description?.message}
              />
            </div>

            <div>
              <Label htmlFor="instructions">Instruções</Label>
              <Textarea
                id="instructions"
                placeholder="Instruções detalhadas..."
                rows={3}
                {...register('instructions')}
              />
            </div>

            <FileUpload
              kind="video"
              onUploaded={async file=>{
                if(thumbnailUrl)return
                try{
                  const image=await videoCover(file)
                  const url=image&&await coverUpload.upload(image)
                  if(url){setThumbnailUrl(url);setValue('thumbnail_url',url)}
                  else toast.info('Escolha uma capa manualmente para este vídeo.')
                }catch{toast.info('Não foi possível gerar a capa automática.')}
              }}
              folder="workouts"
              value={videoUrl}
              onChange={(url) => { setVideoUrl(url); setValue('video_url', url) }}
              label="Vídeo do Treino *"
              hint="MP4, WebM ou MOV — até 512 MB"
            />
            {!videoUrl && errors.video_url && (
              <p className="text-xs text-red-500 mt-1">{errors.video_url.message}</p>
            )}

            <FileUpload
              kind="image"
              folder="thumbnails"
              value={thumbnailUrl}
              onChange={(url) => { setThumbnailUrl(url); setValue('thumbnail_url', url) }}
              label="Thumbnail (imagem de capa)"
              hint="JPG, PNG ou WebP — até 10 MB"
            />

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="duration_minutes">Duração (minutos) *</Label>
                <Input
                  id="duration_minutes"
                  type="number"
                  min={1}
                  {...register('duration_minutes', {
                    required: 'Obrigatório',
                    valueAsNumber: true,
                    min: { value: 1, message: 'Mínimo 1 min' },
                  })}
                  error={errors.duration_minutes?.message}
                />
              </div>

              <div>
                <Label htmlFor="calories_estimate">Calorias estimadas</Label>
                <Input
                  id="calories_estimate"
                  type="number"
                  min={0}
                  placeholder="Ex: 300"
                  {...register('calories_estimate', { valueAsNumber: true })}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="level">Nível *</Label>
                <Select id="level" {...register('level')}>
                  <option value="iniciante">Iniciante</option>
                  <option value="intermediario">Intermediário</option>
                  <option value="avancado">Avançado</option>
                </Select>
              </div>

              <div>
                <Label htmlFor="type">Tipo *</Label>
                <Select id="type" {...register('type')}>
                  <option value="casa">Em Casa</option>
                  <option value="academia">Academia</option>
                  <option value="hiit">HIIT</option>
                  <option value="mobilidade">Mobilidade</option>
                  <option value="forca">Força</option>
                  <option value="cardio">Cardio</option>
                  <option value="yoga">Yoga</option>
                  <option value="pilates">Pilates</option>
                </Select>
              </div>
            </div>

            {/* Equipment */}
            <div>
              <Label>Equipamentos</Label>
              <div className="flex gap-2 mb-2">
                <Input
                  placeholder="Ex: Halter, Tapete..."
                  value={newEquipment}
                  onChange={(e) => setNewEquipment(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addEquipment() } }}
                />
                <Button type="button" variant="secondary" onClick={addEquipment} size="sm">
                  <Plus size={14} />
                </Button>
              </div>
              {equipment.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {equipment.map((item) => (
                    <span
                      key={item}
                      className="inline-flex items-center gap-1 px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-sm"
                    >
                      {item}
                      <button
                        type="button"
                        onClick={() => removeEquipment(item)}
                        className="text-gray-400 hover:text-red-500 transition-colors"
                      >
                        <X size={12} />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="order">Ordem de exibição</Label>
                <Input id="order" type="number" min={0} {...register('order', { valueAsNumber: true })} />
              </div>
              <div className="flex items-end pb-1">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" {...register('is_active')} className="w-4 h-4 accent-primary-600" />
                  <span className="text-sm font-medium text-gray-700">Treino ativo</span>
                </label>
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <Button type="button" variant="secondary" onClick={() => navigate('/treinos')} className="flex-1">
                Cancelar
              </Button>
              <Button type="submit" isLoading={isSubmitting} className="flex-1">
                {isEdit ? 'Salvar Alterações' : 'Criar Treino'}
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </MainLayout>
  )
}
