import { Activities, Evolution, Photos, type Details } from './Tools'
import { useSignOut } from '../hooks/useSignOut'
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { getAxiosErrorMessage, studentApi } from '../services/api'
import { useStudentAuthStore } from '../store/studentAuthStore'
import { AthleteMark, Back, PrimaryButton, PublicShell, TabsFrame } from './ui'

export type Content = Details & {
  id: number
  kind: string
  title: string
  body: string
  video_url: string
  published: boolean
}
export const kinds: Record<string, string> = {
  exercise: 'Exercícios',
  recipe: 'Receitas',
  nutrition: 'Nutrição',
  education: 'Educação',
  challenge: 'Desafios',
  habit: 'Hábitos',
}
export type Membership = {
  commercial_mode: boolean
  has_access: boolean
  paid_until: string | null
  auto_renew: boolean | null
  checkout_url: string
  status: string
}
type PublicConfig = { commercial_mode: boolean; checkout_url: string }
const field =
  'w-full rounded-xl border border-[var(--aluno-line)] bg-[var(--aluno-card)] px-3 py-2.5 text-[var(--aluno-text)]'
const card = 'rounded-2xl border border-[var(--aluno-line)] bg-[var(--aluno-card)] p-4'
const link = 'font-bold text-[var(--aluno-accent)] underline'
const niceDate = (date: string) =>
  new Date(date).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })

export function useCommercialConfig() {
  const [config, setConfig] = useState<PublicConfig | null>(null)
  useEffect(() => {
    studentApi
      .get<PublicConfig>('/commercial/config/')
      .then((r) => setConfig(r.data))
      .catch(() => setConfig(null))
  }, [])
  return config
}

export function MembershipPanel({ data, refresh }: { data: Membership; refresh: () => void }) {
  const { busy, signOut } = useSignOut(
    useStudentAuthStore((s) => s.logout),
    '/aluno',
  )
  return (
    <div className="px-5 py-8 space-y-5">
      <AthleteMark className="mx-auto h-28" />
      <h1 className="text-2xl font-extrabold">Minha assinatura</h1>
      <div className={card}>
        <p className="font-bold text-lg">{data.has_access ? 'Acesso liberado' : 'Assinatura necessária'}</p>
        {data.paid_until && <p>Período pago até {niceDate(data.paid_until)}</p>}
        {data.auto_renew === false && (
          <p>Renovação automática desativada. O acesso permanece durante o período pago.</p>
        )}
        {!data.has_access && (
          <p className="mt-2 text-[var(--aluno-muted)]">
            Assine para liberar treinos, nutrição, hábitos e acompanhamento. Use o mesmo e-mail no checkout.
          </p>
        )}
      </div>
      {data.checkout_url && (
        <a
          href={data.checkout_url}
          target="_blank"
          rel="noopener noreferrer"
          className="block rounded-xl bg-[var(--aluno-accent)] p-3 text-center font-bold text-white"
        >
          {data.has_access ? 'Ver oferta' : 'Assinar / renovar na Hubla'}
        </a>
      )}
      {!data.checkout_url && !data.has_access && (
        <p>Checkout ainda indisponível. Entre em contato com a Mãe Atleta.</p>
      )}
      <PrimaryButton onClick={refresh}>Atualizar status do pagamento</PrimaryButton>
      <p className="text-sm text-[var(--aluno-muted)]">
        Cancelamentos, cobranças, cupons e solicitações de reembolso são tratados na Hubla. A confirmação é
        sincronizada com o aplicativo.
      </p>
      <Link className={link} to="/aluno/perfil">
        Meu perfil
      </Link>
      <button className="block font-semibold" onClick={signOut} disabled={busy}>
        Sair
      </button>
    </div>
  )
}

export function CommercialGate({
  children,
  allowUnpaid = false,
}: {
  children: React.ReactNode
  allowUnpaid?: boolean
}) {
  const [membership, setMembership] = useState<Membership | null>(null)
  const [error, setError] = useState('')
  const refresh = () => {
    setError('')
    studentApi
      .get<Membership>('/commercial/membership/')
      .then((r) => setMembership(r.data))
      .catch((e) => {
        setMembership(null)
        setError(getAxiosErrorMessage(e))
      })
  }
  useEffect(() => {
    refresh()
    const interval = window.setInterval(refresh, 30000)
    return () => window.clearInterval(interval)
  }, [])
  if (allowUnpaid) return <>{children}</>
  if (error)
    return (
      <PublicShell>
        <div className="p-5 space-y-4">
          <p role="alert">{error}</p>
          <PrimaryButton onClick={refresh}>Tentar novamente</PrimaryButton>
        </div>
      </PublicShell>
    )
  if (!membership)
    return (
      <PublicShell>
        <p className="p-5">Verificando acesso…</p>
      </PublicShell>
    )
  if (membership.commercial_mode && !membership.has_access)
    return (
      <PublicShell>
        <MembershipPanel data={membership} refresh={refresh} />
      </PublicShell>
    )
  return <>{children}</>
}

export function MembershipScreen() {
  const [data, setData] = useState<Membership | null>(null)
  const [error, setError] = useState('')
  const refresh = () => {
    setError('')
    studentApi
      .get<Membership>('/commercial/membership/')
      .then((r) => setData(r.data))
      .catch((e) => setError(getAxiosErrorMessage(e)))
  }
  useEffect(refresh, [])
  return (
    <>
      <div className="p-4">
        <Back variant="plain" to="/aluno" />
      </div>
      {error && (
        <p role="alert" className="p-4">
          {error}
        </p>
      )}
      {data ? <MembershipPanel data={data} refresh={refresh} /> : <p className="p-4">Carregando…</p>}
    </>
  )
}

export function EmailScreen({ register = false }: { register?: boolean }) {
  const config = useCommercialConfig()
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  return (
    <PublicShell>
      <form
        className="px-6 py-10 space-y-4"
        onSubmit={async (e) => {
          e.preventDefault()
          setBusy(true)
          setNotice('')
          try {
            const r = await studentApi.post(register ? '/commercial/register/' : '/commercial/recover/', {
              email,
              name,
            })
            setNotice(r.data.detail)
          } catch (e) {
            setNotice(getAxiosErrorMessage(e))
          } finally {
            setBusy(false)
          }
        }}
      >
        <AthleteMark className="mx-auto h-32" />
        <h1 className="text-2xl font-extrabold">{register ? 'Crie sua conta' : 'Recupere sua senha'}</h1>
        <p className="text-[var(--aluno-muted)]">
          Informe seu e-mail. Você receberá um link seguro para definir sua senha.
        </p>
        {register && (
          <label className="block">
            Nome
            <input
              className={field}
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              maxLength={150}
            />
          </label>
        )}
        <label className="block">
          E-mail
          <input
            className={field}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            type="email"
            autoComplete="email"
          />
        </label>
        {register && (
          <label className="block text-sm">
            <input required type="checkbox" /> Li e aceito os{' '}
            <Link to="/aluno/termos" className={link}>
              termos e o aviso de privacidade
            </Link>
            .
          </label>
        )}
        <PrimaryButton type="submit" disabled={busy}>
          {busy ? 'Enviando…' : 'Enviar link'}
        </PrimaryButton>
        {notice && <p role="status">{notice}</p>}
        {register && config?.checkout_url && (
          <a className={link} href={config.checkout_url} target="_blank" rel="noopener noreferrer">
            Conhecer a assinatura mensal
          </a>
        )}
        <Link className="block font-semibold" to="/aluno">
          Voltar ao login
        </Link>
      </form>
    </PublicShell>
  )
}

export function ResetScreen() {
  const [params] = useSearchParams()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  return (
    <PublicShell>
      <form
        className="px-6 py-10 space-y-4"
        onSubmit={async (e) => {
          e.preventDefault()
          if (password !== confirm) {
            setNotice('As senhas não conferem.')
            return
          }
          setBusy(true)
          try {
            const { data } = await studentApi.post('/commercial/reset/', {
              uid: params.get('uid'),
              token: params.get('token'),
              password,
            })
            setNotice(data.detail)
            setDone(true)
            setPassword('')
            setConfirm('')
          } catch (e) {
            setNotice(getAxiosErrorMessage(e))
          } finally {
            setBusy(false)
          }
        }}
      >
        <AthleteMark className="mx-auto h-28" />
        <h1 className="text-xl font-extrabold">Defina sua senha</h1>
        {!done && (
          <>
            <p>Use pelo menos 10 caracteres, incluindo letras maiúsculas, minúsculas e números.</p>
            <label className="block">
              Nova senha
              <input
                className={field}
                type="password"
                autoComplete="new-password"
                minLength={10}
                maxLength={128}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>
            <label className="block">
              Confirme a senha
              <input
                className={field}
                type="password"
                autoComplete="new-password"
                required
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
              />
            </label>
            <PrimaryButton type="submit" disabled={busy}>
              Salvar senha
            </PrimaryButton>
          </>
        )}
        {notice && <p role="status">{notice}</p>}
        <Link className={link} to="/aluno">
          Ir para o login
        </Link>
      </form>
    </PublicShell>
  )
}

type Measure = {
  id: number
  day: string
  weight_kg: string | null
  waist_cm: string | null
  hip_cm: string | null
}
type Wellness = {
  habit_history: { day: string; habit__title: string }[]
  day: string
  week_start: string
  sessions: number
  goal: number | null
  weekly_percent: number | null
  checked_habits: number[]
  measurements: Measure[]
}
export function WellnessScreen() {
  const [data, setData] = useState<Wellness | null>(null)
  const [content, setContent] = useState<Content[]>([])
  const [params, setParams] = useSearchParams()
  const kind =
    Object.prototype.hasOwnProperty.call(kinds, params.get('area') || '') ||
    ['calendar', 'measurement'].includes(params.get('area') || '')
      ? params.get('area')!
      : 'habit'
  const setKind = (value: string) => setParams({ area: value })
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [goal, setGoal] = useState('')
  const [measure, setMeasure] = useState({ weight_kg: '', waist_cm: '', hip_cm: '' })
  const [editing, setEditing] = useState<Measure | null>(null)
  const [editError, setEditError] = useState('')
  const load = async () => {
    try {
      const [w, c] = await Promise.all([
        studentApi.get<Wellness>('/commercial/wellness/'),
        studentApi.get<Content[]>('/commercial/content/'),
      ])
      setData(w.data)
      setGoal(w.data.goal?.toString() || '')
      setContent(c.data)
    } catch (e) {
      setMessage(getAxiosErrorMessage(e))
    }
  }
  useEffect(() => {
    void load()
  }, [])
  const change = async (body: object) => {
    setBusy(true)
    setMessage('')
    try {
      const r = await studentApi.post<Wellness>('/commercial/wellness/', body)
      setData(r.data)
      setMessage('Registro salvo.')
    } catch (e) {
      setMessage(getAxiosErrorMessage(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <TabsFrame>
      <div className="px-4 py-6 space-y-4">
        <h1 className="text-3xl font-extrabold">Minha jornada</h1>
        <p className="text-[var(--aluno-muted)] text-sm">Cuide de você no seu ritmo.</p>
        {!data && !message && <p role="status">Carregando sua jornada…</p>}
        {!data && message && (
          <button className={link} onClick={() => void load()}>
            Tentar novamente
          </button>
        )}
        <div className={card}>
          <h2 className="font-bold">Meta semanal</h2>
          {data && (
            <>
              <p className="mt-2 text-sm">
                {data.sessions} sessões concluídas{data.goal ? ' de ' + data.goal : ''} nesta semana (segunda
                a domingo).
              </p>
              {data.weekly_percent !== null && (
                <>
                  <progress className="w-full mt-2" value={data.weekly_percent} max={100} />
                  <p className="font-bold">{data.weekly_percent}%</p>
                </>
              )}
            </>
          )}
          <form
            className="flex gap-2 mt-3 items-end"
            onSubmit={(e) => {
              e.preventDefault()
              void change({ kind: 'goal', sessions: Number(goal) })
            }}
          >
            <label className="flex-1 text-sm">
              Minha meta pessoal
              <input
                className={field}
                type="number"
                min="1"
                max="21"
                required
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
              />
            </label>
            <button disabled={busy} className={link}>
              Salvar
            </button>
          </form>
        </div>
        <div className="flex flex-wrap gap-2">
          {Object.entries({ ...kinds, measurement: 'Medidas', calendar: 'Agenda' }).map(([key, label]) => (
            <button
              key={key}
              aria-pressed={kind === key}
              onClick={() => setKind(key)}
              className={
                'rounded-full px-3 py-2 text-sm font-semibold border ' +
                (kind === key ? 'bg-[var(--aluno-accent)] text-white' : 'border-[var(--aluno-line)]')
              }
            >
              {label}
            </button>
          ))}
        </div>
        {['recipe', 'exercise', 'calendar', 'challenge'].includes(kind) && data ? (
          <Activities key={kind} content={content} kind={kind} today={data.day} />
        ) : kind === 'measurement' ? (
          <div className={card}>
            <h2 className="font-bold mb-3">Registrar medidas (opcional)</h2>
            <form
              className="space-y-2"
              onSubmit={async (e) => {
                e.preventDefault()
                await change({
                  kind: 'measurement',
                  ...Object.fromEntries(Object.entries(measure).map(([k, v]) => [k, v === '' ? null : v])),
                })
              }}
            >
              {(['weight_kg', 'waist_cm', 'hip_cm'] as const).map((key, i) => (
                <label className="block text-sm" key={key}>
                  {['Peso (kg)', 'Cintura (cm)', 'Quadril (cm)'][i]}
                  <input
                    type="number"
                    step=".01"
                    min="1"
                    max="500"
                    className={field}
                    value={measure[key]}
                    onChange={(e) => setMeasure({ ...measure, [key]: e.target.value })}
                  />
                </label>
              ))}
              <PrimaryButton type="submit" disabled={busy}>
                Salvar medidas de hoje
              </PrimaryButton>
            </form>
            <Evolution measurements={data?.measurements || []} />
            <Photos />
            <h3 className="font-bold mt-5">Histórico</h3>
            {data?.measurements.map((m) => (
              <div key={m.id} className="border-t border-[var(--aluno-line)] py-3 text-sm">
                <b>{m.day}</b>
                {editing?.id === m.id ? (
                  <form
                    className="space-y-2 mt-2"
                    onSubmit={async (event) => {
                      event.preventDefault()
                      setBusy(true)
                      setEditError('')
                      setMessage('')
                      try {
                        const r = await studentApi.patch<Wellness>(
                          '/commercial/wellness/',
                          {
                            weight_kg: editing.weight_kg || null,
                            waist_cm: editing.waist_cm || null,
                            hip_cm: editing.hip_cm || null,
                          },
                          { params: { measurement: editing.id } },
                        )
                        setData(r.data)
                        setEditing(null)
                        setMessage('Medida atualizada.')
                      } catch (error) {
                        setEditError(getAxiosErrorMessage(error))
                      } finally {
                        setBusy(false)
                      }
                    }}
                  >
                    {(['weight_kg', 'waist_cm', 'hip_cm'] as const).map((key, i) => (
                      <label className="block" key={key}>
                        {['Peso (kg)', 'Cintura (cm)', 'Quadril (cm)'][i]}
                        <input
                          type="number"
                          step=".01"
                          min="1"
                          max="500"
                          className={field}
                          value={editing[key] ?? ''}
                          onChange={(event) => setEditing({ ...editing, [key]: event.target.value })}
                        />
                      </label>
                    ))}
                    {editError && <p role="alert">{editError}</p>}
                    <div className="flex gap-4">
                      <button type="submit" className={link} disabled={busy}>Salvar alterações</button>
                      <button type="button" className={link} disabled={busy} onClick={() => setEditing(null)}>Cancelar</button>
                    </div>
                  </form>
                ) : (
                  <>
                    <p>
                      {m.weight_kg ? m.weight_kg + ' kg · ' : ''}
                      {m.waist_cm ? 'Cintura ' + m.waist_cm + ' cm · ' : ''}
                      {m.hip_cm ? 'Quadril ' + m.hip_cm + ' cm' : ''}
                    </p>
                    <button type="button" className={link} disabled={busy} onClick={() => { setEditing(m); setEditError('') }}>
                      Editar
                    </button>{' '}
                    <button
                      type="button"
                      className={link}
                      disabled={busy}
                      onClick={async () => {
                        if (!window.confirm('Excluir esta medida?')) return
                        try {
                          const r = await studentApi.delete<Wellness>('/commercial/wellness/', {
                            params: { measurement: m.id },
                          })
                          setData(r.data)
                        } catch (e) {
                          setMessage(getAxiosErrorMessage(e))
                        }
                      }}
                    >
                      Excluir
                    </button>
                  </>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-3">
            {kind === 'habit' && <p className="text-sm">Checklist de hoje · {data?.day}</p>}
            {kind === 'habit' && data && (
              <details className={card}>
                <summary>Histórico mensal de hábitos</summary>
                {Array.from(new Set(data.habit_history.map((x) => x.day.slice(0, 7)))).map((month) => (
                  <details key={month}>
                    <summary>
                      {month.split('-').reverse().join('/')} ·{' '}
                      {data.habit_history.filter((x) => x.day.startsWith(month)).length} marcações
                    </summary>
                    {data.habit_history
                      .filter((x) => x.day.startsWith(month))
                      .map((x, i) => (
                        <p key={i}>
                          {x.day.split('-').reverse().join('/')} · {x.habit__title}
                        </p>
                      ))}
                  </details>
                ))}
              </details>
            )}
            {content
              .filter((c) => c.kind === kind)
              .map((c) => (
                <article key={c.id} className={card}>
                  {kind === 'habit' ? (
                    <label className="flex gap-3 items-center font-bold">
                      <input
                        type="checkbox"
                        disabled={busy || !data}
                        checked={data?.checked_habits.includes(c.id) || false}
                        onChange={(e) =>
                          void change({ kind: 'habit', habit: c.id, checked: e.target.checked })
                        }
                      />
                      {c.title}
                    </label>
                  ) : (
                    <h2 className="font-bold">{c.title}</h2>
                  )}
                  <p className="whitespace-pre-wrap text-sm mt-2">{c.body}</p>
                  {c.video_url && (
                    <video
                      src={c.video_url}
                      className="mt-3 w-full rounded-xl"
                      controls
                      playsInline
                      preload="metadata"
                    />
                  )}
                </article>
              ))}
            {data && content.filter((c) => c.kind === kind).length === 0 && (
              <p className="text-sm text-[var(--aluno-muted)]">
                Ainda não há conteúdos publicados nesta seção.
              </p>
            )}
          </div>
        )}
        {message && <p role="status">{message}</p>}
      </div>
    </TabsFrame>
  )
}

export function EditProfileScreen() {
  const user = useStudentAuthStore((s) => s.user)
  const hydrate = useStudentAuthStore((s) => s.hydrateSession)
  const [first, setFirst] = useState(user?.first_name || '')
  const [last, setLast] = useState(user?.last_name || '')
  const [notice, setNotice] = useState('')
  return (
    <TabsFrame>
      <form
        className="p-5 space-y-4"
        onSubmit={async (e) => {
          e.preventDefault()
          try {
            await studentApi.patch('/users/' + user?.id + '/', { first_name: first, last_name: last })
            setNotice('Perfil atualizado.')
            await hydrate()
          } catch (e) {
            setNotice(getAxiosErrorMessage(e))
          }
        }}
      >
        <h1 className="text-2xl font-bold">Editar perfil</h1>
        <label className="block">
          Nome
          <input
            className={field}
            value={first}
            onChange={(e) => setFirst(e.target.value)}
            required
            maxLength={150}
          />
        </label>
        <label className="block">
          Sobrenome
          <input className={field} value={last} onChange={(e) => setLast(e.target.value)} maxLength={150} />
        </label>
        <p>{user?.email}</p>
        <button
          type="button"
          className={link}
          onClick={async () => {
            try {
              const r = await studentApi.get('/commercial/privacy/export/')
              const url = URL.createObjectURL(
                new Blob([JSON.stringify(r.data, null, 2)], { type: 'application/json' }),
              )
              const a = document.createElement('a')
              a.href = url
              a.download = 'meus-dados-mae-atleta.json'
              a.click()
              setTimeout(() => URL.revokeObjectURL(url), 1000)
            } catch (e) {
              setNotice(getAxiosErrorMessage(e))
            }
          }}
        >
          Baixar meus dados pessoais
        </button>
        <PrimaryButton type="submit">Salvar perfil</PrimaryButton>
        {notice && <p role="status">{notice}</p>}
      </form>
    </TabsFrame>
  )
}
