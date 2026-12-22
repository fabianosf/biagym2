import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { adminApi } from './services/api'
import { currency, date, download, type Bill } from './Coaching'
type Notice = {
  id: string
  title: string
  reference_id: string
  message: string
  is_read: boolean
}
export function Report() {
  const [rows, set] = useState<Bill[]>([]),
    [failed, fail] = useState(false),
    [alerts, notify] = useState<Notice[]>([])
  const [month, filter] = useState('')
  useEffect(() => {
    adminApi
      .get('/finance/')
      .then((r) => set(r.data))
      .catch(() => fail(true))
    adminApi
      .get('/notifications/')
      .then((r) =>
        notify((r.data.results ?? r.data).filter((a: Notice) => !a.is_read)),
      )
      .catch(() => fail(true))
  }, [])
  const list = rows.filter((r) => r.due.startsWith(month))
  const total = (status: string) =>
    currency(
      list.reduce(
        (n, b) =>
          n + (b.status === status ? Math.round(Number(b.amount) * 100) : 0),
        0,
      ) / 100,
    )
  function csv() {
    const fields = [
      ['Aluna', 'Plano', 'Vencimento', 'Valor', 'Situação', 'Recebimento'],
      ...list.map((b) => [
        b.name,
        b.plan,
        b.due,
        b.amount.replace('.', ','),
        b.status,
        b.paid || '',
      ]),
    ]
    const content = fields
      .map((row) =>
        row
          .map(
            (x) =>
              '"' +
              x.replace(/^([\s]*[=+@-])/, "'$1").replace(/"/g, '""') +
              '"',
          )
          .join(';'),
      )
      .join('\r\n')
    download(
      new Blob(['\ufeff', content], { type: 'text/csv;charset=utf-8' }),
      'assinaturas.csv',
    )
  }
  return (
    <section className="coach">
      {failed && (
        <p role="alert">Falha ao consultar financeiro ou notificações.</p>
      )}
      {alerts.map((a) => (
        <p key={a.id}>
          <b>{a.title}</b> {a.message}{' '}
          {a.reference_id &&
            ['Nova mensagem', 'Pedido de exclusão de dados'].includes(
              a.title,
            ) && <Link to={'/alunos/' + a.reference_id}>Abrir ficha</Link>}{' '}
          <button
            onClick={async () => {
              try {
                await adminApi.post('/notifications/' + a.id + '/mark_read/')
                notify(alerts.filter((n) => n.id !== a.id))
              } catch {
                fail(true)
              }
            }}
          >
            Lida
          </button>
        </p>
      ))}
      <h2 className="font-bold text-lg">
        Cobranças manuais · {new Set(list.map((b) => b.student)).size} alunas
      </h2>
      <p>
        Recebido {total('Pago')} · A vencer {total('Em aberto')} · Em atraso{' '}
        {total('Vencido')}
      </p>
      <details>
        <summary>Relatório por vencimento</summary>
        <label>
          Mês de vencimento
          <input
            type="month"
            value={month}
            onChange={(e) => filter(e.target.value)}
          />
        </label>
        <button className="my-2" onClick={csv}>
          Exportar CSV
        </button>
        {list.map((b) => (
          <p key={b.id}>
            <Link to={'/alunos/' + b.student}>{b.name}</Link> · {b.plan} ·{' '}
            {date(b.due)} · {currency(b.amount)} · {b.status}
          </p>
        ))}
      </details>
    </section>
  )
}
