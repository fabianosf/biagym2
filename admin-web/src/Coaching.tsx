import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { adminApi, studentApi, getAxiosErrorMessage } from './services/api'
import './coaching.css'

export type Bill = {
  id: number
  name: string
  student: string
  plan: string
  amount: string
  due: string
  paid: string | null
  status: string
}
type RecordItem<T> = { id: number; created: string; data: T }
type Exercise = {
  title: string
  workout: string
  sets: number
  reps: number
  kg: string
}
type Data = {
  goal: number
  days: number
  medals: string[]
  bills: Bill[]
  track: {
    sequence: string[]
    track: string
    guidance: string
    professional: string
    approved: boolean
  } | null
  workouts: { id: string; title: string }[]
  prescriptions: Record<string, Exercise>
  messages: RecordItem<{ trainer: boolean; text: string }>[]
  measurements: RecordItem<{
    weight: string
    waist: string
    hip: string
    objective: string
  }>[]
  sessions: RecordItem<Exercise>[]
  audit: { created: string; kind: string; actor__email: string }[]
}
export const currency = (value: string | number) =>
  Number(value).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
export const date = (s: string) => s.slice(0, 10).split('-').reverse().join('/')
const stamp = (s: string) => new Date(s).toLocaleString('pt-BR')
export function download(data: Blob, name: string) {
  const url = URL.createObjectURL(data),
    a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
function Numeric({
  name,
  label,
  initial,
  min = 1,
  max = 999,
  step = 1,
}: {
  name: string
  label: string
  initial?: string | number
  min?: number
  max?: number
  step?: number
}) {
  return (
    <label>
      {label}
      <input
        required
        name={name}
        type="number"
        min={min}
        max={max}
        step={step}
        defaultValue={initial}
      />
    </label>
  )
}
function Stats({ ex }: { ex: Exercise }) {
  return (
    <span>
      {ex.sets} × {ex.reps} · {ex.kg} kg
    </span>
  )
}
function ExerciseFields({ ex }: { ex?: Exercise }) {
  return (
    <div className="grid grid-cols-3 gap-2">
      <Numeric name="sets" label="Séries" max={50} initial={ex?.sets} />
      <Numeric name="reps" label="Repetições" max={500} initial={ex?.reps} />
      <Numeric
        name="kg"
        label="Carga (kg)"
        min={0}
        step={0.01}
        initial={ex?.kg}
      />
    </div>
  )
}
const labels: Record<string, string> = {
  track: 'Programa',
  message: 'Mensagem',
  session: 'Treino',
  goal: 'Meta',
  prescription: 'Prescrição',
  invoice: 'Cobrança',
  payment: 'Pagamento',
  assessment: 'Avaliação',
  privacy: 'Pedido de exclusão',
  export: 'Exportação',
}
export function Coaching({
  student,
  phone,
  workout,
}: {
  student?: string
  phone?: string | null
  workout?: string
}) {
  const api = student ? adminApi : studentApi
  const path = student ? '/coaching/' + student + '/' : '/coaching/'
  const [data, set] = useState<Data>(),
    [busy, wait] = useState(false),
    [status, say] = useState('')
  useEffect(() => {
    let alive = true
    set(undefined)
    const load = () =>
      api
        .get<Data>(path)
        .then((r) => {
          if (alive) set(r.data)
        })
        .catch(() => {
          if (alive) say('Falha ao consultar a ficha.')
        })
    void load()
    const timer = window.setInterval(() => {
      if (!document.hidden && !workout) void load()
    }, 30000)
    return () => {
      alive = false
      clearInterval(timer)
    }
  }, [api, path, workout])
  async function submit(event: FormEvent<HTMLFormElement>, kind: string) {
    event.preventDefault()
    const form = event.currentTarget
    if (
      kind === 'privacy' &&
      !confirm('Enviar à administração um pedido de exclusão dos seus dados?')
    )
      return
    wait(true)
    say('')
    try {
      const result = await api.post(path, {
        kind,
        ...Object.fromEntries(new FormData(form)),
        ...(kind === 'track'
          ? { sequence: new FormData(form).getAll('sequence') }
          : {}),
      })
      if (kind === 'export')
        download(
          new Blob([JSON.stringify(result.data, null, 2)], {
            type: 'application/json',
          }),
          'meus-dados.json',
        )
      if (kind === 'message') form.reset()
      say(
        kind === 'privacy'
          ? 'Pedido enviado para análise.'
          : 'Registro concluído.',
      )
      set((await api.get<Data>(path)).data)
    } catch (err) {
      say(getAxiosErrorMessage(err, 'Confira os dados e tente novamente.'))
    } finally {
      wait(false)
    }
  }
  function action(kind: string, title: string, children?: ReactNode) {
    return (
      <form onSubmit={(e) => submit(e, kind)}>
        {children}
        <button disabled={busy}>{title}</button>
      </form>
    )
  }
  if (!data)
    return (
      <p className="text-sm" role="status">
        {status || 'Carregando ficha…'}
      </p>
    )
  const { goal, days, track, bills } = data
  const ex = workout ? data.prescriptions[workout] : undefined
  const number = phone?.replace(/\D/g, '')
  const recent = bills[0]
  if (workout)
    return (
      <section className="coach">
        <details>
          <summary>Registrar séries {ex && <Stats ex={ex} />}</summary>
          {action(
            'session',
            'Salvar execução',
            <>
              <input type="hidden" name="workout" value={workout} />
              <ExerciseFields ex={ex} />
            </>,
          )}
        </details>
        <output>{status}</output>
      </section>
    )
  return (
    <section className="coach">
      <h2 className="text-lg font-bold">Acompanhamento individual</h2>
      <p>
        Desafio semanal · {days} de {goal} dias com treino
      </p>
      <progress aria-label="Dias de treino na semana" className="coach-progress" max={goal || 1} value={days} />
      <div>
        {data.medals.map((m) => (
          <strong className="mr-3" key={m}>
            🏅 {m}
          </strong>
        ))}
      </div>
      <details>
        <summary>Meta e histórico de cargas</summary>
        {action(
          'goal',
          'Salvar meta',
          <Numeric
            key={goal}
            name="goal"
            label="Dias por semana"
            max={7}
            initial={goal}
          />,
        )}
        {student &&
          (data.workouts.length ? (
            action(
              'prescription',
              'Definir séries',
              <>
                <select required name="workout" aria-label="Treino">
                  {data.workouts.map((w) => (
                    <option value={w.id} key={w.id}>
                      {w.title}
                    </option>
                  ))}
                </select>
                <ExerciseFields />
              </>,
            )
          ) : (
            <p>Atribua um treino ativo para definir séries.</p>
          ))}
        {Object.values(data.prescriptions).map((x) => (
          <p key={x.workout}>
            Plano · {x.title} <Stats ex={x} />
          </p>
        ))}
        {data.sessions.map((x) => (
          <p key={x.id}>
            {stamp(x.created)} · {x.data.title} <Stats ex={x.data} />
          </p>
        ))}
      </details>
      <details>
        <summary>
          Mãe Atleta · {track?.track || 'Programas acompanhados'}
        </summary>
        {track ? (
          <>
            <b>
              {track.professional} ·{' '}
              {track.approved ? 'Liberado' : 'Em avaliação'}
            </b>
            <p className="whitespace-pre-wrap">{track.guidance}</p>
          </>
        ) : (
          <p>
            Retorno à atividade, fortalecimento e pós-parto dependem de
            avaliação e orientação profissional individual.
          </p>
        )}
        {track?.sequence.map((id) => {
          const w = data.workouts.find((x) => x.id === id)
          return (
            w && (
              <p key={id}>
                {student ? (
                  w.title
                ) : (
                  <Link to={'/aluno/treinos/' + id}>{w.title}</Link>
                )}
              </p>
            )
          )
        })}
        {student &&
          action(
            'track',
            'Atualizar programa',
            <>
              <select
                name="track"
                defaultValue={track?.track}
                aria-label="Programa"
              >
                <option>Retorno à atividade</option>
                <option>Fortalecimento</option>
                <option>Pós-parto</option>
              </select>
              <label>
                Treinos já atribuídos (selecione um ou mais)
                <select
                  required
                  multiple
                  name="sequence"
                  defaultValue={track?.sequence}
                >
                  {data.workouts.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.title}
                    </option>
                  ))}
                </select>
              </label>
              <input
                name="professional"
                placeholder="Profissional responsável"
                required
                defaultValue={track?.professional}
              />
              <textarea
                required
                name="guidance"
                placeholder="Etapas, treinos atribuídos e próxima revisão"
                defaultValue={track?.guidance}
              />
              <select
                name="approved"
                aria-label="Liberação"
                defaultValue={String(track?.approved ?? false)}
              >
                <option value="false">Em avaliação</option>
                <option value="true">Confirmo a liberação profissional</option>
              </select>
            </>,
          )}
      </details>
      <details>
        <summary>Mensagens · {data.messages.length}</summary>
        {number && (
          <a
            href={'https://wa.me/' + (number.length <= 11 ? '55' : '') + number}
            target="_blank"
            rel="noreferrer"
          >
            Abrir WhatsApp
          </a>
        )}
        {action(
          'message',
          'Enviar',
          <textarea
            required
            maxLength={1500}
            name="text"
            placeholder="Escreva sua mensagem"
          />,
        )}
        {data.messages.map((m) => (
          <p key={m.id}>
            <b>{m.data.trainer ? 'Treinadora' : 'Aluna'}</b> ·{' '}
            {stamp(m.created)}
            <br />
            {m.data.text}
          </p>
        ))}
      </details>
      <details>
        <summary>Avaliações e evolução</summary>
        {student &&
          action(
            'assessment',
            'Registrar avaliação',
            <>
              <input name="objective" required placeholder="Objetivo" />
              <Numeric name="weight" label="Peso (kg)" step={0.01} />
              <Numeric name="waist" label="Cintura (cm)" step={0.01} />
              <Numeric name="hip" label="Quadril (cm)" step={0.01} />
            </>,
          )}
        {data.measurements.map(({ id, created, data: m }) => (
          <div key={id}>
            {stamp(created)} · {m.objective}
            <p>
              {m.weight} kg · Cintura {m.waist} cm · Quadril {m.hip} cm
            </p>
            <meter
              aria-label="Peso"
              max={Math.max(
                ...data.measurements.map((x) => Number(x.data.weight)),
              )}
              value={Number(m.weight)}
              className="w-full"
            />
          </div>
        ))}
        {!data.measurements.length && <p>Sem avaliações registradas.</p>}
      </details>
      <details>
        <summary>Cobranças manuais {recent && '· ' + recent.status}</summary>
        {student &&
          action(
            'invoice',
            recent ? 'Registrar renovação' : 'Criar assinatura',
            <>
              <input
                required
                name="plan"
                placeholder="Plano"
                defaultValue={recent?.plan}
              />
              <Numeric
                name="amount"
                label="Valor (R$)"
                min={0.01}
                step={0.01}
                max={9999999}
                initial={recent?.amount}
              />
              <label>
                Vencimento
                <input type="date" required name="due" />
              </label>
            </>,
          )}
        {bills.map((b) => (
          <div key={b.id}>
            {b.plan} · {currency(b.amount)} · {date(b.due)} · {b.status}{' '}
            {b.paid && date(b.paid)}
            {student &&
              !b.paid &&
              action(
                'payment',
                'Confirmar recebimento',
                <input type="hidden" name="invoice" value={b.id} />,
              )}
          </div>
        ))}
        {!bills.length && <p>Nenhuma cobrança registrada.</p>}
      </details>
      {student ? (
        <details>
          <summary>Auditoria da ficha</summary>
          {data.audit.map((a, i) => (
            <p key={i}>
              {stamp(a.created)} · {a.actor__email} · {labels[a.kind]}
            </p>
          ))}
        </details>
      ) : (
        <details>
          <summary>Dados e privacidade</summary>
          <p>
            A equipe utiliza os registros da ficha para acompanhar treinos,
            avaliações e pagamentos. Peça correções por mensagem. Pedidos de
            exclusão passam pela administração.
          </p>
          {action('export', 'Baixar meus registros')}
          {action('privacy', 'Solicitar exclusão')}
        </details>
      )}
      <output role="status">{status}</output>
    </section>
  )
}
