import { useEffect, useState } from 'react'
import { adminApi, getApiBaseUrl, getAxiosErrorMessage } from '../services/api'
type Month = {
  month: number
  status: string
  currency: string
  count: number
  total: number | null
  missing: number
}
type Invoice = {
  date: string
  subscription__user__email: string
  status: string
  currency: string
  amount_cents: number | null
}
type Data = {
  count: number
  monthly: Month[]
  invoices: Invoice[]
  hooks: { kind: string; received_at: string }[]
  errors: { area: string; code: number; created: string }[]
}
const status: Record<string, string> = {
  paid: 'Paga',
  expired: 'Expirada',
  failed: 'Falha',
  refunded: 'Reembolsada',
  disputed: 'Em disputa',
  chargeback: 'Estorno',
  canceled: 'Cancelada',
}
const money = (n: number | null, currency: string) =>
  n === null
    ? 'Sem valor'
    : (currency || 'Moeda desconhecida') +
      ' ' +
      (n / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2 })
const stamp = (s: string) => new Date(s).toLocaleString('pt-BR')
export default function Finance() {
  const [data, set] = useState<Data>()
  const [email, search] = useState('')
  const [year, choose] = useState(new Date().getFullYear())
  const [page, go] = useState(1)
  const [error, fail] = useState('')
  const url = '/commercial/finance/?' + new URLSearchParams({ year: String(year), email, page: String(page) })
  useEffect(() => {
    let live = true
    set(undefined)
    fail('')
    const timer = setTimeout(
      () =>
        adminApi
          .get<Data>(url)
          .then((r) => {
            if (live) set(r.data)
          })
          .catch((e) => {
            if (live) fail(getAxiosErrorMessage(e))
          }),
      250,
    )
    return () => {
      live = false
      clearTimeout(timer)
    }
  }, [url])
  const paid = data?.monthly.filter((x) => x.status === 'paid') || []
  const currencies = Array.from(new Set(paid.map((x) => x.currency)))
  return (
    <div className="space-y-4 report">
      <div className="flex gap-3 flex-wrap print:hidden">
        <select
          aria-label="Ano"
          className="ma-field max-w-32"
          value={year}
          onChange={(e) => {
            go(1)
            choose(+e.target.value)
          }}
        >
          {Array.from({ length: 12 }, (_, i) => new Date().getFullYear() - i).map((y) => (
            <option key={y}>{y}</option>
          ))}
        </select>
        <input
          type="search"
          value={email}
          onChange={(e) => {
            go(1)
            search(e.target.value)
          }}
          placeholder="Histórico por e-mail"
          className="ma-field max-w-xs"
        />
        <a className="ma-action" href={getApiBaseUrl() + url + '&export=xlsx'}>
          Excel
        </a>
        <button className="ma-action" onClick={() => window.print()}>
          Imprimir / PDF desta página
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      {!error && !data && <p>Buscando faturas…</p>}
      {data && (
        <>
          <section className="ma-panel">
            <h2>Faturas pagas · {year}</h2>
            {currencies.map((c) => (
              <p className="font-bold text-2xl" key={c}>
                {money(
                  paid.filter((m) => m.currency === c).reduce((n, m) => n + (m.total || 0), 0),
                  c,
                )}
              </p>
            ))}
            <p>
              Valores brutos de faturas atualmente pagas, por data de venda. Sem dedução de taxas. Falhas e
              vencimentos não representam necessariamente dívidas em aberto.
            </p>
            {!data.count && <p>Nenhuma fatura no período.</p>}
            {data.monthly.map((m) => (
              <div
                key={m.month + m.currency + m.status}
                className="flex gap-2 flex-wrap justify-between border-t py-2"
              >
                <span>
                  {String(m.month).padStart(2, '0')}/{year} · {status[m.status] || m.status} ({m.count})
                </span>
                <b>
                  {money(m.total, m.currency)} {m.missing > 0 && ' · ' + m.missing + ' sem valor informado'}
                </b>
              </div>
            ))}
          </section>
          <section className="ma-panel">
            <h2>Histórico · {data.count} faturas</h2>
            {data.invoices.map((i, n) => (
              <div key={n} className="py-2 border-t flex flex-wrap gap-3 justify-between">
                <span>
                  {stamp(i.date)} · {i.subscription__user__email}
                </span>
                <b>
                  {status[i.status] || i.status} · {money(i.amount_cents, i.currency)}
                </b>
              </div>
            ))}
            <div className="flex gap-3 print:hidden">
              <button disabled={page === 1} onClick={() => go(page - 1)}>
                Anterior
              </button>
              {page}
              <button disabled={page * 25 >= data.count} onClick={() => go(page + 1)}>
                Próxima
              </button>
            </div>
          </section>
          <details className="ma-panel">
            <summary>Webhooks e ocorrências recentes</summary>
            {data.errors.map((x, i) => (
              <p key={i}>
                {stamp(x.created)} · {x.area} · {x.code}
              </p>
            ))}
            {data.hooks.map((x, i) => (
              <p key={i}>
                {stamp(x.received_at)} · {x.kind}
              </p>
            ))}
            {!data.errors.length && !data.hooks.length && <p>Sem registros.</p>}
          </details>
        </>
      )}
    </div>
  )
}
