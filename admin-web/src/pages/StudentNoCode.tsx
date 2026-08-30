import { Link } from 'react-router-dom'
import { KeyRound, ArrowLeft } from 'lucide-react'

export default function StudentNoCode() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-[#E91E8C]/10 via-white to-[#0ea5e9]/10 flex items-center justify-center p-4 overflow-x-hidden">
      <div className="w-full max-w-md">
        <Link
          to="/aluno/login"
          className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 mb-6"
        >
          <ArrowLeft size={16} />
          Voltar ao login
        </Link>

        <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-6 sm:p-8">
          <div className="w-14 h-14 rounded-2xl bg-pink-50 flex items-center justify-center mb-5">
            <KeyRound className="text-[#E91E8C]" size={28} />
          </div>

          <h1 className="text-2xl font-bold text-gray-900 mb-3">Não tenho código</h1>
          <p className="text-sm text-gray-600 leading-relaxed mb-3">
            O acesso ao BiaGym é liberado pelo seu treinador ou personal.
          </p>
          <p className="text-sm text-gray-600 leading-relaxed mb-3">
            Peça a ele o e-mail cadastrado e o código de acesso. Depois que sua conta for ativada, use esses dados na tela de login.
          </p>
          <p className="text-xs text-gray-500 leading-relaxed">
            Se você já recebeu o código e não consegue entrar, confira se digitou o e-mail e o código corretamente ou fale novamente com seu treinador.
          </p>

          <Link
            to="/aluno/login"
            className="mt-8 block w-full text-center py-3 rounded-xl bg-[#E91E8C] text-white text-sm font-semibold hover:opacity-90"
          >
            Ir para o login
          </Link>
        </div>
      </div>
    </div>
  )
}
