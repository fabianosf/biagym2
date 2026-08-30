import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useStudentAuthStore } from '../store/studentAuthStore'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Label } from '../components/ui/Label'

export default function StudentLogin() {
  const [email, setEmail] = useState('')
  const [accessCode, setAccessCode] = useState('')
  const { login, isLoading, error, clearError } = useStudentAuthStore()
  const navigate = useNavigate()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    clearError()
    try {
      await login(email.trim().toLowerCase(), accessCode.trim().toUpperCase())
      navigate('/aluno')
    } catch {
      // error in store
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#E91E8C]/10 via-white to-[#0ea5e9]/10 flex items-center justify-center p-4 overflow-x-hidden">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#E91E8C] to-[#0ea5e9] flex items-center justify-center mx-auto mb-4 shadow-lg">
            <span className="text-white font-black text-3xl">B</span>
          </div>
          <h1 className="text-3xl font-black text-gray-900">BiaGym</h1>
          <p className="text-gray-500 mt-1">Área do Aluno</p>
        </div>

        <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-6 sm:p-8">
          <h2 className="text-xl font-bold text-gray-900 mb-1">Entrar</h2>
          <p className="text-sm text-gray-500 mb-6">
            Use o e-mail e o código de acesso fornecidos pelo seu personal.
          </p>

          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="email">E-mail</Label>
              <Input
                id="email"
                type="email"
                placeholder="seu@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoFocus
              />
            </div>

            <div>
              <Label htmlFor="access_code">Código de Acesso</Label>
              <Input
                id="access_code"
                type="text"
                placeholder="ABC12345"
                value={accessCode}
                onChange={(e) => setAccessCode(e.target.value.toUpperCase())}
                required
                className="font-mono tracking-widest uppercase"
              />
            </div>

            <Button type="submit" isLoading={isLoading} className="w-full mt-2 min-h-[44px]" size="lg">
              Entrar
            </Button>
          </form>

          <p className="text-center mt-5">
            <Link to="/aluno/sem-codigo" className="text-sm text-[#E91E8C] font-semibold hover:underline">
              Não tenho código
            </Link>
          </p>
        </div>

        <p className="text-center text-sm text-gray-500 mt-6">
          É administrador?{' '}
          <Link to="/login" className="text-[#E91E8C] font-semibold hover:underline">
            Painel Admin
          </Link>
        </p>
      </div>
    </div>
  )
}
