import {Banner} from './Tools'
import { useSignOut } from '../hooks/useSignOut'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { format, formatDistanceToNow, startOfMonth, endOfMonth, eachDayOfInterval, getDay, isSameDay } from 'date-fns'
import { enUS, ptBR } from 'date-fns/locale'
import {
  Bell, ChevronRight, HeartPulse, BookOpen, Salad, Clock, Dumbbell, Flame, Heart, Home, KeyRound, Lock, Play, Search, Settings, Shield, Share2, Star, Trophy,
} from 'lucide-react'
import { getAxiosErrorMessage, studentApi } from '../services/api'
import { usePreferencesStore } from '../store/preferencesStore'
import { useStudentAuthStore } from '../store/studentAuthStore'
import { LEVEL, TYPE, studentContent, type HistoryItem, type StudentProgram, type StudentWorkout, type UserStats, type AppNotification } from './api'
import { useStudentCopy } from './copy'
import { StreakAchievements } from './StreakAchievements'
import { filterWorkouts } from './workoutFilters'
import { AthleteMark, Back, Cover, EmptyState, PrimaryButton, Ring, StudentBell, TabsFrame, useShellTheme, setStudentTheme } from './ui'

function useLoad<T>(loader: () => Promise<T>, fallback: T, key?: string) {
  const [data, setData] = useState<T>(fallback)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [tick, setTick] = useState(0)
  useEffect(() => {
    let alive = true
    setLoading(true)
    setError('')
    loader()
      .then((value) => { if (alive) setData(value) })
      .catch(() => { if (alive) setError('Não foi possível carregar.') })
      .finally(() => { if (alive) setLoading(false) })
    return () => { alive = false }
  }, [tick, key])
  return { data, loading, error, setData, reload: () => setTick((n) => n + 1) }
}

function LoadError({ message, onRetry, retryLabel }: { message: string; onRetry: () => void; retryLabel: string }) {
  return (
    <div className="mt-6 rounded-2xl border border-[var(--aluno-line)] bg-[var(--aluno-card)] p-4">
      <p className="text-[var(--aluno-accent)] text-sm">{message}</p>
      <button type="button" onClick={onRetry} className="mt-3 text-sm font-bold text-[var(--aluno-accent)]">{retryLabel}</button>
    </div>
  )
}

export function HomeScreen() {
  const { t } = useStudentCopy()
  const user = useStudentAuthStore((s) => s.user)
  const { data, loading, error, reload } = useLoad(() => studentContent.dashboard(), null)
  const name = user?.first_name || data?.user.first_name || t.home.fallback
  const next = data?.next_workout || data?.workouts.find((w) => !w.is_completed)
  const {data: weekly} = useLoad(() => studentApi.get<{sessions:number; goal:number|null; weekly_percent:number|null}>('/commercial/wellness/').then(r=>r.data), null)
  return (
    <TabsFrame>
      <div className="px-4 pt-6 pb-6 max-w-5xl mx-auto">
        <div className="flex items-center gap-3">
          <div className="flex-1 min-w-0">
            <h1 className="text-3xl font-extrabold break-words">{t.home.hello}, {name}</h1>
            <p className="text-[var(--aluno-muted)] text-sm mt-1">{t.home.subtitle}</p>
          </div>
          <Link aria-label="Meu perfil" to="/aluno/perfil" className="w-14 h-14 rounded-full border-2 border-[var(--aluno-accent)] overflow-hidden bg-[var(--aluno-card)] flex items-center justify-center font-extrabold text-[var(--aluno-accent)]">
            {data?.user.avatar_url ? <img src={data.user.avatar_url} alt="" className="w-full h-full object-cover" /> : name.slice(0, 1)}
          </Link>
        </div>
        <Banner/>
        <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[[HeartPulse, 'Hábitos', 'habit'], [Salad, 'Receitas', 'recipe'], [BookOpen, 'Aprenda', 'education'], [Trophy, 'Desafios', 'challenge']].map(([Icon,label,key]) => {
            const TileIcon = Icon as typeof HeartPulse
            return <Link key={String(key)} to={'/aluno/jornada?area='+key} className="flex items-center gap-3 rounded-2xl border border-[var(--aluno-line)] bg-[var(--aluno-card)] p-4 font-semibold text-sm"><span className="text-[var(--aluno-accent)]"><TileIcon size={22}/></span>{String(label)}</Link>
          })}
        </div>
        {weekly && <Link to="/aluno/jornada" className="flex items-center gap-4 mt-4 rounded-2xl border border-[var(--aluno-line)] bg-[var(--aluno-card)] p-4">
          <Ring percent={weekly.weekly_percent || 0}/><div className="flex-1"><p className="font-bold">Sua semana</p><p className="text-sm text-[var(--aluno-muted)]">{weekly.sessions} {weekly.sessions===1?'treino concluído':'treinos concluídos'}{weekly.goal?' de '+weekly.goal:' · Defina sua meta'}</p></div><span className="font-bold text-[var(--aluno-accent)]">{weekly.weekly_percent!==null?weekly.weekly_percent+'%':<ChevronRight size={18}/>}</span>
        </Link>}
        {loading && <p className="text-[var(--aluno-muted)] mt-8">{t.home.loading}</p>}
        {error && <LoadError message={t.home.error} onRetry={reload} retryLabel={t.common.retry} />}
        {data && !error && (
          <>
            {!next && data.workouts.length > 0 && (
              <p className="mt-6 text-sm text-[var(--aluno-muted)]">{t.home.allDone}</p>
            )}
            {next && (
              <Link to={`/aluno/treinos/${next.id}`} className="mt-6 flex items-center gap-4 bg-gradient-to-br from-[#6D2649] to-[#43213F] text-white rounded-3xl p-4 md:p-6">
                <Cover src={next.thumbnail_url} video={next.video_url} className="w-20 h-24 md:w-40 md:h-32 rounded-2xl" />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold">{t.home.continue}</p>
                  <p className="font-extrabold text-lg md:text-2xl leading-tight line-clamp-3 break-words">{next.title}</p>
                  <p className="text-xs text-[#F7F7FA]/75">{next.duration_minutes} min</p>
                </div>
                <span className="w-9 h-9 rounded-full bg-[#F7F7FA] text-[var(--aluno-plum)] flex items-center justify-center"><Play size={16} /></span>
              </Link>
            )}
            <div className="flex items-center justify-between mt-6 mb-3">
              <h2 className="font-extrabold text-lg">{t.home.highlights}</h2>
              <Link to="/aluno/treinos" className="text-[var(--aluno-accent)] text-sm font-bold flex items-center">{t.home.seeAll} <ChevronRight size={16} /></Link>
            </div>
            {data.workouts.length === 0 ? <p className="text-[var(--aluno-muted)] text-sm">{t.home.noWorkouts}</p> : (
              <div className={data.workouts.length === 1 ? "grid max-w-md" : "grid grid-cols-2 lg:grid-cols-4 gap-3"}>
                {data.workouts.slice(0, 4).map((w) => (
                  <Link key={w.id} to={`/aluno/treinos/${w.id}`} className="bg-[var(--aluno-card)] border border-[var(--aluno-line)] rounded-2xl overflow-hidden">
                    <Cover src={w.thumbnail_url} video={w.video_url} className="h-28 md:h-36 w-full" />
                    <div className="p-2.5">
                      <p className="font-extrabold text-sm line-clamp-2 break-words">{w.title}</p>
                      <p className="text-xs text-[var(--aluno-muted)] line-clamp-2 min-h-8">{w.description}</p>
                      <div className="flex items-center gap-1 mt-1 text-xs text-[var(--aluno-muted)]">
                        <Ring percent={w.is_completed ? 100 : 0} />
                        <span className="text-[var(--aluno-accent)] font-bold">{w.is_completed ? 100 : 0}%</span>
                        <Clock size={12} /> {w.duration_minutes} min
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
            <div className="flex items-center justify-between mt-6 mb-3">
              <h2 className="font-extrabold text-lg">{t.home.programs}</h2>
              <Link to="/aluno/programas" className="text-[var(--aluno-accent)] text-sm font-bold flex items-center">{t.home.seeAll} <ChevronRight size={16} /></Link>
            </div>
            <div className="flex gap-3 overflow-x-auto pb-2">
              {data.programs.length === 0 && <p className="text-[var(--aluno-muted)] text-sm">{t.home.noPrograms}</p>}
              {data.programs.map((p) => (
                <Link key={p.id} to={`/aluno/programas/${p.id}`} className="min-w-[150px] md:min-w-[220px] bg-[var(--aluno-card)] border border-[var(--aluno-line)] rounded-2xl overflow-hidden">
                  <Cover src={p.cover_image} className="h-20 w-full" />
                  <p className="p-2 text-sm font-bold truncate">{p.title}</p>
                </Link>
              ))}
            </div>
          </>
        )}
      </div>
    </TabsFrame>
  )
}

const CHIPS = ['casa', 'academia', 'hiit', 'forca', 'mobilidade'] as const

export function WorkoutsScreen() {
  const { t } = useStudentCopy()
  const { data, loading, error, reload } = useLoad(() => studentContent.workouts(), [] as StudentWorkout[])
  const [q, setQ] = useState('')
  const [type, setType] = useState('')
  const [level, setLevel] = useState('')
  const [duration, setDuration] = useState('')
  const [durationError, setDurationError] = useState(false)
  const rows = durationError ? [] : filterWorkouts(data, {
    search: q,
    type,
    level,
    maxDuration: duration === '' ? null : Number(duration),
  })
  const chipLabel = (key: string) => (key === 'hiit' ? 'HIIT' : t.workouts[key as 'casa' | 'academia' | 'forca' | 'mobilidade'])
  return (
    <TabsFrame>
      <div className="px-4 pt-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-extrabold">{t.workouts.title}</h1>
          <StudentBell />
        </div>
        <label className="mt-4 flex items-center gap-2 h-11 px-3 rounded-xl bg-[var(--aluno-card)] border border-[var(--aluno-line)] text-[var(--aluno-muted)]">
          <Search size={16} aria-hidden />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.workouts.search} aria-label={t.workouts.search} className="bg-transparent flex-1 outline-none text-[var(--aluno-text)] placeholder:text-[var(--aluno-muted)]" />
        </label>
        <div className="flex gap-2 overflow-x-auto py-4">
          {CHIPS.map((key) => (
            <button key={key} type="button" aria-pressed={type === key} onClick={() => setType(type === key ? '' : key)} className={`px-3 h-9 rounded-full text-sm font-bold whitespace-nowrap ${type === key ? 'bg-[#84294E] text-white' : 'bg-[var(--aluno-card)] text-[var(--aluno-text)]'}`}>{chipLabel(key)}</button>
          ))}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pb-4 text-sm">
          <div>
            <label htmlFor="workout-level" className="font-semibold">{t.workouts.level}</label>
            <select id="workout-level" value={level} onChange={(event) => setLevel(event.target.value)} className="block w-full mt-1 rounded-xl border border-[var(--aluno-line)] bg-[var(--aluno-card)] text-[var(--aluno-text)] px-3 py-2">
              <option value="">{t.programs.levels.todos}</option>
              <option value="iniciante">{t.programs.levels.iniciante}</option>
              <option value="intermediario">{t.programs.levels.intermediario}</option>
              <option value="avancado">{t.programs.levels.avancado}</option>
            </select>
          </div>
          <div>
            <label htmlFor="workout-duration" className="font-semibold">{t.workouts.maxDuration}</label>
            <input
              id="workout-duration"
              type="number"
              min="1"
              step="1"
              value={duration}
              onChange={(event) => {
                setDuration(event.target.value)
                setDurationError(!event.target.validity.valid)
              }}
              aria-invalid={durationError}
              aria-describedby={durationError ? 'duration-error' : undefined}
              placeholder={t.workouts.anyDuration}
              className="block w-full mt-1 rounded-xl border border-[var(--aluno-line)] bg-[var(--aluno-card)] text-[var(--aluno-text)] px-3 py-2"
            />
          </div>
          {durationError && <p id="duration-error" role="alert" className="text-red-600 sm:col-span-2">{t.workouts.durationError}</p>}
        </div>
        {loading && <p className="text-[var(--aluno-muted)]">{t.workouts.loading}</p>}
        {error && <LoadError message={t.workouts.error} onRetry={reload} retryLabel={t.common.retry} />}
        <div className="grid md:grid-cols-2 gap-3 pb-4">
          {rows.map((w) => (
            <Link key={w.id} to={`/aluno/treinos/${w.id}`} className="flex gap-3 bg-[var(--aluno-card)] border border-[var(--aluno-line)] rounded-2xl p-3">
              <div className="flex-1">
                <p className="font-extrabold">{w.title}</p>
                <p className="text-xs text-[var(--aluno-muted)] mt-1">{TYPE[w.type || ''] || w.type} · {LEVEL[w.level] || w.level}</p>
                <p className="text-xs text-[var(--aluno-accent)] mt-2 flex items-center gap-2">
                  <Clock size={12} /> {w.duration_minutes} min
                  {w.is_completed && <span className="font-bold text-[var(--aluno-berry)]">{t.workouts.done}</span>}
                </p>
              </div>
              <div className="relative w-28 h-20">
                <Cover src={w.thumbnail_url} video={w.video_url} className="w-full h-full rounded-xl" />
                <span className="absolute right-1 bottom-1 w-7 h-7 rounded-full bg-[#84294E] text-white flex items-center justify-center"><Play size={14} /></span>
              </div>
            </Link>
          ))}
          {!loading && !error && data.length === 0 && (
            <EmptyState icon={<Dumbbell size={24} />} title={t.workouts.emptyAll} />
          )}
          {!loading && !error && !durationError && data.length > 0 && rows.length === 0 && (
            <EmptyState icon={<Search size={24} />} title={t.workouts.empty} />
          )}
        </div>
      </div>
    </TabsFrame>
  )
}

function programLevel(level: string, labels: { iniciante: string; intermediario: string; avancado: string; todos: string }) {
  return labels[level as keyof typeof labels] || level
}

function workoutCount(n: number, one: string, many: string) {
  return `${n} ${n === 1 ? one : many}`
}

export function ProgramsScreen() {
  const { t } = useStudentCopy()
  const navigate = useNavigate()
  const { data, loading, error, reload } = useLoad(() => studentContent.programs(), [] as StudentProgram[])
  return (
    <div className="px-4 pt-4 pb-8">
      <Back to="/aluno" variant="plain" />
      <h1 className="text-2xl font-extrabold mt-3">{t.programs.title}</h1>
      {loading && <p className="text-[var(--aluno-muted)] mt-4">{t.programs.loading}</p>}
      {error && <LoadError message={t.programs.error} onRetry={reload} retryLabel={t.common.retry} />}
      {!loading && !error && data.length === 0 && (
        <EmptyState
          icon={<Dumbbell size={24} />}
          title={t.programs.empty}
          actionLabel={t.programs.seeWorkouts}
          onAction={() => navigate('/aluno/treinos')}
        />
      )}
      <div className="space-y-3 mt-4">
        {data.map((p) => {
          const pct = Math.min(100, Math.round(p.progress_percentage || 0))
          const total = p.total_workouts || 0
          return (
            <Link key={p.id} to={`/aluno/programas/${p.id}`} className="block bg-[var(--aluno-card)] border border-[var(--aluno-line)] rounded-2xl overflow-hidden">
              <Cover src={p.cover_image} className="h-32 w-full" />
              <div className="p-3">
                <p className="font-extrabold">{p.title}</p>
                {p.description && <p className="text-xs text-[var(--aluno-muted)] line-clamp-2 mt-1">{p.description}</p>}
                <p className="text-xs text-[var(--aluno-muted)] mt-1">
                  {p.duration_weeks} {t.programs.weeks} · {programLevel(p.level, t.programs.levels)} · {workoutCount(total, t.programs.workout, t.programs.workouts)}
                </p>
                <div className="h-1.5 bg-[var(--aluno-track)] rounded-full mt-3"><div className="h-1.5 bg-[var(--aluno-accent)] rounded-full" style={{ width: `${pct}%` }} /></div>
                <p className="text-[var(--aluno-accent)] text-xs mt-1">{pct}% {t.programs.donePct}</p>
              </div>
            </Link>
          )
        })}
      </div>
    </div>
  )
}

export function ProgramDetailScreen() {
  const { t } = useStudentCopy()
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const [program, setProgram] = useState<StudentProgram | null>(null)
  const [workouts, setWorkouts] = useState<StudentWorkout[]>([])
  const [workoutsReady, setWorkoutsReady] = useState(false)
  useEffect(() => {
    setWorkoutsReady(false)
    studentContent.program(id).then(setProgram).catch(() => setProgram(null))
    studentContent.programWorkouts(id).then(setWorkouts).catch(() => setWorkouts([])).finally(() => setWorkoutsReady(true))
  }, [id])
  const done = workouts.filter((w) => w.is_completed).length
  const pct = workouts.length ? Math.round((done / workouts.length) * 100) : 0
  const next = workouts.find((w) => !w.is_completed)
  if (!program) return <div className="p-6 text-[var(--aluno-muted)]">{t.programs.loading}</div>
  return (
    <div>
      <div className="relative h-64">
        <Cover src={program.cover_image} className="absolute inset-0 w-full h-full" />
        <div className="absolute inset-0 bg-gradient-to-t from-[var(--aluno-bg)] to-transparent" />
        <div className="absolute top-4 left-4"><Back /></div>
      </div>
      <div className="px-4 pb-8 -mt-6 relative">
        <h1 className="text-2xl font-extrabold">{program.title}{program.duration_weeks ? ` · ${program.duration_weeks} ${t.programs.weeks}` : ''}</h1>
        <p className="text-[var(--aluno-muted)] text-sm mt-1">{program.description}</p>
        <div className="mt-4 bg-[var(--aluno-card)] border border-[var(--aluno-line)] rounded-2xl p-4">
          <div className="flex justify-between text-sm gap-2"><span>{t.programs.progress}</span><span>{done} {t.programs.of} {workoutCount(workouts.length, t.programs.workout, t.programs.workouts)}</span></div>
          <div className="h-2 bg-[var(--aluno-track)] rounded-full mt-3"><div className="h-2 bg-[var(--aluno-accent)] rounded-full" style={{ width: `${pct}%` }} /></div>
          <p className="text-[var(--aluno-accent)] text-sm mt-2">{pct}% {t.programs.donePct}</p>
        </div>
        {workoutsReady && next && (
          <div className="mt-4">
            <PrimaryButton onClick={() => navigate(`/aluno/treinos/${next.id}`)}>{t.programs.continue}</PrimaryButton>
          </div>
        )}
        {workoutsReady && workouts.length > 0 && !next && (
          <p className="text-sm text-[var(--aluno-muted)] mt-4">{t.programs.finished}</p>
        )}
        <h2 className="font-extrabold mt-5 mb-3">{t.programs.list}</h2>
        <div className="space-y-2">
          {workouts.map((w) => (
            <Link key={w.id} to={`/aluno/treinos/${w.id}`} className="flex items-center gap-3 bg-[var(--aluno-card)] border border-[var(--aluno-line)] rounded-2xl p-2">
              <Cover src={w.thumbnail_url} video={w.video_url} className="w-16 h-14 rounded-xl" />
              <div className="flex-1">
                <p className="font-bold text-sm">{w.title}</p>
                <p className="text-xs text-[var(--aluno-muted)]">{w.duration_minutes} {t.programs.min}</p>
                <p className={`text-xs ${w.is_completed ? 'text-emerald-400' : 'text-[var(--aluno-muted)]'}`}>{w.is_completed ? t.programs.completed : t.programs.pending}</p>
              </div>
              <span className="w-9 h-9 rounded-full bg-[#84294E] text-white flex items-center justify-center"><Play size={16} /></span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}

export function WorkoutDetailScreen() {
  const { t } = useStudentCopy()
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const { data, error } = useLoad(() => studentContent.workout(id), null as StudentWorkout | null, id)
  if (error || data === null && !error) {
    if (!data && error) return <div className="p-6"><Back variant="plain" /><p className="text-[var(--aluno-accent)] mt-4">{error}</p></div>
  }
  if (!data) return <div className="p-6 text-[var(--aluno-muted)]">{t.workout.loading}</div>
  const gear = data.equipment || []
  const typeLabel = t.workouts[data.type as 'casa' | 'academia' | 'forca' | 'mobilidade'] || TYPE[data.type || ''] || data.type || 'TREINO'
  return (
    <div className="pb-6">
      <div className="relative h-80">
        <Cover src={data.thumbnail_url} video={data.video_url} className="absolute inset-0 w-full h-full" />
        <div className="absolute inset-0 bg-gradient-to-t from-[var(--aluno-bg)] via-transparent to-black/20" />
        <div className="absolute top-4 left-4"><Back /></div>
        <div className="absolute bottom-4 left-4 right-4">
          <p className="text-[var(--aluno-accent)] text-xs font-extrabold tracking-wide">{String(typeLabel).toUpperCase()}</p>
          <h1 className="text-3xl font-extrabold leading-tight">{data.title}</h1>
          <p className="text-sm mt-2 text-[var(--aluno-text)] flex gap-3">
            <span>{data.duration_minutes} {t.workout.min}</span>
            <span>{programLevel(data.level, t.programs.levels)}</span>
            {data.calories_estimate ? <span>~ {data.calories_estimate} kcal</span> : null}
          </p>
        </div>
      </div>
      <div className="mx-4 flex flex-wrap gap-3 mt-4"><Link className="ma-action" to="/aluno/jornada?area=calendar">Planejar treino</Link><Link className="ma-action" to="/aluno/jornada?area=exercise">Exercícios e cargas</Link></div>
      {gear.length > 0 && (
        <div className="mx-4 mt-4 bg-[var(--aluno-card)] border border-[var(--aluno-line)] rounded-2xl p-4">
          <p className="font-extrabold mb-3">{t.workout.gear}</p>
          <div className="grid grid-cols-4 gap-2 text-center text-xs text-[var(--aluno-muted)]">
            {gear.slice(0, 4).map((item) => <div key={item}><div className="mx-auto mb-1 w-10 h-10 rounded-full border border-[var(--aluno-accent)] text-[var(--aluno-accent)] flex items-center justify-center"><Dumbbell size={16} /></div>{item}</div>)}
          </div>
        </div>
      )}
      <div className="px-4 mt-4">
        <h2 className="font-extrabold text-lg">{t.workout.description}</h2>
        <p className="text-[var(--aluno-muted)] text-sm mt-2 leading-6">{data.description || data.instructions || t.workout.follow}</p>
        <div className="mt-5">
          <PrimaryButton onClick={() => navigate(`/aluno/player/${data.id}`)}><span className="inline-flex items-center gap-2"><Play size={18} /> {t.workout.start}</span></PrimaryButton>
        </div>
      </div>
    </div>
  )
}


export function PlayerScreen() {
  const { t } = useStudentCopy()
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const { data, error: loadError, reload } = useLoad(() => studentContent.workout(id), null as StudentWorkout | null, id)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [fav, setFav] = useState(false)
  const [videoBroken, setVideoBroken] = useState(false)
  const [videoKey, setVideoKey] = useState(0)
  const [elapsedSec, setElapsedSec] = useState(0)
  const [paused, setPaused] = useState(true)
  const videoRef = useRef<HTMLVideoElement>(null)
  const [resumeAttempt, setResumeAttempt] = useState(0)
  const [resumeReady, setResumeReady] = useState(false)
  const [restored, setRestored] = useState(false)
  const session = useRef('')
  const position = useRef(0)
  const elapsed = useRef(0)
  const finishing = useRef(false)
  useEffect(() => { elapsed.current = elapsedSec }, [elapsedSec])
  useEffect(() => {
    let alive = true
    setResumeReady(false); setRestored(false); setPaused(true); finishing.current = false
    studentContent.resume(id).then(r => {
      if (!alive) return
      session.current = r?.session_id || (crypto.randomUUID ? crypto.randomUUID() : '10000000-1000-4000-8000-100000000000'.replace(/[018]/g,c=>(Number(c)^crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> Number(c)/4).toString(16)))
      elapsed.current = r?.elapsed_seconds || 0
      position.current = r?.position_seconds || 0
      setElapsedSec(elapsed.current); setRestored(Boolean(r)); setResumeReady(true)
    }).catch(e => { if (alive) setError(getAxiosErrorMessage(e)) })
    return () => { alive = false }
  }, [id,resumeAttempt])
  const saveResume = () => {
    if (!session.current || finishing.current || !resumeReady) return
    void studentContent.saveResume(id, {session_id:session.current, elapsed_seconds:Math.min(86400,elapsed.current), position_seconds:Math.min(86400,Math.floor(videoRef.current?.currentTime ?? position.current))}).catch(e=>setError(getAxiosErrorMessage(e,'Não foi possível salvar a pausa.')))
  }
  useEffect(() => {
    if (paused || !resumeReady) return
    const timer = window.setInterval(saveResume,15000)
    return () => window.clearInterval(timer)
  }, [id,paused,resumeReady])
  useEffect(() => {
    setVideoBroken(false)
    setError('')
    setPaused(true)
  }, [id, data?.video_url])
  useEffect(() => {
    if (paused) return
    const tick = window.setInterval(() => setElapsedSec(s => s + 1), 1000)
    return () => window.clearInterval(tick)
  }, [id, paused])
  useEffect(() => {
    if (!id) return
    studentContent.favorites().then((rows) => setFav(rows.some((w) => w.id === id))).catch(() => null)
  }, [id])
  const clock = `${String(Math.floor(elapsedSec / 60)).padStart(2, '0')}:${String(elapsedSec % 60).padStart(2, '0')}`
  if (loadError && !data) {
    return (
      <div className="p-6">
        <Back variant="plain" />
        <EmptyState icon={<Play size={24} />} title={loadError} actionLabel={t.common.retry} onAction={reload} />
      </div>
    )
  }
  if (!data) return <div className="p-6 text-[var(--aluno-muted)]">{t.player.loading}</div>
  const hasVideo = Boolean(data.video_url) && !videoBroken
  const catalogSeconds = Math.max(60, (data.duration_minutes || 1) * 60)
  const finish = async () => {
    if (!hasVideo) {
      const ok = window.confirm(t.player.finishWithoutVideo)
      if (!ok) return
    }
    if (!resumeReady || finishing.current) return
    finishing.current = true
    videoRef.current?.pause()
    setPaused(true)
    setBusy(true)
    setError('')
    const durationSeconds = Math.max(1, elapsedSec)
    const calories = Math.max(
      1,
      Math.round((data.calories_estimate || 0) * Math.min(1.5, durationSeconds / catalogSeconds)),
    )
    try {
      const result = await studentContent.complete(data.id, durationSeconds, calories, session.current)
      navigate(`/aluno/conclusao/${data.id}`, {
        state: {
          title: data.title,
          seconds: durationSeconds,
          calories,
          streak: result.current_streak,
        },
      })
    } catch (err: unknown) {
      setError(getAxiosErrorMessage(err, t.player.finishError))
    } finally {
      finishing.current = false
      setBusy(false)
    }
  }
  return (
    <div className="h-full min-h-0 flex flex-col">
      <div className="flex items-center justify-between px-4 pt-4">
        <Back />
        <p className="font-bold truncate px-3">{data.title}</p>
        <button
          type="button"
          aria-label={fav ? t.done.saved : t.done.save}
          className="text-[var(--aluno-accent)]"
          onClick={async () => {
            try {
              const r = await studentContent.toggleFavorite(data.id)
              setFav(r.is_favorite)
            } catch (err: unknown) {
              setError(getAxiosErrorMessage(err, t.player.finishError))
            }
          }}
        >
          <Heart fill={fav ? 'currentColor' : 'none'} />
        </button>
      </div>
      <div className="flex-1 min-h-0 flex items-center justify-center px-4 py-3">
        {!resumeReady ? <div><p role="status">{error || "Carregando progresso…"}</p>{error && <button className="underline" onClick={()=>{setError("");setResumeAttempt(n=>n+1)}}>Tentar novamente</button>}</div> : hasVideo ? (
          <video
            key={videoKey}
            ref={videoRef} poster={data.thumbnail_url}
            onPlay={() => setPaused(false)}
            onPause={() => {setPaused(true); saveResume()}}
            onLoadedMetadata={e=>{e.currentTarget.currentTime=Math.min(position.current,Math.max(0,e.currentTarget.duration-1))}}
            onEnded={() => setPaused(true)}
            src={data.video_url!}
            controls
            playsInline
            className="max-w-full max-h-full rounded-2xl object-contain bg-black"
            onError={() => {
              setVideoBroken(true)
              setError(t.player.error)
            }}
          />
        ) : (
          <EmptyState
            icon={<Play size={24} />}
            title={data.video_url ? t.player.error : t.player.unavailable}
            actionLabel={data.video_url ? t.player.retryVideo : undefined}
            onAction={
              data.video_url
                ? () => {
                    setError('')
                    setVideoBroken(false)
                    setVideoKey((n) => n + 1)
                  }
                : undefined
            }
          />
        )}
      </div>
      {error && <p className="px-4 text-[var(--aluno-accent)] text-sm">{error}</p>}
      <div className="px-4 pb-6">
        <h2 className="text-2xl font-extrabold">{data.title}</h2>
        <p className="text-[var(--aluno-accent)] text-sm">
          {t.player.elapsed}: {clock}
          <span className="text-[var(--aluno-muted)]"> · {data.duration_minutes} {t.player.min}</span>
        </p>
        <p className="text-[var(--aluno-muted)] text-sm mt-2">{data.description}</p>
        <RestTimer key={id} />
        {data.is_completed && (
          <p className="text-sm text-[var(--aluno-muted)] mt-3">{t.player.alreadyDone}</p>
        )}
        <div className="mt-4">
          {hasVideo&&<div className="flex justify-center gap-6 py-3">{[-10,10].map(n=><button key={n} onClick={()=>{const v=videoRef.current;if(v)v.currentTime=Math.max(0,Math.min(v.duration||0,v.currentTime+n))}}>{n>0?'+':''}{n} s</button>)}<button onClick={()=>void videoRef.current?.requestFullscreen?.().catch(()=>setError('Tela cheia indisponível.'))}>Tela cheia</button></div>}
          <button className="mb-3 w-full border border-[var(--aluno-line)] rounded-xl p-3 font-bold" disabled={!resumeReady || busy} onClick={() => { if (hasVideo && videoRef.current) { if (paused) void videoRef.current.play().catch(() => setError(t.player.error)); else videoRef.current.pause() } else {if(!paused) saveResume();setPaused(p => !p)} }}>{paused ? "Iniciar / retomar treino" : "Pausar treino"}</button>
          {restored && <p className="text-sm mb-2 text-[var(--aluno-muted)]">Seu progresso foi recuperado.</p>}
          <PrimaryButton onClick={finish} disabled={busy || !resumeReady}>
            {busy ? t.player.saving : data.is_completed ? t.player.finishAgain : t.player.finish}
          </PrimaryButton>
        </div>
      </div>
    </div>
  )
}

export function CompleteScreen() {
  const { t } = useStudentCopy()
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const state = (location.state || {}) as { title?: string; seconds?: number; calories?: number; streak?: number }
  const hasSession = Boolean(state.title || state.seconds || state.calories || typeof state.streak === 'number')
  const [fav, setFav] = useState(false)
  const [shareHint, setShareHint] = useState('')
  const [favError, setFavError] = useState('')
  const [streak, setStreak] = useState<number | null>(typeof state.streak === 'number' ? state.streak : null)
  useEffect(() => {
    if (typeof state.streak === 'number') return
    studentContent.stats().then((s) => setStreak(s.current_streak)).catch(() => setStreak(0))
  }, [state.streak])
  useEffect(() => {
    if (!id) return
    studentContent.favorites().then((rows) => setFav(rows.some((w) => w.id === id))).catch(() => null)
  }, [id])
  const clock = useMemo(() => {
    const s = state.seconds || 0
    const h = Math.floor(s / 3600)
    const m = Math.floor((s % 3600) / 60)
    const sec = s % 60
    return [h, m, sec].map((n) => String(n).padStart(2, '0')).join(':')
  }, [state.seconds])
  const share = async () => {
    const text = `${t.done.shareText} ${state.title || t.done.shareFallback}`
    try {
      if (navigator.share) {
        await navigator.share({ title: state.title || 'Mãe Atleta', text })
        return
      }
      await navigator.clipboard.writeText(text)
      setShareHint(t.done.shareCopied)
    } catch {
      setShareHint(t.done.shareFail)
    }
  }
  if (!hasSession) {
    return (
      <div className="min-h-screen px-5 py-8">
        <Back to={id ? `/aluno/treinos/${id}` : '/aluno/treinos'} variant="plain" />
        <EmptyState
          icon={<Play size={24} />}
          title={t.done.openFromPlayer}
          actionLabel={t.done.seeWorkout}
          onAction={() => navigate(id ? `/aluno/player/${id}` : '/aluno/treinos')}
        />
      </div>
    )
  }
  return (
    <div className="min-h-screen px-5 py-8 flex flex-col items-center text-center">
      <AthleteMark className="h-16 w-auto self-start" />
      <div className="mt-8 w-28 h-28 rounded-full border-4 border-[var(--aluno-accent)] flex items-center justify-center text-5xl text-[var(--aluno-accent)]">✓</div>
      <h1 className="text-3xl font-extrabold mt-6">{t.done.title}</h1>
      <p className="text-[var(--aluno-muted)] mt-2">{t.done.body}</p>
      <div className="grid grid-cols-3 gap-2 w-full mt-6 bg-[var(--aluno-card)] border border-[var(--aluno-line)] rounded-2xl p-4">
        <Stat label={t.done.time} value={clock} hint="h" />
        <Stat label={t.done.calories} value={String(state.calories || 0)} hint="kcal" />
        <Stat label={t.done.streak} value={String(streak ?? 0)} hint={t.done.days} />
      </div>
      <p className="text-[var(--aluno-accent)] italic mt-5">{t.done.quote}</p>
      <button
        type="button"
        className="w-full mt-4"
        onClick={async () => {
          setFavError('')
          try {
            const r = await studentContent.toggleFavorite(id)
            setFav(r.is_favorite)
          } catch (err: unknown) {
            setFavError(getAxiosErrorMessage(err, t.done.shareFail))
          }
        }}
      >
        <Row icon={<Star size={18} />} label={fav ? t.done.saved : t.done.save} />
      </button>
      <button type="button" className="w-full" onClick={share}>
        <Row icon={<Share2 size={18} />} label={t.done.share} />
      </button>
      {shareHint && <p className="text-xs text-[var(--aluno-muted)] mt-2">{shareHint}</p>}
      {favError && <p className="text-xs text-[var(--aluno-accent)] mt-2">{favError}</p>}
      <button type="button" className="w-full" onClick={() => navigate('/aluno')}><Row icon={<Home size={18} />} label={t.done.home} /></button>
    </div>
  )
}

function Stat({ label, value, hint }: { label: string; value: string; hint: string }) {
  return <div><p className="text-xs text-[var(--aluno-muted)]">{label}</p><p className="font-extrabold text-lg">{value}</p><p className="text-xs text-[var(--aluno-muted)]">{hint}</p></div>
}
function Row({ icon, label }: { icon: React.ReactNode; label: string }) {
  return <div className="flex items-center gap-3 bg-[var(--aluno-card)] border border-[var(--aluno-line)] rounded-2xl px-4 h-12 text-left"><span className="text-[var(--aluno-accent)]">{icon}</span><span className="flex-1 font-semibold">{label}</span><ChevronRight size={16} className="text-[var(--aluno-muted)]" /></div>
}

export function ProgressScreen() {
  const { t, locale } = useStudentCopy()
  const dateLocale = locale === 'en' ? enUS : ptBR
  const [stats, setStats] = useState<UserStats | null>(null)
  const [history, setHistory] = useState<Record<string, HistoryItem[]>>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [tick, setTick] = useState(0)
  useEffect(() => {
    let alive = true
    setLoading(true)
    setError('')
    Promise.all([studentContent.stats(), studentContent.history(40)])
      .then(([s, h]) => {
        if (!alive) return
        setStats(s)
        setHistory(h)
      })
      .catch(() => { if (alive) setError(t.progress.error) })
      .finally(() => { if (alive) setLoading(false) })
    return () => { alive = false }
  }, [tick, t.progress.error])
  const month = new Date()
  const days = eachDayOfInterval({ start: startOfMonth(month), end: endOfMonth(month) })
  const lead = (getDay(days[0]) + 6) % 7
  const trained = new Set(Object.keys(history).filter((k) => (history[k] || []).length > 0))
  const trainedDays = days.filter((day) => trained.has(format(day, 'yyyy-MM-dd'))).length
  const pct = days.length ? Math.round((trainedDays / days.length) * 100) : 0
  const recent = Object.values(history).flat().sort((a, b) => (a.completed_at < b.completed_at ? 1 : -1)).slice(0, 8)
  return (
    <TabsFrame>
      <div className="px-4 pt-5 pb-4">
        <div className="flex justify-between items-center"><AthleteMark className="h-14 w-auto" /><StudentBell /></div>
        <h1 className="text-3xl font-extrabold mt-2">{t.progress.title}</h1>
        <Link className="block my-3 font-bold text-[var(--aluno-accent)]" to="/aluno/jornada">Meta semanal e evolução física</Link>
        {loading && <p className="text-[var(--aluno-muted)] mt-4">{t.progress.loading}</p>}
        {error && <LoadError message={error} onRetry={() => setTick((n) => n + 1)} retryLabel={t.common.retry} />}
        {!loading && !error && (
          <>
        <p className="text-[var(--aluno-raspberry)] text-sm mt-1"><Flame size={14} className="inline" /> {stats?.current_streak ?? 0} {(stats?.current_streak ?? 0) === 1 ? t.progress.streakOne : t.progress.streak}</p>
        <div className="relative mx-auto my-4 w-44 h-44">
          <svg viewBox="0 0 180 180" className="w-full h-full">
            <circle cx="90" cy="90" r="70" stroke="var(--aluno-track)" strokeWidth="14" fill="none" />
            <circle cx="90" cy="90" r="70" stroke="var(--aluno-accent)" strokeWidth="14" fill="none" strokeDasharray={2 * Math.PI * 70} strokeDashoffset={(2 * Math.PI * 70) * (1 - pct / 100)} strokeLinecap="round" transform="rotate(-90 90 90)" />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center"><span className="text-4xl font-extrabold">{trainedDays}</span><span className="text-xs text-[var(--aluno-muted)] text-center px-8">{trainedDays === 1 ? t.progress.ringOne : t.progress.ring}</span></div>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <Mini label={t.progress.week} value={String(stats?.workouts_this_week ?? 0)} />
          <Mini label={t.progress.longest} value={String(stats?.longest_streak ?? 0)} />
          <Mini label={t.progress.calories} value={String(stats?.total_calories ?? 0)} />
        </div>
        {stats && <StreakAchievements longestStreak={stats.longest_streak} labels={t.progress.achievements} />}
        <div className="bg-[var(--aluno-card)] border border-[var(--aluno-line)] rounded-2xl p-3 mt-4">
          <div className="flex justify-between text-sm"><span className="font-bold">{t.progress.calendar}</span><span className="text-[var(--aluno-muted)] capitalize">{format(month, 'MMMM yyyy', { locale: dateLocale })}</span></div>
          <div className="grid grid-cols-7 text-center text-[11px] text-[var(--aluno-muted)] mt-2">
            {t.weekdays.map((d) => <span key={d}>{d}</span>)}
            {Array.from({ length: lead }).map((_, i) => <span key={`e${i}`} />)}
            {days.map((day) => {
              const key = format(day, 'yyyy-MM-dd')
              const on = trained.has(key)
              return <span key={key} className={`py-1 rounded-full ${on ? 'text-[var(--aluno-accent)] bg-[var(--aluno-accent)]/15' : ''} ${isSameDay(day, new Date()) ? 'ring-1 ring-[var(--aluno-accent)]' : ''}`}>{format(day, 'd')}</span>
            })}
          </div>
        </div>
        <h2 className="font-extrabold mt-5 mb-2">{t.progress.recent}</h2>
        {recent.length === 0 ? (
          <EmptyState icon={<Dumbbell size={24} />} title={t.progress.empty} />
        ) : (
          <div className="space-y-2">
            {recent.map((item) => (
              <Link key={item.id} to={`/aluno/treinos/${item.workout_id}`} className="flex gap-3 items-center bg-[var(--aluno-card)] border border-[var(--aluno-line)] rounded-2xl p-3">
                <Cover src={item.thumbnail_url} video={item.video_url} className="w-16 h-14 rounded-xl flex-shrink-0" />
                <div className="min-w-0">
                  <p className="font-extrabold truncate">{item.workout_title}</p>
                  <p className="text-xs text-[var(--aluno-muted)] mt-1">
                    {format(new Date(item.completed_at), locale === 'en' ? 'MMM d' : "d 'de' MMM", { locale: dateLocale })}
                    {' · '}{Math.max(1, Math.round(item.duration_seconds / 60))} {t.progress.min}
                    {' · '}{item.calories} kcal
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
          </>
        )}
      </div>
    </TabsFrame>
  )
}

function Mini({ label, value }: { label: string; value: string }) {
  return <div className="bg-[var(--aluno-card)] border border-[var(--aluno-line)] rounded-xl p-2"><p className="text-[11px] text-[var(--aluno-muted)]">{label}</p><p className="font-extrabold">{value}</p></div>
}

export function FavoritesScreen() {
  const { t } = useStudentCopy()
  const navigate = useNavigate()
  const { data, setData, loading, error, reload } = useLoad(() => studentContent.favorites(), [] as StudentWorkout[])
  return (
    <div className="px-4 pt-4 pb-8">
      <Back to="/aluno/perfil" variant="plain" />
      <h1 className="text-3xl font-extrabold mt-3">{t.favorites.title} <Heart className="inline text-[var(--aluno-accent)]" aria-hidden /></h1>
      <p className="text-[var(--aluno-muted)] text-sm">{t.favorites.sub}</p>
      {loading && <p className="mt-4 text-[var(--aluno-muted)]">{t.favorites.loading}</p>}
      {error && <LoadError message={t.favorites.error} onRetry={reload} retryLabel={t.common.retry} />}
      <div className="space-y-3 mt-4">
        {data.map((w) => (
          <div key={w.id} className="flex items-center gap-3 bg-[var(--aluno-card)] border border-[var(--aluno-line)] rounded-2xl p-2">
            <Link to={`/aluno/treinos/${w.id}`} className="flex items-center gap-3 flex-1 min-w-0">
              <Cover src={w.thumbnail_url} video={w.video_url} className="w-20 h-16 rounded-xl" />
              <div className="min-w-0">
                <p className="font-extrabold truncate">{w.title}</p>
                <p className="text-xs text-[var(--aluno-muted)]">{w.duration_minutes} {t.programs.min} · {programLevel(w.level, t.programs.levels)}</p>
              </div>
            </Link>
            <button type="button" aria-label={t.favorites.remove} onClick={async () => { await studentContent.toggleFavorite(w.id); setData(data.filter((x) => x.id !== w.id)) }}><Heart className="text-[var(--aluno-accent)]" fill="currentColor" /></button>
          </div>
        ))}
      </div>
      {!loading && !error && data.length === 0 && <EmptyState icon={<Heart size={24} />} title={t.favorites.empty} actionLabel={t.tabs.workouts} onAction={() => navigate('/aluno/treinos')} />}
      {!loading && data.length > 0 && <p className="text-[var(--aluno-muted)] text-sm mt-3">{data.length} {t.favorites.count}</p>}
    </div>
  )
}

export function HistoryScreen() {
  const { t, locale } = useStudentCopy()
  const dateLocale = locale === 'en' ? enUS : ptBR
  const [tab, setTab] = useState<'week' | 'month'>('week')
  const [history, setHistory] = useState<Record<string, HistoryItem[]>>({})
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    setLoading(true)
    studentContent.history(tab === 'week' ? 7 : 31).then(setHistory).finally(() => setLoading(false))
  }, [tab])
  const dates = Object.keys(history).sort((a, b) => (a < b ? 1 : -1))
  return (
    <div className="px-4 pt-4 pb-8">
      <Back to="/aluno/perfil" variant="plain" />
      <h1 className="text-2xl font-extrabold mt-3">{t.history.title}</h1>
      <div className="grid grid-cols-2 mt-4 text-center font-bold">
        <button type="button" className={tab === 'week' ? 'text-[var(--aluno-accent)] border-b-2 border-[var(--aluno-accent)] pb-2' : 'text-[var(--aluno-muted)] pb-2'} onClick={() => setTab('week')}>{t.history.week}</button>
        <button type="button" className={tab === 'month' ? 'text-[var(--aluno-accent)] border-b-2 border-[var(--aluno-accent)] pb-2' : 'text-[var(--aluno-muted)] pb-2'} onClick={() => setTab('month')}>{t.history.month}</button>
      </div>
      {loading && <p className="text-[var(--aluno-muted)] mt-4">{t.history.loading}</p>}
      <div className="space-y-3 mt-4">
        {dates.flatMap((date) => (history[date] || []).map((item) => (
          <Link key={item.id} to={`/aluno/treinos/${item.workout_id}`} className="block bg-[var(--aluno-card)] border border-[var(--aluno-line)] rounded-2xl p-3">
            <p className="text-[var(--aluno-accent)] text-sm font-bold">{format(new Date(date + 'T12:00:00'), locale === 'en' ? 'MMMM d, yyyy' : "d 'de' MMMM 'de' yyyy", { locale: dateLocale })}</p>
            <p className="font-extrabold mt-1">{item.workout_title}</p>
            <p className="text-xs text-[var(--aluno-muted)]">{Math.max(1, Math.round(item.duration_seconds / 60))} {t.history.min}</p>
          </Link>
        )))}
        {!loading && dates.length === 0 && <EmptyState icon={<Clock size={24} />} title={t.history.empty} />}
      </div>
    </div>
  )
}

export function ProfileScreen() {
  const { t } = useStudentCopy()
  const user = useStudentAuthStore((s) => s.user)
  const { busy, signOut } = useSignOut(useStudentAuthStore(s => s.logout), '/aluno')
  const [programs, setPrograms] = useState(0)
  const [workouts, setWorkouts] = useState(0)
  const [streak, setStreak] = useState(0)
  useEffect(() => {
    Promise.all([studentContent.stats(), studentContent.programs(), studentContent.workouts()]).then(([s, p, w]) => {
      setWorkouts(w.length)
      setStreak(s.current_streak)
      setPrograms(p.length)
    }).catch(() => null)
  }, [])
  const name = [user?.first_name, user?.last_name].filter(Boolean).join(' ') || t.profile.fallback
  const status = user?.status === 'active' ? t.profile.active : user?.status === 'pending' ? t.profile.pending : t.profile.account
  return (
    <TabsFrame>
      <div className="px-4 pt-4 pb-6">
        <div className="flex justify-between"><Link to="/aluno/configuracoes"><Settings className="text-[var(--aluno-accent)]" /></Link><StudentBell /></div>
        <div className="mx-auto mt-2 w-28 h-28 rounded-full border-[3px] border-[var(--aluno-accent)] overflow-hidden bg-[var(--aluno-card)] flex items-center justify-center text-3xl font-extrabold text-[var(--aluno-accent)]">
          {user?.avatar_url ? <img src={user.avatar_url} alt="" className="w-full h-full object-cover" /> : name.slice(0, 1)}
        </div>
        <h1 className="text-center text-3xl font-extrabold mt-3">{name}</h1>
        <p className="mx-auto mt-2 w-fit px-3 py-1 rounded-full border border-[var(--aluno-accent)] text-[var(--aluno-accent)] text-sm flex items-center gap-1"><Shield size={14} /> {status}</p>
        <div className="grid grid-cols-3 gap-2 mt-4">
          <Mini label={t.profile.programs} value={String(programs)} />
          <Mini label={t.profile.workouts} value={String(workouts)} />
          <Mini label={t.profile.streak} value={String(streak)} />
        </div>
        <div className="space-y-2 mt-4">
          <Menu to="/aluno/programas" title={t.profile.programsTitle} sub={t.profile.programsSub} />
          <Menu to="/aluno/historico" title={t.profile.historyTitle} sub={t.profile.historySub} />
          <Menu to="/aluno/configuracoes" title={t.profile.prefsTitle} sub={t.profile.prefsSub} />
          <Menu to="/aluno/favoritos" title={t.profile.favoritesTitle} sub={t.profile.favoritesSub} />
          <Menu to="/aluno/planos" title="Minha assinatura" sub="Status e renovação" />
          <Menu to="/aluno/conta" title="Conta e suporte" sub="Atendimento, privacidade e notificações" />
          <Menu to="/aluno/editar-perfil" title="Editar perfil" sub="Dados pessoais" />
          <Menu to="/aluno/jornada" title="Minha jornada" sub="Hábitos e medidas" />
        </div>
        <div className="mt-4"><PrimaryButton onClick={signOut} disabled={busy}>{t.profile.logout}</PrimaryButton></div>
      </div>
    </TabsFrame>
  )
}

function Menu({ to, title, sub }: { to: string; title: string; sub: string }) {
  return (
    <Link to={to} className="flex items-center gap-3 bg-[var(--aluno-card)] border border-[var(--aluno-line)] rounded-2xl p-3">
      <div className="flex-1"><p className="font-bold">{title}</p><p className="text-xs text-[var(--aluno-muted)]">{sub}</p></div>
      <ChevronRight size={16} className="text-[var(--aluno-muted)]" />
    </Link>
  )
}

export function SettingsScreen() {
  const { t } = useStudentCopy()
  const { busy, signOut } = useSignOut(useStudentAuthStore(s => s.logout), '/aluno')
  const theme = useShellTheme()
  const locale = usePreferencesStore((s) => s.locale)
  const setLocale = usePreferencesStore((s) => s.setLocale)
  const notes = usePreferencesStore((s) => s.notifyNewWorkouts) !== false
  const setNotes = usePreferencesStore((s) => s.setNotifyNewWorkouts)
  return (
    <div className="px-4 pt-4 pb-8">
      <div className="flex items-center justify-between"><Back variant="plain" /><h1 className="font-extrabold">{t.settings.title}</h1><span className="w-9" /></div>
      <p className="text-[var(--aluno-accent)] text-sm font-bold mt-4">{t.settings.account}</p>
      <Menu to="/aluno/perfil" title={t.settings.accountTitle} sub={t.settings.accountSub} />
      <p className="text-[var(--aluno-accent)] text-sm font-bold mt-4">{t.settings.notifications}</p>
      <div className="flex items-center gap-3 bg-[var(--aluno-card)] border border-[var(--aluno-line)] rounded-2xl p-3">
        <div className="flex-1"><p className="font-bold">{t.settings.notificationsTitle}</p><p className="text-xs text-[var(--aluno-muted)]">{t.settings.notificationsSub}</p></div>
        <button type="button" aria-label={t.settings.notificationsTitle} aria-pressed={notes} onClick={() => setNotes(!notes)} className={`w-12 h-7 rounded-full shrink-0 ${notes ? 'bg-[var(--aluno-accent)]' : 'bg-[var(--aluno-track)]'}`}><span className={`block w-5 h-5 bg-white rounded-full mt-1 ${notes ? 'ml-6' : 'ml-1'}`} /></button>
      </div>
      <p className="text-[var(--aluno-accent)] text-sm font-bold mt-4">{t.settings.appearance}</p>
      <div className="space-y-2">
        <Menu to="/instalar" title="Instalar aplicativo" sub="Android ou iPhone" />
        <Menu to="/aluno/planos" title={t.settings.access} sub={t.settings.accessSub} />
        <div className="bg-[var(--aluno-card)] border border-[var(--aluno-line)] rounded-2xl p-3">
          <p className="font-bold">{t.settings.theme}</p>
          <div className="flex gap-2 mt-2">
            <button type="button" onClick={() => setStudentTheme('dark')} className={`px-3 h-9 rounded-full text-sm font-bold ${theme === 'dark' ? 'bg-[#84294E] text-white' : 'bg-[var(--aluno-bg)] text-[var(--aluno-text)]'}`}>{t.settings.themeDark}</button>
            <button type="button" onClick={() => setStudentTheme('light')} className={`px-3 h-9 rounded-full text-sm font-bold ${theme === 'light' ? 'bg-[#84294E] text-white' : 'bg-[var(--aluno-bg)] text-[var(--aluno-text)]'}`}>{t.settings.themeLight}</button>
          </div>
        </div>
        <div className="bg-[var(--aluno-card)] border border-[var(--aluno-line)] rounded-2xl p-3">
          <p className="font-bold">{t.settings.language}</p>
          <div className="flex gap-2 mt-2">
            <button type="button" onClick={() => setLocale('pt')} className={`px-3 h-9 rounded-full text-sm font-bold ${locale === 'pt' ? 'bg-[#84294E] text-white' : 'bg-[var(--aluno-bg)] text-[var(--aluno-text)]'}`}>PT</button>
            <button type="button" onClick={() => setLocale('en')} className={`px-3 h-9 rounded-full text-sm font-bold ${locale === 'en' ? 'bg-[#84294E] text-white' : 'bg-[var(--aluno-bg)] text-[var(--aluno-text)]'}`}>EN</button>
          </div>
        </div>
        <div className="bg-[var(--aluno-card)] border border-[var(--aluno-line)] rounded-2xl p-3"><p className="font-bold">{t.settings.about}</p><p className="text-xs text-[var(--aluno-muted)]">{t.settings.aboutSub}</p></div>
      </div>
      <div className="mt-5"><PrimaryButton onClick={signOut} disabled={busy}>{t.settings.logout}</PrimaryButton></div>
    </div>
  )
}

const ACCESS_STEPS = [
  { title: 'O treinador cria a conta', body: 'Ela cadastra seu e-mail e libera o acesso.' },
  { title: 'Você recebe o código', body: 'Com o e-mail e o código, você cria a senha (só na primeira vez).' },
  { title: 'Entra pelo app', body: 'Nas próximas vezes, use e-mail e a senha que escolheu.' },
]

export function PlansScreen() {
  const { t } = useStudentCopy()
  return (
    <div className="px-4 pt-4 pb-8">
      <div className="flex items-center justify-between">
        <Back variant="plain" />
        <h1 className="font-extrabold">{t.access.title}</h1>
        <KeyRound className="text-[var(--aluno-accent)]" aria-hidden />
      </div>
      <p className="text-[var(--aluno-muted)] text-sm mt-3">{t.access.subtitle}</p>
      <div className="mt-5 space-y-3">
        {ACCESS_STEPS.map((step, index) => (
          <div key={step.title} className="rounded-2xl border border-[var(--aluno-line)] bg-[var(--aluno-card)] p-4">
            <p className="text-[var(--aluno-accent)] text-xs font-extrabold">{index + 1}</p>
            <p className="font-extrabold mt-1">{step.title}</p>
            <p className="text-sm text-[var(--aluno-muted)] mt-1">{step.body}</p>
          </div>
        ))}
      </div>
      <div className="mt-5 rounded-2xl bg-[var(--aluno-plum)] text-[#F7F7FA] p-4">
        <p className="font-extrabold">{t.access.noPayTitle}</p>
        <p className="text-sm text-[#F7F7FA]/85 mt-1">{t.access.noPayBody}</p>
      </div>
      <p className="text-center text-xs text-[var(--aluno-muted)] mt-4 flex items-center justify-center gap-1">
        <Lock size={12} aria-hidden /> {t.access.footer}
      </p>
    </div>
  )
}

export function NotificationsScreen() {
  const { t, locale } = useStudentCopy()
  const notify = usePreferencesStore((s) => s.notifyNewWorkouts) !== false
  const navigate = useNavigate()
  const dateLocale = locale === 'en' ? enUS : ptBR
  const { data, setData, loading } = useLoad(() => studentContent.notifications(), [] as AppNotification[])
  const open = async (n: AppNotification) => {
    await studentContent.markRead(n.id).catch(() => null)
    setData(data.map((x) => x.id === n.id ? { ...x, is_read: true } : x))
    if (!n.reference_id) return
    if (n.type === 'treino') navigate(`/aluno/treinos/${n.reference_id}`)
    if (n.type === 'programa') navigate(`/aluno/programas/${n.reference_id}`)
  }
  return (
    <div className="px-4 pt-4 pb-8">
      <div className="flex items-center justify-between"><Back variant="plain" /><h1 className="font-extrabold text-xl">{t.notifications.title}</h1><Bell className="text-[var(--aluno-accent)]" /></div>
      {!notify && <p className="text-sm text-[var(--aluno-muted)] mt-4">{t.notifications.off}</p>}
      {loading && <p className="text-[var(--aluno-muted)] mt-4">{t.notifications.loading}</p>}
      <div className="space-y-3 mt-4">
        {data.map((n) => (
          <button key={n.id} type="button" className="w-full text-left flex gap-3 bg-[var(--aluno-card)] border border-[var(--aluno-line)] rounded-2xl p-3" onClick={() => open(n)}>
            <Trophy className="text-[var(--aluno-accent)] shrink-0" />
            <div>
              <p className="font-extrabold">{n.title}</p>
              <p className="text-sm text-[var(--aluno-muted)]">{n.message}</p>
              <p className="text-xs text-[var(--aluno-muted)] mt-1">{formatDistanceToNow(new Date(n.created_at), { addSuffix: true, locale: dateLocale })}{notify && !n.is_read ? ` · ${t.notifications.fresh}` : ''}</p>
            </div>
          </button>
        ))}
        {!loading && data.length === 0 && <EmptyState icon={<Bell size={24} />} title={t.notifications.empty} />}
      </div>
    </div>
  )
}

function RestTimer() {
  const [seconds, setSeconds] = useState(60)
  const [deadline, setDeadline] = useState<number | null>(null)
  const [remaining, setRemaining] = useState(60)
  useEffect(() => {
    if (deadline === null) return
    const tick = () => {
      const left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000))
      setRemaining(left)
      if (left === 0) setDeadline(null)
    }
    tick()
    const timer = window.setInterval(tick, 250)
    return () => window.clearInterval(timer)
  }, [deadline])
  return <section className="mt-3 rounded-xl border p-3">
    <h3 className="font-semibold text-sm">Descanso entre séries</h3>
    <div className="flex flex-wrap items-center gap-2 mt-2">
      {[30, 60, 90, 120].map(n => <button type="button" key={n} disabled={deadline !== null} aria-pressed={seconds === n} onClick={() => { setSeconds(n); setRemaining(n) }} className={'rounded-lg border px-2 py-1 text-sm ' + (seconds === n ? 'font-bold border-current' : '')}>{n}s</button>)}
      <span role="timer" className="font-bold tabular-nums">{Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, '0')}</span>
      <button type="button" className="underline text-sm" onClick={() => {
        if (deadline !== null) { setDeadline(null); setRemaining(seconds) }
        else { setRemaining(seconds); setDeadline(Date.now() + seconds * 1000) }
      }}>{deadline !== null ? 'Cancelar' : 'Iniciar'}</button>
    </div>
    {remaining === 0 && <p role="status" className="text-sm mt-2">Descanso concluído.</p>}
  </section>
}
