import { useState, type FormEvent } from 'react'
import { studentApi, getAxiosErrorMessage } from './services/api'
import './coaching.css'
export function Recovery() {
  const params = new URLSearchParams(location.hash.slice(1))
  const token = params.get('token')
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
      if (token) history.replaceState(null, '', location.pathname)
      show(
        token
          ? 'Senha alterada. Entre com a nova senha.'
          : 'Se a conta estiver ativa e tiver senha, enviaremos um link por e-mail.',
      )
    } catch (err) {
      show(
        getAxiosErrorMessage(err, 'Confira os dados ou solicite outro link.'),
      )
    } finally {
      wait(false)
    }
  }
  return (
    <section className="coach w-full">
      <h2 className="font-bold">Recuperar senha</h2>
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
