import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Copy, CheckCheck } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { MainLayout } from '../layouts/MainLayout'
import { Card, CardHeader, CardTitle } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Label } from '../components/ui/Label'
import { accessCodeService } from '../services/accessCodeService'
import { getAxiosErrorMessage } from '../services/api'
import { useToast } from '../lib/toast'
import type { AccessCode } from '../types'

interface FormValues {
  quantity: number
  expires_at?: string
}

export default function AccessCodeGenerate() {
  const navigate = useNavigate()
  const toast = useToast()
  const [generatedCodes, setGeneratedCodes] = useState<AccessCode[]>([])
  const [copiedAll, setCopiedAll] = useState(false)
  const [copiedId, setCopiedId] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { isSubmitting, errors },
  } = useForm<FormValues>({
    defaultValues: { quantity: 1 },
  })

  const onSubmit = async (values: FormValues) => {
    try {
      const codes = await accessCodeService.generate({
        quantity: Number(values.quantity),
        expires_at: values.expires_at || undefined,
        expires_days: values.expires_at ? undefined : 30,
      })
      setGeneratedCodes(codes)
      toast.success(`${codes.length} código${codes.length === 1 ? '' : 's'} gerado${codes.length === 1 ? '' : 's'}.`)
    } catch (err) {
      toast.error(getAxiosErrorMessage(err, 'Não foi possível gerar os códigos.'))
    }
  }

  const copyCode = async (code: string, id: string) => {
    await navigator.clipboard.writeText(code)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  const copyAll = async () => {
    const allCodes = generatedCodes.map((c) => c.code).join('\n')
    await navigator.clipboard.writeText(allCodes)
    setCopiedAll(true)
    setTimeout(() => setCopiedAll(false), 2000)
  }

  return (
    <MainLayout title="Gerar Códigos de Acesso">
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => navigate(-1)} className="p-2 hover:bg-gray-100 rounded-lg text-gray-500 transition-colors">
          <ArrowLeft size={18} />
        </button>
      </div>

      <div className="max-w-xl space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Configurar Geração</CardTitle>
          </CardHeader>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div>
              <Label htmlFor="quantity">Quantidade de códigos *</Label>
              <Input
                id="quantity"
                type="number"
                min={1}
                max={100}
                {...register('quantity', {
                  required: 'Obrigatório',
                  valueAsNumber: true,
                  min: { value: 1, message: 'Mínimo 1' },
                  max: { value: 100, message: 'Máximo 100 por vez' },
                })}
                error={errors.quantity?.message}
              />
              <p className="mt-1 text-xs text-gray-500">Máximo de 100 códigos por vez</p>
            </div>

            <div>
              <Label htmlFor="expires_at">Data de expiração (opcional)</Label>
              <Input
                id="expires_at"
                type="datetime-local"
                {...register('expires_at')}
              />
              <p className="mt-1 text-xs text-gray-500">Em branco, o código vale 30 dias</p>
            </div>

            <Button type="submit" isLoading={isSubmitting} className="w-full">
              Gerar Códigos
            </Button>
          </form>
        </Card>

        {generatedCodes.length > 0 && (
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Códigos Gerados ✅</CardTitle>
                <p className="text-sm text-gray-500 mt-1">
                  {generatedCodes.length} código{generatedCodes.length !== 1 ? 's' : ''} gerado{generatedCodes.length !== 1 ? 's' : ''}
                </p>
              </div>
              <Button variant="secondary" size="sm" onClick={copyAll}>
                {copiedAll ? <CheckCheck size={14} className="text-green-500" /> : <Copy size={14} />}
                {copiedAll ? 'Copiados!' : 'Copiar todos'}
              </Button>
            </CardHeader>

            <div className="space-y-2">
              {generatedCodes.map((code) => (
                <div
                  key={code.id}
                  className="flex items-center justify-between p-3 bg-gray-50 rounded-xl border border-gray-100"
                >
                  <div>
                    <span className="font-mono font-bold text-gray-900 tracking-widest text-lg">
                      {code.code}
                    </span>
                    {code.expires_at && (
                      <p className="text-xs text-gray-500 mt-0.5">
                        Expira em: {new Date(code.expires_at).toLocaleDateString('pt-BR')}
                      </p>
                    )}
                  </div>
                  <button
                    onClick={() => copyCode(code.code, code.id)}
                    className="p-2 hover:bg-white rounded-lg text-gray-400 hover:text-gray-600 transition-colors border border-transparent hover:border-gray-200"
                    title="Copiar"
                  >
                    {copiedId === code.id ? (
                      <CheckCheck size={16} className="text-green-500" />
                    ) : (
                      <Copy size={16} />
                    )}
                  </button>
                </div>
              ))}
            </div>

            <div className="mt-4 pt-4 border-t border-gray-100 flex gap-3">
              <Button variant="secondary" onClick={() => navigate('/codigos')} className="flex-1">
                Ver todos os códigos
              </Button>
              <Button onClick={() => setGeneratedCodes([])} variant="ghost" className="flex-1">
                Gerar mais
              </Button>
            </div>
          </Card>
        )}
      </div>
    </MainLayout>
  )
}
