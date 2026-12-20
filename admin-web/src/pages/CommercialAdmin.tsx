import Finance from './Finance'
import { Support, Team } from '../student/Tools'
import { type StudentWorkout } from '../student/api'
import { useEffect, useState } from 'react'
import { Users, CheckCircle2, Activity, Dumbbell, Search } from 'lucide-react'
import { MainLayout } from '../layouts/MainLayout'
import { adminApi, getAxiosErrorMessage } from '../services/api'
import { type Content, kinds } from '../student/Commercial'

const field = 'w-full border border-gray-300 dark:border-gray-700 rounded-lg bg-transparent px-3 py-2'
const action = 'rounded-lg px-4 py-2 font-semibold bg-primary-600 text-white disabled:opacity-50'
const card = 'rounded-2xl bg-[var(--app-card)] border border-gray-200 dark:border-gray-700 p-5 shadow-sm'
type Subscriber = {
  id: string
  name: string
  email: string
  account_status: string
  paid_until: string | null
  auto_renew: boolean | null
  payment_status: string
  has_paid_access: boolean
}
type Stats = {
  total: number
  active: number
  shown: number
  workout_sessions_7d: number
  engaged_7d: number
  subscribers: Subscriber[]
  filtered: number
  page: number
  page_size: number
}
const invoiceLabels: Record<string, string> = {
  paid: 'Paga',
  refunded: 'Reembolsada',
  failed: 'Falhou',
  expired: 'Expirada',
  disputed: 'Em disputa',
  canceled: 'Cancelada',
  chargeback: 'Estornada',
  none: 'Sem fatura',
}
const categories = { ...kinds, banner: 'Banner' }
const localTime = (s: string | null) =>
  s
    ? new Date(new Date(s).getTime() - new Date(s).getTimezoneOffset() * 60000).toISOString().slice(0, 16)
    : ''
const empty: Omit<Content, 'id'> = {
  category: '',
  image: '',
  ingredients: '',
  steps: '',
  minutes: null,
  servings: null,
  target: 1,
  sets: 3,
  reps: '',
  rest: 60,
  publish_at: null,
  expires_at: null,
  workout: null,
  kind: 'recipe',
  title: '',
  body: '',
  video_url: '',
  published: false,
}

export default function CommercialAdmin() {
  const [workouts, setWorkouts] = useState<StudentWorkout[]>([])
  useEffect(() => {
    const controller = new AbortController()
    async function catalog() {
      const items: StudentWorkout[] = []
      for (let page = 1; ; page++) {
        const { data } = await adminApi.get('/workouts/', { params: { page }, signal: controller.signal })
        items.push(...(data.results || data.workouts || data))
        if (!data.next) break
      }
      setWorkouts(items)
    }
    catalog().catch(() => {
      if (!controller.signal.aborted) setNotice('Não foi possível consultar os treinos.')
    })
    return () => controller.abort()
  }, [])
  const [tab, setTab] = useState('content')
  const [content, setContent] = useState<Content[]>([])
  const [stats, setStats] = useState<Stats | null>(null)
  const [editing, setEditing] = useState<number | null>(null)
  const [draft, setDraft] = useState(empty)
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [title, setTitle] = useState('')
  const [message, setMessage] = useState('')
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('')
  const [access, setAccess] = useState('')
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const load = async () => {
    try {
      const [c, s] = await Promise.all([
        adminApi.get<Content[]>('/commercial/content/'),
        adminApi.get<Stats>('/commercial/subscribers/'),
      ])
      setContent(c.data)
      setStats(s.data)
    } catch (e) {
      setNotice(getAxiosErrorMessage(e))
    }
  }
  useEffect(() => {
    adminApi
      .get<Content[]>('/commercial/content/')
      .then((r) => setContent(r.data))
      .catch((e) => setNotice(getAxiosErrorMessage(e)))
  }, [])
  useEffect(() => {
    let alive = true
    setLoading(true)
    const timer = setTimeout(() => {
      adminApi
        .get<Stats>('/commercial/subscribers/', { params: { search, access, page } })
        .then((r) => {
          if (alive) setStats(r.data)
        })
        .catch((e) => {
          if (alive) setNotice(getAxiosErrorMessage(e))
        })
        .finally(() => {
          if (alive) setLoading(false)
        })
    }, 250)
    return () => {
      alive = false
      clearTimeout(timer)
    }
  }, [search, access, page])
  const clear = () => {
    setEditing(null)
    setDraft(empty)
  }
  const upload = async (file: File, image = false) => {
    setBusy(true)
    try {
      const form = new FormData()
      form.append('file', file)
      form.append('folder', 'workouts')
      const r = await adminApi.post('/media/upload/', form, {
        timeout: 900000,
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      setDraft((old) => ({ ...old, [image ? 'image' : 'video_url']: r.data.url }))
      setNotice('Arquivo enviado. Salve o conteúdo para publicá-lo.')
    } catch (e) {
      setNotice(getAxiosErrorMessage(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <MainLayout title="Gestão comercial" subtitle="Administre sua comunidade Mãe Atleta">
      <div className="space-y-6 max-w-[1400px] mx-auto">
        {stats && (
          <section className="grid grid-cols-2 xl:grid-cols-4 gap-3">
            {[
              { label: 'Contas cadastradas', value: stats.total, Icon: Users },
              { label: 'Assinantes ativas', value: stats.active, Icon: CheckCircle2 },
              { label: 'Treinos nos últimos 7 dias', value: stats.workout_sessions_7d, Icon: Dumbbell },
              { label: 'Alunas engajadas em 7 dias', value: stats.engaged_7d, Icon: Activity },
            ].map(({ label, value, Icon }) => (
              <div key={label} className={card}>
                <Icon size={22} className="text-primary-600 mb-3" />
                <p className="text-sm opacity-75">{label}</p>
                <p className="text-3xl font-bold mt-2 tabular-nums">{value}</p>
              </div>
            ))}
          </section>
        )}
        {loading && !stats && <p role="status">Carregando indicadores…</p>}
        <div className="flex gap-2 flex-wrap">
          {[
            ['content', 'Conteúdos'],
            ['subscribers', 'Assinantes'],
            ['notifications', 'Notificações'],
            ['finance', 'Financeiro'],
            ['support', 'Atendimento'],
            ['team', 'Equipe'],
            ['videos', 'Vídeos'],
          ].map(([key, label]) => (
            <button
              key={key}
              onClick={() => {
                setTab(key)
                setNotice('')
              }}
              aria-pressed={tab === key}
              className={
                tab === key
                  ? action
                  : 'rounded-xl px-4 py-2 border border-gray-200 dark:border-gray-700 font-semibold'
              }
            >
              {label}
            </button>
          ))}
        </div>
        {notice && (
          <p role="status" className={card}>
            {notice}
          </p>
        )}
        {tab === 'finance' && <Finance />}
        {tab === 'support' && <Support admin />}
        {tab === 'team' && <Team />}
        {tab === 'videos' && (
          <section className="grid md:grid-cols-2 gap-4">
            {[...content, ...workouts]
              .filter((x) => x.video_url)
              .map((x) => (
                <article className={card} key={x.id}>
                  <h2>{x.title}</h2>
                  <video className="w-full rounded-xl" src={x.video_url} controls preload="none" />
                </article>
              ))}
            {![...content, ...workouts].some((x) => x.video_url) && <p>Sem vídeos cadastrados.</p>}
          </section>
        )}
        {tab === 'content' && (
          <div className="grid lg:grid-cols-2 gap-5">
            <form
              className={card + ' space-y-3'}
              onSubmit={async (e) => {
                e.preventDefault()
                setBusy(true)
                try {
                  if (editing) await adminApi.patch('/commercial/content/' + editing + '/', draft)
                  else await adminApi.post('/commercial/content/', draft)
                  clear()
                  setNotice('Conteúdo salvo.')
                  await load()
                } catch (e) {
                  setNotice(getAxiosErrorMessage(e))
                } finally {
                  setBusy(false)
                }
              }}
            >
              <h2 className="text-xl font-bold">{editing ? 'Editar conteúdo' : 'Novo conteúdo'}</h2>
              <label className="block">
                Categoria
                <select
                  className={field}
                  value={draft.kind}
                  onChange={(e) => setDraft({ ...draft, kind: e.target.value })}
                >
                  {Object.entries(categories).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                Título
                <input
                  className={field}
                  required
                  maxLength={200}
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                />
              </label>
              <label className="block">
                Conteúdo
                <textarea
                  rows={8}
                  className={field}
                  value={draft.body}
                  onChange={(e) => setDraft({ ...draft, body: e.target.value })}
                />
              </label>
              <label className="block">
                Capa ou foto
                <input
                  type="file"
                  className="block max-w-full"
                  accept="image/jpeg,image/png,image/webp"
                  disabled={busy}
                  onChange={(e) => {
                    const f = e.target.files?.[0]
                    if (f) void upload(f, true)
                  }}
                />
              </label>
              {draft.image && (
                <div>
                  <img alt="Prévia" src={draft.image} className="max-h-36 rounded-xl" />
                  <button type="button" onClick={() => setDraft({ ...draft, image: '' })}>
                    Remover foto
                  </button>
                </div>
              )}
              {draft.kind === 'recipe' && (
                <>
                  <label className="block">
                    Categoria
                    <input
                      className={field}
                      value={draft.category}
                      maxLength={70}
                      onChange={(e) => setDraft({ ...draft, category: e.target.value })}
                    />
                  </label>
                  {(['ingredients', 'steps'] as const).map((k) => (
                    <label className="block" key={k}>
                      {k === 'ingredients' ? 'Ingredientes' : 'Etapas do preparo'} · um por linha
                      <textarea
                        className={field}
                        rows={4}
                        value={draft[k]}
                        onChange={(e) => setDraft({ ...draft, [k]: e.target.value })}
                      />
                    </label>
                  ))}
                </>
              )}
              {draft.kind === 'exercise' && (
                <>
                  <label className="block">
                    Treino
                    <select
                      className={field}
                      value={draft.workout || ''}
                      onChange={(e) => setDraft({ ...draft, workout: e.target.value || null })}
                    >
                      <option value="">Avulso</option>
                      {workouts.map((w) => (
                        <option value={w.id} key={w.id}>
                          {w.title}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Repetições
                    <input
                      className={field}
                      value={draft.reps}
                      onChange={(e) => setDraft({ ...draft, reps: e.target.value })}
                    />
                  </label>
                </>
              )}
              {(
                [
                  ['minutes', 'Preparo em minutos', 'recipe'],
                  ['servings', 'Porções', 'recipe'],
                  ['target', 'Meta em dias', 'challenge'],
                  ['sets', 'Séries', 'exercise'],
                  ['rest', 'Descanso em segundos', 'exercise'],
                ] as const
              )
                .filter((x) => x[2] === draft.kind)
                .map(([k, label]) => (
                  <label className="block" key={k}>
                    {label}
                    <input
                      className={field}
                      type="number"
                      min={k === 'rest' ? 0 : 1}
                      max={30000}
                      required
                      value={draft[k] ?? ''}
                      onChange={(e) => setDraft({ ...draft, [k]: e.target.value ? +e.target.value : null })}
                    />
                  </label>
                ))}
              {(['publish_at', 'expires_at'] as const).map((k) => (
                <label className="block" key={k}>
                  {k === 'publish_at' ? 'Disponível a partir de' : 'Encerrar em'} (opcional)
                  <input
                    type="datetime-local"
                    className={field}
                    value={localTime(draft[k])}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        [k]: e.target.value ? new Date(e.target.value).toISOString() : null,
                      })
                    }
                  />
                </label>
              ))}
              <label className="block">
                URL HTTPS do vídeo
                <input
                  className={field}
                  value={draft.video_url}
                  onChange={(e) => setDraft({ ...draft, video_url: e.target.value })}
                />
              </label>
              <label className="block text-sm">
                Ou enviar vídeo (até 512 MB)
                <input
                  className="block mt-1"
                  type="file"
                  accept="video/mp4,video/webm,video/quicktime"
                  disabled={busy}
                  onChange={(e) => {
                    if (e.target.files?.[0]) void upload(e.target.files[0])
                  }}
                />
              </label>
              <label className="flex gap-2 items-center">
                <input
                  type="checkbox"
                  checked={draft.published}
                  onChange={(e) => setDraft({ ...draft, published: e.target.checked })}
                />{' '}
                Publicar para assinantes
              </label>
              <div className="flex gap-2">
                <button className={action} disabled={busy}>
                  Salvar
                </button>
                <button type="button" onClick={clear}>
                  Limpar
                </button>
              </div>
            </form>
            <section className="space-y-3">
              <h2 className="font-bold text-xl">Biblioteca de conteúdos</h2>
              <select
                aria-label="Filtrar categoria"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                className={field}
              >
                <option value="">Todas</option>
                {Object.entries(categories).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
              {content
                .filter((c) => !filter || filter === c.kind)
                .map((c) => (
                  <article key={c.id} className={card}>
                    <p
                      className={
                        'text-xs font-semibold ' +
                        (c.published ? 'text-emerald-700 dark:text-emerald-300' : 'text-gray-500')
                      }
                    >
                      {categories[c.kind as keyof typeof categories]} ·{' '}
                      {c.published
                        ? c.publish_at && Date.parse(c.publish_at) > Date.now()
                          ? 'Agendado'
                          : c.expires_at && Date.parse(c.expires_at) <= Date.now()
                            ? 'Encerrado'
                            : 'Publicado'
                        : 'Rascunho'}
                    </p>
                    <h3 className="font-bold">{c.title}</h3>
                    <p className="line-clamp-2 text-sm">{c.body}</p>
                    <div className="flex gap-4 mt-3">
                      <button
                        className="text-primary-600 font-semibold"
                        onClick={() => {
                          setEditing(c.id)
                          setDraft(c)
                        }}
                      >
                        Editar
                      </button>
                      <button
                        className="text-red-600"
                        disabled={busy}
                        onClick={async () => {
                          if (!window.confirm('Excluir este conteúdo?')) return
                          setBusy(true)
                          try {
                            await adminApi.delete('/commercial/content/' + c.id + '/')
                            if (editing === c.id) clear()
                            await load()
                          } catch (e) {
                            setNotice(getAxiosErrorMessage(e))
                          } finally {
                            setBusy(false)
                          }
                        }}
                      >
                        Excluir
                      </button>
                    </div>
                  </article>
                ))}
              {content.length === 0 && <p>Nenhum conteúdo cadastrado.</p>}
            </section>
          </div>
        )}
        {tab === 'subscribers' && (
          <section className="space-y-4">
            {stats && (
              <>
                <p className="text-sm">
                  Status sincronizado da Hubla. Cancelamentos e reembolsos são realizados no painel da
                  plataforma de pagamento.
                </p>
                <div className="flex flex-col sm:flex-row gap-3">
                  <label className="flex items-center gap-2 flex-1">
                    <Search size={18} />
                    <input
                      className={field}
                      aria-label="Buscar assinante"
                      placeholder="Buscar nome ou e-mail"
                      value={search}
                      onChange={(e) => {
                        setSearch(e.target.value)
                        setPage(1)
                      }}
                    />
                  </label>
                  <select
                    className={field + ' sm:max-w-48'}
                    aria-label="Filtrar acesso"
                    value={access}
                    onChange={(e) => {
                      setAccess(e.target.value)
                      setPage(1)
                    }}
                  >
                    <option value="">Todos os acessos</option>
                    <option value="active">Acesso ativo</option>
                    <option value="inactive">Sem acesso</option>
                  </select>
                </div>
                {loading && <p role="status">Atualizando lista…</p>}
                <div className={card + ' overflow-x-auto'}>
                  <table className="w-full text-sm text-left min-w-[720px]">
                    <thead>
                      <tr>
                        {['Aluna', 'Conta', 'Última fatura', 'Acesso pago até', 'Renovação'].map((h) => (
                          <th key={h} className="p-2">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {stats.subscribers.map((s) => (
                        <tr key={s.id} className="border-t dark:border-gray-700">
                          <td className="p-2">
                            <a className="font-semibold text-primary-600" href={'/alunos/' + s.id}>
                              {s.name || s.email}
                            </a>
                            <p>{s.email}</p>
                          </td>
                          <td className="p-2">
                            <span
                              className={
                                'rounded-full px-2 py-1 whitespace-nowrap text-xs font-semibold ' +
                                (s.has_paid_access
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-gray-100 text-gray-700')
                              }
                            >
                              {s.has_paid_access ? 'Acesso ativo' : 'Sem acesso'}
                            </span>
                          </td>
                          <td className="p-2">{invoiceLabels[s.payment_status] || s.payment_status}</td>
                          <td className="p-2">
                            {s.paid_until ? new Date(s.paid_until).toLocaleString('pt-BR') : '—'}
                          </td>
                          <td className="p-2">
                            {s.auto_renew === null ? '—' : s.auto_renew ? 'Ativa' : 'Desativada'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {!loading && stats.filtered === 0 && (
                  <p className="py-6 text-center">Nenhuma assinante encontrada.</p>
                )}
                <div className="flex flex-wrap gap-3 justify-between items-center">
                  <p className="text-sm">
                    {stats.filtered} resultado(s) · Página {stats.page} de{' '}
                    {Math.max(1, Math.ceil(stats.filtered / stats.page_size))}
                  </p>
                  <div className="flex gap-2">
                    <button
                      className={action}
                      disabled={loading || stats.page <= 1}
                      onClick={() => setPage(stats.page - 1)}
                    >
                      Anterior
                    </button>
                    <button
                      className={action}
                      disabled={loading || stats.page * stats.page_size >= stats.filtered}
                      onClick={() => setPage(stats.page + 1)}
                    >
                      Próxima
                    </button>
                  </div>
                </div>
              </>
            )}
          </section>
        )}
        {tab === 'notifications' && (
          <form
            className={card + ' max-w-xl space-y-4'}
            onSubmit={async (e) => {
              e.preventDefault()
              if (!window.confirm('Enviar este aviso às alunas com acesso?')) return
              setBusy(true)
              try {
                const r = await adminApi.post('/commercial/broadcast/', { title, message })
                setNotice('Aviso enviado a ' + r.data.sent + ' assinantes.')
                setTitle('')
                setMessage('')
              } catch (e) {
                setNotice(getAxiosErrorMessage(e))
              } finally {
                setBusy(false)
              }
            }}
          >
            <h2 className="font-bold text-xl">Enviar aviso no aplicativo</h2>
            <label className="block">
              Título
              <input
                className={field}
                value={title}
                maxLength={200}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </label>
            <label className="block">
              Mensagem
              <textarea
                className={field}
                rows={5}
                maxLength={2500}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                required
              />
            </label>
            <button disabled={busy} className={action}>
              Enviar aviso
            </button>
          </form>
        )}
      </div>
    </MainLayout>
  )
}
