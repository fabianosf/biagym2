import { WhatsAppChoice } from './Invitations'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { adminApi, studentApi } from './services/api'
import { useStudentAuthStore } from './store/studentAuthStore'

type Config = {
  whatsapp: boolean
  enabled: boolean
  sandbox: boolean
  checkout: string
  portal: string
}
type Bill = {
  date: string
  email?: string
  amount_cents: number | null
  currency: string
  status: string
  due_at: string | null
}
type Member = Config & {
  active: boolean
  courtesy_until: string | null
  paid_until: string | null
  auto_renew: boolean
  invoices: Bill[]
}
type Report = Config & {
  count: number
  active: number
  attention: number
  invoices: Bill[]
  monthly: {
    month: number
    status: string
    currency: string
    count: number
    total: number | null
    missing: number
  }[]
  last_event: { kind: string; received_at: string } | null
}
const labels: Record<string, string> = {
  paid: 'Paga',
  unpaid: 'Em aberto',
  expired: 'Vencida',
  failed: 'Falha',
  refunded: 'Reembolsada',
  chargeback: 'Estornada',
  canceled: 'Cancelada',
  disputed: 'Em disputa',
}
const price = (value: number | null, currency: string) =>
  value === null
    ? 'Valor não informado'
    : (currency || 'Sem moeda') +
      ' ' +
      (value / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2 })
const date = (s: string) => new Date(s).toLocaleDateString('pt-BR')
const button =
  'block w-full rounded-2xl py-3 px-4 text-center text-white font-bold bg-[#901849]'
function Bills({ items }: { items: Bill[] }) {
  return (
    <ul className="divide-y">
      {items.map((b, i) => (
        <li key={i} className="py-3">
          {b.email && <p className="break-all text-sm">{b.email}</p>}
          <div className="flex flex-wrap justify-between gap-2">
            <strong>{price(b.amount_cents, b.currency)}</strong>
            <span>{labels[b.status] || b.status}</span>
          </div>
          <small>
            {b.due_at ? 'Vencimento ' + date(b.due_at) : date(b.date)}
          </small>
        </li>
      ))}
    </ul>
  )
}
export function CheckoutLink() {
  const [config, set] = useState<Config>()
  useEffect(() => {
    studentApi
      .get('/billing/checkout/')
      .then((r) => set(r.data))
      .catch(() => set(undefined))
  }, [])
  if (!config?.enabled || !config.checkout) return null
  return (
    <div className="w-full space-y-2">
      {config.whatsapp ? (
        <WhatsAppChoice checkout={config.checkout} />
      ) : (
        <a className={button} href={config.checkout}>
          {config.sandbox ? 'Testar assinatura' : 'Assinar o Mãe Atleta'}
        </a>
      )}
      <p className="text-xs text-center">
        Plano mensal pela Hubla. Use o mesmo e-mail no app e no pagamento.
        Aplique seu cupom no checkout.
      </p>
    </div>
  )
}
export function Subscription({ children }: { children: React.ReactNode }) {
  const [data, set] = useState<Member>()
  const [error, fail] = useState(false)
  const [refresh, reload] = useState(0)
  const logout = useStudentAuthStore((s) => s.logout)
  useEffect(() => {
    let live = true
    fail(false)
    set(undefined)
    studentApi
      .get('/billing/membership/')
      .then((r) => {
        if (live) set(r.data)
      })
      .catch(() => {
        if (live) fail(true)
      })
    return () => {
      live = false
    }
  }, [refresh])
  if (data && !data.enabled) return <>{children}</>
  return (
    <section className="px-5 pt-6 pb-24 space-y-5">
      <h1 className="text-2xl font-extrabold">Minha assinatura</h1>
      {error ? (
        <p role="alert">Não foi possível consultar a assinatura.</p>
      ) : !data ? (
        <p role="status">Consultando pagamentos…</p>
      ) : (
        <>
          <div className="rounded-3xl p-5 bg-[#581633] text-white space-y-2">
            <p className="text-xs uppercase tracking-widest">
              {data.courtesy_until && !data.paid_until
                ? 'Cortesia'
                : 'Mensal · Hubla'}{' '}
              {data.sandbox ? '· Teste' : ''}
            </p>
            <h2 className="font-bold text-xl">
              {data.active ? 'Acesso ativo' : 'Acesso inativo'}
            </h2>
            {data.courtesy_until && (
              <p>
                Cortesia até{' '}
                {new Date(data.courtesy_until).toLocaleString('pt-BR')}
              </p>
            )}
            {data.active && data.paid_until ? (
              <>
                <p>
                  Período pago até{' '}
                  {new Date(data.paid_until).toLocaleString('pt-BR')}
                </p>
                <p>
                  Renovação automática{' '}
                  {data.auto_renew ? 'ativada' : 'desativada'}
                </p>
              </>
            ) : data.courtesy_until ? null : (
              <p>
                Se já pagou, aguarde a confirmação e atualize esta página antes
                de comprar novamente.
              </p>
            )}
          </div>
          {data.active ? (
            <Link className={button} to="/aluno">
              Voltar aos treinos
            </Link>
          ) : (
            <CheckoutLink />
          )}
          {data.courtesy_until && !data.paid_until ? (
            <CheckoutLink />
          ) : data.portal ? (
            <a href={data.portal} className="block underline text-center">
              Gerenciar ou cancelar na Hubla
            </a>
          ) : (
            <p className="text-sm">
              Para cancelar ou pedir reembolso, acesse a Hubla pelo comprovante
              da compra.
            </p>
          )}
          <h2 className="font-bold">Histórico de pagamentos</h2>
          {data.invoices.length ? (
            <Bills items={data.invoices} />
          ) : (
            <p>Nenhuma fatura recebida.</p>
          )}
        </>
      )}
      <button
        className="w-full border rounded-xl p-3"
        onClick={() => reload(refresh + 1)}
      >
        Atualizar assinatura
      </button>
      <button
        className="w-full py-3"
        onClick={async () => {
          try {
            await logout()
          } catch {
            fail(true)
          }
        }}
      >
        Sair da conta
      </button>
    </section>
  )
}
export function HublaReport() {
  const [data, set] = useState<Report>()
  const [error, fail] = useState(false)
  const [email, search] = useState('')
  const [year, choose] = useState(new Date().getFullYear())
  const [page, go] = useState(1)
  useEffect(() => {
    let live = true
    set(undefined)
    fail(false)
    const timer = setTimeout(
      () =>
        adminApi
          .get('/billing/report/', { params: { email, year, page } })
          .then((r) => {
            if (live) set(r.data)
          })
          .catch(() => {
            if (live) fail(true)
          }),
      250,
    )
    return () => {
      live = false
      clearTimeout(timer)
    }
  }, [email, year, page])
  const paid = data?.monthly.filter((m) => m.status === 'paid') || []
  const currencies = Array.from(new Set(paid.map((m) => m.currency)))
  return (
    <section className="coach space-y-3">
      <h2>Pagamentos · Hubla</h2>
      {error && <p role="alert">Falha ao consultar a Hubla.</p>}
      {data && !data.enabled && (
        <p>
          Integração desativada. Os registros manuais continuam disponíveis
          abaixo.
        </p>
      )}
      {(!data || data.enabled) && (
        <>
          <div className="flex gap-2 flex-wrap">
            <select
              aria-label="Ano das cobranças"
              value={year}
              onChange={(e) => {
                choose(+e.target.value)
                go(1)
              }}
            >
              {Array.from(
                { length: 10 },
                (_, i) => new Date().getFullYear() - i,
              ).map((y) => (
                <option key={y}>{y}</option>
              ))}
            </select>
            <input
              type="search"
              aria-label="Buscar faturas por e-mail"
              placeholder="Buscar faturas por e-mail"
              value={email}
              onChange={(e) => {
                search(e.target.value)
                go(1)
              }}
            />
          </div>
          {data ? (
            <>
              {data.sandbox && <b>Ambiente de teste</b>}
              <p>
                {data.active} alunas ativas no total · {data.attention} sem
                acesso com falha ou vencimento no filtro
              </p>
              {currencies.map((c) => (
                <p className="text-xl font-bold" key={c}>
                  {year} ·{' '}
                  {price(
                    paid
                      .filter((m) => m.currency === c)
                      .reduce((n, m) => n + (m.total || 0), 0),
                    c,
                  )}
                </p>
              ))}
              <p>
                Faturas atualmente pagas por data da venda, sem dedução de
                taxas. Valores desconhecidos ficam fora da soma. Falhas exigem
                conferência antes de cobrar.
              </p>
              {data.monthly.map((m) => (
                <div
                  className="flex flex-wrap justify-between gap-2 border-t py-2"
                  key={m.month + m.currency + m.status}
                >
                  <span>
                    {String(m.month).padStart(2, '0')}/{year} ·{' '}
                    {labels[m.status] || m.status} ({m.count})
                  </span>
                  <b>
                    {price(m.total, m.currency)}{' '}
                    {m.missing > 0 && ' · ' + m.missing + ' sem valor'}
                  </b>
                </div>
              ))}
              <details>
                <summary>Histórico de faturas ({data.count})</summary>
                <Bills items={data.invoices} />
                {data.count > 25 && (
                  <div className="flex gap-4">
                    <button disabled={page === 1} onClick={() => go(page - 1)}>
                      Anterior
                    </button>
                    <span>{page}</span>
                    <button
                      disabled={page * 25 >= data.count}
                      onClick={() => go(page + 1)}
                    >
                      Próxima
                    </button>
                  </div>
                )}
              </details>
              {data.last_event && (
                <small>
                  Último evento recebido · {data.last_event.kind} ·{' '}
                  {new Date(data.last_event.received_at).toLocaleString(
                    'pt-BR',
                  )}
                </small>
              )}
            </>
          ) : (
            !error && <p role="status">Consultando faturas…</p>
          )}
        </>
      )}
    </section>
  )
}
