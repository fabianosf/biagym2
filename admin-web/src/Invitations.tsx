import { useEffect, useState } from 'react'
import { adminApi, studentApi, getAxiosErrorMessage } from './services/api'

export function WhatsAppChoice({ checkout }: { checkout: string }) {
  const [yes, choose] = useState(false)
  const [phone, changePhone] = useState('')
  const [email, changeEmail] = useState('')
  const [busy, wait] = useState(false)
  const [error, fail] = useState('')
  async function submit() {
    if (!yes || busy) return
    wait(true)
    try {
      await studentApi.post('/billing/whatsapp/', {
        email,
        phone,
        accepted: true,
      })
      window.location.assign(checkout)
    } catch (e) {
      wait(false)
      fail(
        getAxiosErrorMessage(
          e,
          'Não foi possível salvar sua escolha. Você pode continuar sem WhatsApp.',
        ),
      )
    }
  }
  const action =
    'block w-full rounded-2xl py-3 px-4 text-center text-white font-bold bg-[#901849]'
  return (
    <div className="space-y-3 text-left">
      <label className="flex items-start gap-2 text-sm">
        <input
          type="checkbox"
          className="mt-1"
          checked={yes}
          disabled={busy}
          onChange={(e) => {
            choose(e.target.checked)
            fail('')
          }}
        />
        Quero receber uma mensagem de boas-vindas do Mãe Atleta no WhatsApp após
        a compra. É opcional.
      </label>
      {yes ? (
        <div className="space-y-3">
          <p className="text-xs">
            Use os mesmos dados na Hubla nas próximas 24 horas. O link de senha
            chega apenas por e-mail.
          </p>
          <label className="block text-sm">
            E-mail da compra
            <input
              className="w-full bg-transparent border rounded-xl p-3"
              type="email"
              value={email}
              onChange={(e) => changeEmail(e.target.value)}
              autoComplete="email"
            />
          </label>
          <label className="block text-sm">
            WhatsApp com DDD
            <input
              className="w-full bg-transparent border rounded-xl p-3"
              type="tel"
              maxLength={30}
              autoComplete="tel"
              placeholder="(11) 99999-9999"
              value={phone}
              onChange={(e) => changePhone(e.target.value)}
            />
          </label>
          {error && (
            <p role="alert" className="text-sm">
              {error}
            </p>
          )}
          <button
            type="button"
            className={action}
            disabled={busy || !email || !phone}
            onClick={submit}
          >
            {busy ? 'Abrindo a Hubla…' : 'Autorizar e ir ao pagamento'}
          </button>
          {!busy && (
            <a className="block text-center underline text-sm" href={checkout}>
              Continuar sem WhatsApp
            </a>
          )}
        </div>
      ) : (
        <a className={action} href={checkout}>
          Assinar o Mãe Atleta
        </a>
      )}
    </div>
  )
}

type Info = {
  enabled: boolean
  until: string | null
  messages: { status: string; channel: string; created_at: string }[]
}
const labels: Record<string, string> = {
  sent: 'Aceito pelo serviço',
  queued: 'Na fila',
  sending: 'Enviando',
  failed: 'Falha',
  canceled: 'Cancelado',
}
export function Invitations({
  id,
  blocked,
  onGrant,
}: {
  id: string
  blocked: boolean
  onGrant: () => void
}) {
  const [info, set] = useState<Info>()
  const [days, change] = useState('7')
  const [busy, wait] = useState(false)
  const [error, fail] = useState('')
  const url = '/billing/invitations/' + id + '/'
  const [tick, refresh] = useState(0)
  useEffect(() => {
    let live = true
    adminApi
      .get<Info>(url)
      .then((r) => {
        if (live) {
          set(r.data)
          fail('')
        }
      })
      .catch(() => {
        if (live) fail('Falha ao consultar os convites.')
      })
    return () => {
      live = false
    }
  }, [url, tick])
  async function action(kind: 'grant' | 'revoke' | 'retry') {
    if (busy) return
    if (
      kind === 'revoke' &&
      !confirm(
        'Encerrar a cortesia? Uma assinatura paga válida continuará liberando o acesso.',
      )
    )
      return
    wait(true)
    fail('')
    try {
      const response = await adminApi.post<Info>(url, {
        action: kind,
        days: Number(days),
      })
      set(response.data)
      if (kind === 'grant') onGrant()
    } catch (e) {
      fail(getAxiosErrorMessage(e))
    } finally {
      wait(false)
    }
  }
  if (!info) return error ? <p role="alert">{error}</p> : null
  if (!info.enabled) return null
  return (
    <section className="coach space-y-3">
      <div className="flex gap-3 justify-between items-center flex-wrap">
        <h2>Primeiro acesso</h2>
        <button type="button" disabled={busy} onClick={() => refresh(tick + 1)}>
          Atualizar envios
        </button>
      </div>
      <p>
        A compra confirmada gera um e-mail de boas-vindas. A cortesia dá acesso
        por tempo limitado sem cobrança e sem renovação.
      </p>
      {info.until ? (
        <div className="flex gap-3 items-center flex-wrap">
          <strong>
            Cortesia até {new Date(info.until).toLocaleString('pt-BR')}
          </strong>
          <button
            type="button"
            disabled={busy}
            onClick={() => action('revoke')}
          >
            Encerrar cortesia
          </button>
        </div>
      ) : blocked ? (
        <p>A conta está bloqueada.</p>
      ) : (
        <form
          className="flex gap-3 flex-wrap items-end"
          onSubmit={(e) => {
            e.preventDefault()
            void action('grant')
          }}
        >
          <label>
            Dias de cortesia
            <input
              type="number"
              min="1"
              max="365"
              required
              value={days}
              onChange={(e) => change(e.target.value)}
            />
          </label>
          <button type="submit" disabled={busy}>
            Liberar e enviar convite
          </button>
        </form>
      )}
      {error && <p role="alert">{error}</p>}
      {info.messages.map((m, i) => (
        <p key={i} className="text-sm">
          {m.channel === 'email' ? 'E-mail' : 'WhatsApp'} · {labels[m.status]} ·{' '}
          {new Date(m.created_at).toLocaleString('pt-BR')}
        </p>
      ))}
      {info.messages.some(
        (m) => m.channel === 'email' && m.status === 'failed',
      ) && (
        <button type="button" disabled={busy} onClick={() => action('retry')}>
          Repetir envios de e-mail com falha
        </button>
      )}
    </section>
  )
}
