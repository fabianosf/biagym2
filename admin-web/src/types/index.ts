// ─── Auth ────────────────────────────────────────────────────────────────────

export interface LoginCredentials {
  email: string
  password: string
}

export interface AuthTokens {
  access: string
  refresh: string
}

export interface AuthUser {
  id: string
  email: string
  first_name: string
  last_name: string
  role: 'admin' | 'student'
  status: 'pending' | 'active' | 'blocked'
  avatar_url?: string
  phone?: string
  created_at: string
}

// ─── Students ────────────────────────────────────────────────────────────────

export interface Student {
  id: string
  email: string
  first_name: string
  last_name: string
  role: 'student'
  status: 'pending' | 'active' | 'blocked'
  avatar_url?: string
  phone?: string
  birth_date?: string
  weight?: number
  height?: number
  fitness_goal?: string
  current_streak: number
  longest_streak: number
  created_at: string
  updated_at: string
}

export interface FinishedWorkout {
  id: string
  workout_title: string
  completed_at: string
  duration_seconds: number
}

export interface StudentProgress {
  user_id: string
  user_name: string
  total_workouts_assigned: number
  total_workouts_completed: number
  completion_rate: number
  current_streak: number
  longest_streak: number
  finished_workouts: FinishedWorkout[]
}

// ─── Programs ─────────────────────────────────────────────────────────────────

export type ProgramLevel = 'iniciante' | 'intermediario' | 'avancado' | 'todos'

export interface Program {
  id: string
  title: string
  description: string
  cover_image?: string
  preview_video?: string
  duration_weeks: number
  level: ProgramLevel
  is_active: boolean
  order: number
  total_workouts: number
  assigned_students_count: number
  created_at: string
  updated_at: string
}

export interface ProgramFormData {
  title: string
  description: string
  cover_image?: string
  duration_weeks: number
  level: ProgramLevel
  is_active: boolean
  order: number
}

// ─── Workouts ─────────────────────────────────────────────────────────────────

export type WorkoutLevel = 'iniciante' | 'intermediario' | 'avancado'
export type WorkoutType = 'casa' | 'academia' | 'hiit' | 'mobilidade' | 'forca' | 'cardio' | 'yoga' | 'pilates'

export interface Workout {
  id: string
  program?: string
  program_title?: string
  title: string
  description: string
  instructions?: string
  video_url: string
  thumbnail_url?: string
  duration_minutes: number
  level: WorkoutLevel
  calories_estimate?: number
  type: WorkoutType
  muscle?: string
  equipment: string[]
  is_active: boolean
  order: number
  assigned_students_count: number
  created_at: string
  updated_at: string
}

export interface WorkoutFormData {
  program?: string
  title: string
  description: string
  instructions?: string
  video_url: string
  thumbnail_url?: string
  duration_minutes: number
  level: WorkoutLevel
  calories_estimate?: number
  type: WorkoutType
  muscle?: string
  equipment: string[]
  is_active: boolean
  order: number
}

// ─── Assignments ──────────────────────────────────────────────────────────────

export interface AssignmentMedia {
  title?: string
  thumbnail_url?: string
  video_url?: string
  cover_image?: string
  order?: number
}

export interface Assignment {
  id: string
  user: string
  user_email?: string
  program?: string
  program_title?: string
  program_data?: AssignmentMedia
  workout?: string
  workout_title?: string
  workout_data?: AssignmentMedia
  assigned_by?: string
  status: 'active' | 'completed' | 'locked'
  notes?: string
  created_at: string
  updated_at: string
}

export interface AssignmentFormData {
  user: string
  program?: string
  workout?: string
  notes?: string
}

// ─── Access Codes ─────────────────────────────────────────────────────────────

export interface AccessCode {
  id: string
  code: string
  user?: string
  user_email?: string
  is_used: boolean
  expires_at?: string
  created_at: string
  used_at?: string
}

export interface AccessCodeGenerateData {
  quantity: number
  expires_at?: string
  expires_days?: number
}

// ─── Dashboard ────────────────────────────────────────────────────────────────

export interface DashboardStats {
  total_students: number
  active_students: number
  pending_students: number
  blocked_students: number
  total_programs: number
  total_workouts: number
  total_assignments: number
  active_assignments: number
  program_assignments: number
  workout_assignments: number
  total_access_codes: number
  used_access_codes: number
  total_completions: number
  completions_this_week: number
  completions_this_month: number
  engagement_rate: number
  engaged_students: number
  activation_rate: number
  code_usage_rate: number
  avg_workouts_per_program: number
  signups_by_week: { label: string; count: number }[]
  completions_by_day: { date: string; label: string; count: number }[]
  workouts_by_level: { level: string; count: number }[]
  workouts_by_type: { type: string; count: number }[]
  top_students: { id: string; name: string; email: string; completions: number }[]
  popular_workouts: { id: string; title: string; completions: number }[]
  recent_signups: Student[]
  student_followup: {
    id: string
    name: string
    email: string
    assigned_workouts: number
    completions: number
    last_completed_at: string | null
    situation: 'em_dia' | 'sem_treinar' | 'sem_atribuicao'
  }[]
}

// ─── Pagination ───────────────────────────────────────────────────────────────

export interface PaginatedResponse<T> {
  count: number
  next: string | null
  previous: string | null
  results: T[]
}
