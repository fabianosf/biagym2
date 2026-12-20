import { studentApi } from '../services/api'

export interface StudentWorkout {
  id: string
  title: string
  description?: string
  thumbnail_url?: string
  video_url?: string
  duration_minutes: number
  level: string
  type?: string
  calories_estimate?: number
  equipment?: string[]
  order?: number
  is_favorite?: boolean
  is_completed?: boolean
  instructions?: string
}

export interface StudentProgram {
  id: string
  title: string
  description?: string
  cover_image?: string
  duration_weeks: number
  level: string
  total_workouts?: number
  progress_percentage?: number
}

export interface StudentDash {
  user: { first_name?: string; last_name?: string; email: string; avatar_url?: string; status?: string; current_streak?: number }
  programs: StudentProgram[]
  workouts: StudentWorkout[]
  next_workout: StudentWorkout | null
  stats: { total_completed: number; current_streak: number }
  unread_notifications: number
}

export interface UserStats {
  total_workouts: number
  workouts_this_week: number
  workouts_this_month: number
  total_hours: number
  total_calories: number
  current_streak: number
  longest_streak: number
}

export interface HistoryItem {
  id: string
  workout_id: string
  workout_title: string
  thumbnail_url?: string
  video_url?: string
  duration_seconds: number
  calories: number
  completed_at: string
}

export interface AppNotification {
  id: string
  title: string
  message: string
  type: string
  is_read: boolean
  created_at: string
  reference_id?: string | null
}

function list<T>(data: T[] | { results?: T[]; workouts?: T[]; programs?: T[] }): T[] {
  if (Array.isArray(data)) return data
  return data.results || data.workouts || data.programs || []
}

export type WorkoutResume = {session_id:string; elapsed_seconds:number; position_seconds:number}
export const studentContent = {
  resume: async (id:string) => (await studentApi.get<{resume:WorkoutResume|null}>(`/workouts/${id}/resume/`)).data.resume,
  saveResume: async (id:string, data:WorkoutResume) => studentApi.put(`/workouts/${id}/resume/`,data),
  dashboard: async () => (await studentApi.get<StudentDash>('/users/dashboard/student/')).data,
  workouts: async () => list<StudentWorkout>((await studentApi.get('/workouts/library/')).data),
  workout: async (id: string) => (await studentApi.get<StudentWorkout>(`/workouts/${id}/`)).data,
  programs: async () => list<StudentProgram>((await studentApi.get('/programs/student_programs/')).data),
  program: async (id: string) => (await studentApi.get<StudentProgram>(`/programs/${id}/`)).data,
  programWorkouts: async (id: string) => list<StudentWorkout>((await studentApi.get(`/programs/${id}/workouts/`)).data),
  favorites: async () => list<StudentWorkout>((await studentApi.get('/workouts/favorites/')).data),
  toggleFavorite: async (id: string) => (await studentApi.post(`/workouts/${id}/favorite/`)).data as { is_favorite: boolean },
  complete: async (id: string, durationSeconds: number, calories?: number, sessionId?: string) =>
    (await studentApi.post<{ current_streak: number }>(`/workouts/${id}/complete/`, { duration_seconds: durationSeconds, calories, session_id: sessionId })).data,
  stats: async () => (await studentApi.get<UserStats>('/progress/workout-progress/stats/')).data,
  history: async (days: number) => {
    const { data } = await studentApi.get<{ history: Record<string, HistoryItem[]> }>('/progress/workout-progress/history/', { params: { days } })
    return data.history || {}
  },
  notifications: async () => list<AppNotification>((await studentApi.get('/notifications/')).data),
  markRead: async (id: string) => studentApi.post(`/notifications/${id}/mark_read/`),
}

export const LEVEL: Record<string, string> = {
  iniciante: 'Iniciante',
  intermediario: 'Intermediário',
  avancado: 'Avançado',
  todos: 'Todos',
}

export const TYPE: Record<string, string> = {
  casa: 'Casa',
  academia: 'Academia',
  hiit: 'HIIT',
  forca: 'Força',
  mobilidade: 'Mobilidade',
  cardio: 'Cardio',
  yoga: 'Yoga',
  pilates: 'Pilates',
}
