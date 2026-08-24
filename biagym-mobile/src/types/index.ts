// User Types
export interface User {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  name: string;
  role: 'admin' | 'student';
  status: 'pending' | 'active' | 'blocked';
  avatar_url?: string;
  phone?: string;
  birth_date?: string;
  weight?: number;
  height?: number;
  fitness_goal?: string;
  current_streak: number;
  longest_streak: number;
  has_seen_onboarding: boolean;
  created_at: string;
  updated_at: string;
}

// Program Types
export interface Program {
  id: string;
  title: string;
  description: string;
  cover_image?: string;
  duration_weeks: number;
  level: 'iniciante' | 'intermediario' | 'avancado' | 'todos';
  created_by: string;
  created_by_name?: string;
  is_active: boolean;
  order: number;
  total_workouts: number;
  assigned_students_count?: number;
  workouts?: Workout[];
  is_assigned?: boolean;
  progress_percentage?: number;
  created_at: string;
  updated_at: string;
}

// Workout Types
export interface Workout {
  id: string;
  program?: string;
  program_title?: string;
  program_cover?: string;
  title: string;
  description: string;
  instructions?: string;
  video_url: string;
  thumbnail_url?: string;
  duration_minutes: number;
  level: 'iniciante' | 'intermediario' | 'avancado';
  calories_estimate?: number;
  type: 'casa' | 'academia' | 'hiit' | 'mobilidade' | 'forca' | 'cardio' | 'yoga' | 'pilates';
  equipment: string[];
  level_display?: string;
  type_display?: string;
  is_favorite?: boolean;
  is_assigned?: boolean;
  assignment_status?: 'not_started' | 'in_progress' | 'completed';
  is_completed?: boolean;
  created_at: string;
  updated_at: string;
}

// Assignment Types
export interface Assignment {
  id: string;
  user: string;
  user_email: string;
  user_name: string;
  user_avatar?: string;
  program?: Program;
  program_data?: Program;
  workout?: Workout;
  workout_data?: Workout;
  assigned_by: string;
  assigned_by_name?: string;
  status: 'active' | 'completed' | 'locked';
  notes?: string;
  created_at: string;
  updated_at: string;
}

// Progress Types
export interface WorkoutProgress {
  id: string;
  user: string;
  user_email?: string;
  user_name?: string;
  workout: string;
  workout_title?: string;
  workout_thumbnail?: string;
  completed_at: string;
  duration_seconds: number;
  calories: number;
  created_at: string;
}

// Notification Types
export interface Notification {
  id: string;
  user: string;
  title: string;
  message: string;
  type: 'treino' | 'programa' | 'streak' | 'sistema';
  type_display?: string;
  reference_id?: string;
  is_read: boolean;
  read_at?: string;
  created_at: string;
}

// Dashboard Types
export interface StudentDashboard {
  user: User;
  programs: Program[];
  workouts: Workout[];
  next_workout?: Workout;
  stats: {
    total_completed: number;
    current_streak: number;
  };
  unread_notifications: number;
}

// API Response Types
export interface ApiResponse<T> {
  data?: T;
  error?: boolean;
  detail?: string;
  errors?: Record<string, string[]>;
}

export interface PaginatedResponse<T> {
  count: number;
  next?: string;
  previous?: string;
  results: T[];
}

// Auth Types
export interface LoginRequest {
  email: string;
  access_code: string;
}

export interface LoginResponse {
  access: string;
  refresh: string;
  user: User;
}

export interface RegisterRequest {
  email: string;
  name: string;
  password: string;
  password_confirm: string;
  access_code: string;
  phone?: string;
  birth_date?: string;
}

// Filter Types
export interface WorkoutFilters {
  level?: string;
  type?: string;
  search?: string;
}

// Stats Types
export interface UserStats {
  total_workouts: number;
  workouts_this_week: number;
  workouts_this_month: number;
  total_hours: number;
  total_calories: number;
  current_streak: number;
  longest_streak: number;
}

// History Types
export interface WorkoutHistory {
  [date: string]: Array<{
    id: string;
    workout_id: string;
    workout_title: string;
    duration_seconds: number;
    calories: number;
    completed_at: string;
  }>;
}