// Colors
export const Colors = {
  primary: {
    50: '#fef2f2',
    100: '#fee2e2',
    200: '#fecaca',
    300: '#fca5a5',
    400: '#f87171',
    500: '#ef4444',
    600: '#dc2626',
    700: '#b91c1c',
    800: '#991b1b',
    900: '#7f1d1d',
  },
  accent: {
    50: '#f0f9ff',
    100: '#e0f2fe',
    200: '#bae6fd',
    300: '#7dd3fc',
    400: '#38bdf8',
    500: '#0ea5e9',
    600: '#0284c7',
    700: '#0369a1',
    800: '#075985',
    900: '#0c4a6e',
  },
  gray: {
    50: '#f9fafb',
    100: '#f3f4f6',
    200: '#e5e7eb',
    300: '#d1d5db',
    400: '#9ca3af',
    500: '#6b7280',
    600: '#4b5563',
    700: '#374151',
    800: '#1f2937',
    900: '#111827',
  },
  green: {
    50: '#f0fdf4',
    100: '#dcfce7',
    200: '#bbf7d0',
    300: '#86efac',
    400: '#4ade80',
    500: '#22c55e',
    600: '#16a34a',
    700: '#15803d',
    800: '#166534',
    900: '#14532d',
  },
  orange: {
    50: '#fff7ed',
    100: '#ffedd5',
    200: '#fed7aa',
    300: '#fdba74',
    400: '#fb923c',
    500: '#f97316',
    600: '#ea580c',
    700: '#c2410c',
    800: '#9a3412',
    900: '#7c2d12',
  },
  red: {
    50: '#fef2f2',
    100: '#fee2e2',
    200: '#fecaca',
    300: '#fca5a5',
    400: '#f87171',
    500: '#ef4444',
    600: '#dc2626',
    700: '#b91c1c',
    800: '#991b1b',
    900: '#7f1d1d',
  },
  white: '#ffffff',
  black: '#000000',
};

// Local assets (avoid external placeholder URLs)
export const Images = {
  logo: require('../../assets/icon.png'),
  placeholder: require('../../assets/splash.png'),
};

// API — EXPO_PUBLIC_API_URL deve usar o IP da máquina no celular físico (nunca localhost)
export const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8000/api';

// Storage Keys
export const StorageKeys = {
  ACCESS_TOKEN: 'access_token',
  REFRESH_TOKEN: 'refresh_token',
  USER_DATA: 'user_data',
  HAS_SEEN_ONBOARDING: 'has_seen_onboarding',
  THEME: 'app_theme',
  LOCALE: 'app_locale',
};

// Workout Levels
export const WorkoutLevels = {
  iniciante: 'Iniciante',
  intermediario: 'Intermediário',
  avancado: 'Avançado',
} as const;

// Workout Types
export const WorkoutTypes = {
  casa: 'Em Casa',
  academia: 'Academia',
  hiit: 'HIIT',
  mobilidade: 'Mobilidade',
  forca: 'Força',
  cardio: 'Cardio',
  yoga: 'Yoga',
  pilates: 'Pilates',
} as const;

// Pagination
export const PAGE_SIZE = 20;

// Video Player
export const VideoConfig = {
  INITIAL_BUFFER: 3000,
  MAX_BUFFER: 60000,
  MIN_LOAD_RETRY_COUNT: 2,
};

// Animation
export const Animations = {
  DURATION: {
    SHORT: 200,
    MEDIUM: 300,
    LONG: 500,
  },
  EASING: {
    EASE_IN_OUT: 'ease-in-out',
    EASE_OUT: 'ease-out',
    BOUNCE: 'spring(1, 0.7, 0.6, 0.04)',
  },
};

// Screen Names
export const Screens = {
  ONBOARDING: 'onboarding',
  LOGIN: 'login',
  REGISTER: 'register',
  NO_CODE: 'no-code',
  FORGOT_PASSWORD: 'forgot-password',
  HOME: 'home',
  WORKOUTS: 'workouts',
  WORKOUT_DETAIL: 'workout-detail',
  PROGRAMS: 'programs',
  PROGRAM_DETAIL: 'program-detail',
  VIDEO_PLAYER: 'video-player',
  WORKOUT_COMPLETE: 'workout-complete',
  PROGRESS: 'progress',
  FAVORITES: 'favorites',
  HISTORY: 'history',
  PROFILE: 'profile',
  SETTINGS: 'settings',
  NOTIFICATIONS: 'notifications',
  SUBSCRIPTION: 'subscription',
} as const;