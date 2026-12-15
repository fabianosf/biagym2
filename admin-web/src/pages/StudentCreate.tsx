import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, Copy, CheckCheck } from 'lucide-react'
import { MainLayout } from '../layouts/MainLayout'
import { Card, CardHeader, CardTitle } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Label } from '../components/ui/Label'
import { studentService } from '../services/studentService'
import { getAxiosErrorMessage } from '../services/api'

export default function StudentCreate() {
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [created, setCreated] = useState<{ id: string; email: string; issued_code: string } | null>(null)
  const [copied, setCopied] = useState(false)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setError('')
    setSaving(true)
    try {
      const result = await studentService.create({
        name: name.trim(),
        email: email.trim().toLowerCase(),
      })
      setCreated(result)
    } catch (err) {
      setError(getAxiosErrorMessage(err, 'Não foi possível criar a aluna.'))
    } finally {
      setSaving(false)
    }
  }

  const copyCode = async () => {
    if (!created?.issued_code) return
    try {
      await navigator.clipboard.writeText(created.issued_code)
    } catch {
      setError('Selecione e copie o código manualmente.')
      return
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <MainLayout title="Nova aluna" subtitle="A conta fica pendente até a aluna criar a senha com o código.">
      <div className="flex items-center gap-3 mb-6">
        <button type="button" onClick={() => navigate('/alunos')} className="p-2 hover:bg-gray-100 rounded-lg text-gray-500">
          <ArrowLeft size={18} />
        </button>
      </div>

      <div className="max-w-xl">
        {created ? (
          <Card>
            <CardHeader>
              <CardTitle>Código da aluna</CardTitle>
            </CardHeader>
            <p className="text-sm text-gray-600">
              {created.email} entra em <span className="font-medium">/aluno</span> com este código e, em seguida, cria a senha.
            </p>
            <p className="mt-4 text-3xl font-extrabold tracking-widest text-gray-900">{created.issued_code}</p>
            {error && <p role="alert" className="mt-2 text-sm">{error}</p>}
            <div className="mt-6 flex gap-3">
              <Button type="button" variant="secondary" onClick={copyCode}>
                {copied ? <CheckCheck size={16} /> : <Copy size={16} />}
                {copied ? 'Copiado' : 'Copiar código'}
              </Button>
              <Link to={`/alunos/${created.id}`}>
                <Button type="button">Ver aluna</Button>
              </Link>
            </div>
          </Card>
        ) : (
          <Card>
            <form onSubmit={submit} className="space-y-5">
              <div>
                <Label htmlFor="name">Nome</Label>
                <Input id="name" value={name} onChange={(e) => setName(e.target.value)} required placeholder="Nome completo" />
              </div>
              <div>
                <Label htmlFor="email">E-mail</Label>
                <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="aluna@email.com" />
              </div>
              {error && <p className="text-sm text-red-600">{error}</p>}
              <Button type="submit" isLoading={saving}>Criar e gerar código</Button>
            </form>
          </Card>
        )}
      </div>
    </MainLayout>
  )
}
