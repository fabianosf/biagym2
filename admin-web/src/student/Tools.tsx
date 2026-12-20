import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { adminApi, studentApi, getApiBaseUrl, getAxiosErrorMessage } from '../services/api'
import type { Content } from './Commercial'
import { studentContent, type StudentWorkout } from './api'
import { TabsFrame, PublicShell } from './ui'

export type Details = {
  category: string
  image: string
  ingredients: string
  steps: string
  minutes: number | null
  servings: number | null
  target: number
  sets: number
  reps: string
  rest: number
  publish_at: string | null
  expires_at: string | null
  workout: string | null
}
type RecordRow = {
  id: number
  kind: string
  label: string
  day: string
  value: string
  key: string
  content_id: number
}
type Measure = { day: string; weight_kg: string | null; waist_cm: string | null; hip_cm: string | null }
const date = (s: string) => s.slice(0, 10).split('-').reverse().join('/')
const journal = '/commercial/journal/'
const card = 'ma-panel space-y-3'
const btn = 'ma-action'
const field = 'ma-field'

export function Banner() {
  const [banner, set] = useState<Content>()
  useEffect(() => {
    studentApi
      .get<Content[]>('/commercial/content/')
      .then((r) => set(r.data.find((x) => x.kind === 'banner')))
      .catch(() => {})
  }, [])
  if (!banner) return null
  return (
    <section className="mt-5 overflow-hidden rounded-3xl bg-[#50203e] text-white">
      {banner.image && <img className="w-full max-h-64 object-cover" alt="" src={banner.image} />}
      <div className="p-5">
        <h2 className="font-bold text-xl">{banner.title}</h2>
        <p className="whitespace-pre-wrap">{banner.body}</p>
      </div>
    </section>
  )
}

function Rest({ seconds }: { seconds: number }) {
  const [left, set] = useState(0)
  useEffect(() => {
    if (!left) return
    const id = setTimeout(() => set(left - 1), 1000)
    return () => clearTimeout(id)
  }, [left])
  return (
    <button type="button" className={btn} onClick={() => set(left ? 0 : seconds)}>
      {left ? 'Encerrar descanso · ' + left + ' s' : 'Descansar ' + seconds + ' s'}
    </button>
  )
}

export function Activities({ kind, content, today }: { kind: string; content: Content[]; today: string }) {
  const [rows, set] = useState<RecordRow[]>([])
  const [error, fail] = useState('')
  const [query, search] = useState('')
  const [category, filter] = useState('')
  const [fav, only] = useState(false)
  const [busy, lock] = useState(false)
  const [workouts, list] = useState<StudentWorkout[]>([])
  useEffect(() => {
    studentApi
      .get<RecordRow[]>(journal)
      .then((r) => set(r.data))
      .catch((e) => fail(getAxiosErrorMessage(e)))
    if (kind === 'calendar' || kind === 'exercise')
      studentContent
        .workouts()
        .then(list)
        .catch((e) => fail(getAxiosErrorMessage(e)))
  }, [kind])
  async function save(body: object, id?: number) {
    lock(true)
    fail('')
    try {
      const r = id
        ? await studentApi.delete(journal, { params: { id } })
        : await studentApi.post(journal, body)
      set(r.data)
    } catch (e) {
      fail(getAxiosErrorMessage(e))
    } finally {
      lock(false)
    }
  }
  const byKind = rows.filter((x) => x.kind === kind)
  const items = content.filter((x) => x.kind === kind)
  const favorite = (id: number) => rows.find((x) => x.kind === 'favorite' && x.content_id === id)
  const shopping = rows.filter((x) => x.kind === 'shopping')
  const shown = items.filter(
    (x) =>
      kind !== 'recipe' ||
      ((!fav || favorite(x.id)) &&
        (!category || x.category === category) &&
        (x.title + ' ' + x.ingredients).toLowerCase().includes(query.toLowerCase())),
  )
  return (
    <div className="space-y-4">
      {error && <p role="alert">{error}</p>}
      {kind === 'calendar' ? (
        <section className={card}>
          <h2>Planejar treino</h2>
          <form
            className="grid gap-3"
            onSubmit={(e) => {
              e.preventDefault()
              void save({ kind, ...Object.fromEntries(new FormData(e.currentTarget)) })
            }}
          >
            <input
              type="date"
              className={field}
              aria-label="Dia do treino"
              name="day"
              defaultValue={today}
              required
            />
            <select name="workout" required aria-label="Treino" className={field}>
              <option value="">Escolha o treino</option>
              {workouts.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.title}
                </option>
              ))}
            </select>
            <button className={btn} disabled={busy}>
              Agendar
            </button>
          </form>
          {byKind
            .slice()
            .reverse()
            .map((r) => (
              <div key={r.id} className="flex gap-3 justify-between">
                <Link to={'/aluno/treinos/' + r.key.split(':')[1]}>
                  {date(r.day)} · {r.label}
                </Link>
                <button disabled={busy} onClick={() => save({}, r.id)}>
                  Remover
                </button>
              </div>
            ))}
        </section>
      ) : (
        <>
          {kind === 'recipe' && (
            <div className={card}>
              <input
                type="search"
                className={field}
                placeholder="Receita ou ingrediente"
                value={query}
                onChange={(e) => search(e.target.value)}
              />
              <select
                aria-label="Categoria da receita"
                className={field}
                value={category}
                onChange={(e) => filter(e.target.value)}
              >
                <option value="">Todas as categorias</option>
                {Array.from(new Set(items.map((x) => x.category).filter(Boolean))).map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
              <label className="block">
                <input type="checkbox" checked={fav} onChange={(e) => only(e.target.checked)} /> Só favoritas
              </label>
              <details>
                <summary>Lista de compras ({shopping.length})</summary>
                {shopping.map((x) => (
                  <button
                    key={x.id}
                    disabled={busy}
                    className="block py-2 text-left"
                    onClick={() => save({}, x.id)}
                  >
                    ✓ Comprei · {x.label}
                  </button>
                ))}
              </details>
            </div>
          )}
          {!shown.length && <p>Nenhum item disponível.</p>}
          {shown.map((c) => {
            const logs = byKind.filter((r) => r.content_id === c.id)
            const done = logs.find((r) => r.day === today)
            return (
              <article className={card} key={c.id}>
                {c.image && (
                  <img
                    src={c.image}
                    alt={c.title}
                    loading="lazy"
                    className="w-full rounded-xl max-h-72 object-cover"
                  />
                )}
                <h2>{c.title}</h2>
                <p className="whitespace-pre-wrap">{c.body}</p>
                {c.video_url && (
                  <video
                    src={c.video_url}
                    controls
                    playsInline
                    preload="none"
                    className="w-full rounded-xl"
                  />
                )}
                {kind === 'recipe' && (
                  <>
                    <p>
                      {[c.category, c.minutes && c.minutes + ' min', c.servings && c.servings + ' porções']
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                    <button
                      disabled={busy}
                      className={btn}
                      onClick={() => save({ kind: 'favorite', content: c.id }, favorite(c.id)?.id)}
                    >
                      {favorite(c.id) ? 'Remover dos favoritos' : 'Favoritar receita'}
                    </button>
                    <h3>Ingredientes</h3>
                    {c.ingredients
                      .split('\n')
                      .map((x) => x.trim())
                      .filter(Boolean)
                      .map((value, i) => (
                        <button
                          key={i}
                          className="block text-left"
                          disabled={busy || shopping.some((x) => x.label === value)}
                          onClick={() => save({ kind: 'shopping', value })}
                        >
                          {shopping.some((x) => x.label === value) ? '✓ ' : '+ '}
                          {value}
                        </button>
                      ))}
                    <h3>Modo de preparo</h3>
                    <ol className="list-decimal pl-5">
                      {c.steps
                        .split('\n')
                        .filter(Boolean)
                        .map((v, i) => (
                          <li key={i}>{v}</li>
                        ))}
                    </ol>
                  </>
                )}
                {kind === 'challenge' && (
                  <>
                    <progress aria-label="Progresso" className="w-full" max={c.target} value={logs.length} />
                    <p>
                      {logs.length} de {c.target} dias {logs.length >= c.target ? '🏅 Desafio concluído' : ''}
                    </p>
                    <button
                      className={btn}
                      disabled={busy || (!done && logs.length >= c.target)}
                      onClick={() => save({ kind, content: c.id }, done?.id)}
                    >
                      {done ? 'Desmarcar hoje' : 'Registrar participação de hoje'}
                    </button>
                  </>
                )}
                {kind === 'exercise' && (
                  <>
                    {c.workout && (
                      <Link to={'/aluno/treinos/' + c.workout} className="underline">
                        {workouts.find((x) => x.id === c.workout)?.title || 'Ver treino'}
                      </Link>
                    )}
                    <p>
                      {c.sets} séries · {c.reps || 'Repetições livres'}
                    </p>
                    {c.rest > 0 && <Rest seconds={c.rest} />}
                    <form
                      className="flex gap-2"
                      onSubmit={(e) => {
                        e.preventDefault()
                        void save({ kind, content: c.id, value: new FormData(e.currentTarget).get('value') })
                      }}
                    >
                      <input
                        className={field}
                        name="value"
                        aria-label="Carga e repetições"
                        placeholder="Carga e repetições"
                        maxLength={200}
                        required
                      />
                      <button className={btn} disabled={busy}>
                        Salvar hoje
                      </button>
                    </form>
                    {logs.map((x) => (
                      <p key={x.id}>
                        {date(x.day)} · {x.value}
                      </p>
                    ))}
                  </>
                )}
              </article>
            )
          })}
        </>
      )}
    </div>
  )
}

export function Evolution({ measurements }: { measurements: Measure[] }) {
  const [metric, set] = useState<keyof Omit<Measure, 'day'>>('weight_kg')
  const values = measurements
    .filter((m) => m[metric])
    .slice(0, 12)
    .reverse()
  const max = Math.max(1, ...values.map((m) => Number(m[metric])))
  return (
    <div className={card}>
      <h2>Evolução</h2>
      <select
        className={field}
        aria-label="Indicador"
        value={metric}
        onChange={(e) => set(e.target.value as typeof metric)}
      >
        <option value="weight_kg">Peso (kg)</option>
        <option value="waist_cm">Cintura (cm)</option>
        <option value="hip_cm">Quadril (cm)</option>
      </select>
      {!values.length && <p>Sem registros para este indicador.</p>}
      {values.map((m) => (
        <div key={m.day} className="flex gap-2 items-center text-sm">
          <span>{date(m.day)}</span>
          <div className="flex-1">
            <div
              className="h-3 rounded-full bg-[#ab4770]"
              style={{ width: (100 * Number(m[metric])) / max + '%' }}
            />
          </div>
          {m[metric]}
        </div>
      ))}
    </div>
  )
}

export function Photos() {
  const [items, set] = useState<{ id: number; created: string }[]>([])
  const [error, fail] = useState('')
  const path = '/commercial/photos/'
  async function update(body?: FormData, id?: number) {
    fail('')
    try {
      const r = id
        ? await studentApi.delete(path + id + '/')
        : body
          ? await studentApi.post(path, body, { headers: { 'Content-Type': 'multipart/form-data' } })
          : await studentApi.get(path)
      set(r.data)
    } catch (e) {
      fail(getAxiosErrorMessage(e))
    }
  }
  useEffect(() => {
    void update()
  }, [])
  return (
    <details className={card}>
      <summary>Fotos privadas de evolução</summary>
      <form
        className="grid gap-3"
        onSubmit={(e) => {
          e.preventDefault()
          void update(new FormData(e.currentTarget))
        }}
      >
        <input
          className="max-w-full"
          type="file"
          name="file"
          accept="image/jpeg,image/png,image/webp"
          required
        />
        <label>
          <input required type="checkbox" name="consent" value="yes" /> Autorizo guardar esta foto no meu
          histórico privado. Posso apagá-la aqui.
        </label>
        <button className={btn}>Guardar foto</button>
      </form>
      {error && <p role="alert">{error}</p>}
      <div className="grid grid-cols-2 gap-3">
        {items.map((i) => (
          <div key={i.id}>
            <img alt={date(i.created)} src={getApiBaseUrl() + path + i.id + '/'} loading="lazy" />
            {date(i.created)}{' '}
            <button
              onClick={() => {
                if (confirm('Apagar foto?')) void update(undefined, i.id)
              }}
            >
              Apagar
            </button>
          </div>
        ))}
      </div>
    </details>
  )
}

type Ticket = { id: number; question: string; answer: string; user__email?: string }
export function Support({ admin = false }: { admin?: boolean }) {
  const [items, set] = useState<Ticket[]>([])
  const [error, fail] = useState('')
  const api = admin ? adminApi : studentApi
  async function load(body?: object) {
    try {
      const r = await api.request({ url: '/commercial/tickets/', method: body ? 'post' : 'get', data: body })
      set(r.data)
      fail('')
      return true
    } catch (e) {
      fail(getAxiosErrorMessage(e))
      return false
    }
  }
  useEffect(() => {
    void load()
  }, [])
  const form = (id?: number) => (
    <form
      className="grid gap-2"
      onSubmit={async (e) => {
        e.preventDefault()
        const el = e.currentTarget
        if (await load({ id, message: new FormData(el).get('message') })) el.reset()
      }}
    >
      <textarea
        className={field}
        name="message"
        placeholder={id ? 'Sua resposta' : 'Como podemos ajudar?'}
        required
        maxLength={1500}
      />
      <button className={btn}>{id ? 'Responder' : 'Enviar solicitação'}</button>
    </form>
  )
  return (
    <section className={card}>
      <h2>Atendimento</h2>
      {!admin && form()}
      {error && <p role="alert">{error}</p>}
      {!items.length && <p>Sem chamados.</p>}
      {items.map((x) => (
        <article key={x.id} className="border-t pt-3">
          <b>{x.user__email}</b>
          <p>{x.question}</p>
          {x.answer ? (
            <p className="font-semibold mt-2">{x.answer}</p>
          ) : admin ? (
            form(x.id)
          ) : (
            <p>Aguardando resposta</p>
          )}
        </article>
      ))}
    </section>
  )
}

export function Policy() {
  const [contact, set] = useState('')
  useEffect(() => {
    studentApi
      .get('/commercial/config/')
      .then((r) => set(r.data.contact))
      .catch(() => {})
  }, [])
  return (
    <PublicShell>
      <article className="px-6 py-16 space-y-5">
        <h1 className="text-2xl font-bold">Termos e privacidade</h1>
        <p>
          O acesso é individual. A assinatura mensal libera o catálogo publicado durante a vigência paga. O
          pagamento, a renovação e o cancelamento são geridos na Hubla. Excluir a conta não cancela cobranças
          externas.
        </p>
        <p>
          Usamos seu cadastro para autenticação e atendimento, dados de faturas para verificar acesso e
          registros de treino para acompanhar sua jornada. Há cookies de sessão e proteção de formulários.
        </p>
        <p>
          Medidas e fotos são opcionais. Você pode removê-las na Jornada. A administradora acompanha a
          atividade de treino e o atendimento. O aplicativo não oferece avaliação clínica individual.
        </p>
        <p>
          Em Perfil você pode exportar seus registros e encerrar a conta. A exclusão remove o histórico
          pessoal ativo e preserva registros de cobrança desvinculados do cadastro original. Cópias de
          segurança seguem a retenção do operador.
        </p>
        <p>Contato para privacidade: {contact || 'Atendimento no perfil da aluna'}</p>
        <Link className="underline" to="/aluno">
          Voltar ao início
        </Link>
      </article>
    </PublicShell>
  )
}

export function Account() {
  const [error, fail] = useState('')
  const [key, set] = useState('')
  useEffect(() => {
    studentApi
      .get('/commercial/config/')
      .then((r) => set(r.data.vapid))
      .catch(() => {})
  }, [])
  async function push(enable: boolean) {
    try {
      if (!enable) {
        await studentApi.delete('/commercial/push/')
        fail('Avisos desativados nos dispositivos da conta.')
        return
      }
      if (!navigator.serviceWorker?.controller || !window.PushManager)
        throw Error('Abra o aplicativo instalado em HTTPS.')
      const reg = await navigator.serviceWorker.ready
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key })
      await studentApi.post('/commercial/push/', sub.toJSON())
      fail('Notificações ativadas.')
    } catch (e) {
      fail(getAxiosErrorMessage(e))
    }
  }
  return (
    <TabsFrame>
      <div className="p-5 space-y-5">
        <h1 className="text-2xl font-bold">Conta e suporte</h1>
        <Link className="underline" to="/aluno/termos">
          Termos e privacidade
        </Link>
        <Editor />
        <Support />
        {key && (
          <div className="flex flex-wrap gap-2">
            <button className={btn} onClick={() => push(true)}>
              Ativar notificações
            </button>
            <button onClick={() => push(false)}>Desativar notificações</button>
          </div>
        )}
        <details className={card}>
          <summary>Excluir minha conta</summary>
          <p>
            Desative primeiro a renovação na Hubla. A exclusão apaga o histórico, inclusive fotos e medidas.
            Os registros financeiros são preservados sem seu cadastro ativo.
          </p>
          <form
            className="space-y-3"
            onSubmit={async (e) => {
              e.preventDefault()
              if (!confirm('Excluir definitivamente sua conta e histórico?')) return
              try {
                await studentApi.post('/commercial/close/', Object.fromEntries(new FormData(e.currentTarget)))
                location.replace('/aluno')
              } catch (err) {
                fail(getAxiosErrorMessage(err))
              }
            }}
          >
            <input className={field} required type="password" name="password" placeholder="Senha atual" />
            <input className={field} name="confirm" placeholder="Digite EXCLUIR" required pattern="EXCLUIR" />
            <button className="text-red-600 font-bold">Excluir definitivamente</button>
          </form>
        </details>
        {error && <p role="status">{error}</p>}
      </div>
    </TabsFrame>
  )
}

export function Team() {
  const [rows, set] = useState<{ email: string; groups__name: string }[]>([])
  const [error, fail] = useState('')
  async function load(body?: object) {
    try {
      set(
        (await adminApi.request({ url: '/commercial/team/', method: body ? 'post' : 'get', data: body }))
          .data,
      )
      fail('')
    } catch (e) {
      fail(getAxiosErrorMessage(e))
    }
  }
  useEffect(() => {
    void load()
  }, [])
  return (
    <section className={card}>
      <h2>Equipe editorial</h2>
      <p>
        Conceda acesso de edição por categoria a uma conta ativa. A profissional entra na área da aluna e abre
        Conta e suporte.
      </p>
      <form
        className="grid gap-3"
        onSubmit={(e) => {
          e.preventDefault()
          if (confirm('Alterar permissão editorial desta conta?'))
            void load(Object.fromEntries(new FormData(e.currentTarget)))
        }}
      >
        <input type="email" required placeholder="E-mail da profissional" name="email" className={field} />
        <select name="role" className={field}>
          <option>Nutricionista</option>
          <option>Treinadora</option>
          <option>Remover</option>
        </select>
        <button className={btn}>Atualizar permissão</button>
      </form>
      {error && <p role="alert">{error}</p>}
      {rows.map((r) => (
        <p key={r.email}>
          {r.email} · {r.groups__name}
        </p>
      ))}
    </section>
  )
}

function Editor() {
  const [data, set] = useState<{ kinds: string[]; items: Content[] }>()
  const [error, fail] = useState('')
  const [item, edit] = useState<Content>()
  const names: Record<string, string> = {
    recipe: 'Receita',
    nutrition: 'Nutrição',
    education: 'Educação',
    challenge: 'Desafio',
    habit: 'Hábito',
    exercise: 'Exercício',
  }
  async function load(method = 'get', id?: number, body?: object) {
    try {
      set(
        (await studentApi.request({ url: '/commercial/editorial/', method, params: { id }, data: body }))
          .data,
      )
      fail('')
      edit(undefined)
      return true
    } catch (e) {
      fail(getAxiosErrorMessage(e))
      return false
    }
  }
  useEffect(() => {
    void load()
  }, [])
  if (!data?.kinds.length) return null
  return (
    <section className={card}>
      <h2>Espaço editorial</h2>
      <form
        key={item?.id || 0}
        className="grid gap-2"
        onSubmit={async (e) => {
          e.preventDefault()
          const el = e.currentTarget
          const fields = new FormData(el)
          if (
            await load('post', item?.id, {
              ...Object.fromEntries(fields),
              published: fields.has('published'),
            })
          )
            el.reset()
        }}
      >
        <select className={field} name="kind" defaultValue={item?.kind}>
          {data.kinds.map((k) => (
            <option key={k} value={k}>
              {names[k]}
            </option>
          ))}
        </select>
        <input className={field} defaultValue={item?.title} name="title" required placeholder="Título" />
        <textarea className={field} defaultValue={item?.body} name="body" required placeholder="Conteúdo" />
        {data.kinds.includes('recipe') && (
          <>
            <textarea
              className={field}
              defaultValue={item?.ingredients}
              name="ingredients"
              placeholder="Ingredientes, um por linha"
            />
            <textarea
              className={field}
              defaultValue={item?.steps}
              name="steps"
              placeholder="Preparo, uma etapa por linha"
            />
          </>
        )}
        <label>
          <input type="checkbox" name="published" defaultChecked={item?.published} /> Publicar
        </label>
        <button className={btn}>Salvar conteúdo</button>
        {item && (
          <button type="button" onClick={() => edit(undefined)}>
            Cancelar
          </button>
        )}
      </form>
      {error && <p role="alert">{error}</p>}
      {data.items.map((x) => (
        <div className="flex gap-3" key={x.id}>
          <span className="flex-1">{x.title}</span>
          <button onClick={() => edit(x)}>Editar</button>
          <button
            onClick={() => {
              if (confirm('Excluir conteúdo?')) void load('delete', x.id)
            }}
          >
            Excluir
          </button>
        </div>
      ))}
    </section>
  )
}
