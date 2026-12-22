import { Link } from 'react-router-dom'
import { useState, type FormEvent } from 'react'
import { studentApi, getAxiosErrorMessage } from './services/api'
import './coaching.css'
export function Recovery() {
  const params = new URLSearchParams(location.hash.slice(1))
  const token = params.get('token')
  const [done, finish] = useState(false)
  const [message, show] = useState(''),
    [busy, wait] = useState(false)
  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const input = Object.fromEntries(new FormData(e.currentTarget))
    wait(true)
    try {
      await studentApi.post(
        '/recovery/',
        token ? { ...input, uid: params.get('uid'), token } : input,
      )
      if (token) {
        history.replaceState(null, '', location.pathname)
        finish(true)
      }
      show(
        token
          ? 'Senha alterada. Entre com a nova senha.'
          : 'Se o e-mail estiver habilitado, enviaremos um link por e-mail.',
      )
    } catch (err) {
      show(
        getAxiosErrorMessage(err, 'Confira os dados ou solicite outro link.'),
      )
    } finally {
      wait(false)
    }
  }
  if (done)
    return (
      <section className="coach space-y-3">
        <h2>Senha criada com sucesso</h2>
        <Link
          className="block font-bold underline"
          to="/aluno"
          onClick={() => {
            localStorage.setItem('biagym_onboarding_seen', '1')
            sessionStorage.setItem('biagym_login_mode', 'password')
          }}
        >
          Entrar no Mãe Atleta
        </Link>
        <Link className="block underline" to="/instalar">
          Instalar no celular
        </Link>
      </section>
    )
  return (
    <section className="coach w-full">
      <h2 className="font-bold">
        {token ? 'Crie sua senha' : 'Criar ou recuperar senha'}
      </h2>
      <form onSubmit={send}>
        {token ? (
          <input
            type="password"
            name="password"
            minLength={8}
            autoComplete="new-password"
            required
            placeholder="Nova senha"
          />
        ) : (
          <input
            type="email"
            required
            name="email"
            placeholder="E-mail cadastrado"
          />
        )}
        <button disabled={busy}>
          {token ? 'Salvar senha' : 'Enviar link'}
        </button>
      </form>
      <p role="status">{message}</p>
    </section>
  )
}
