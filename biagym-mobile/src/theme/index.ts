import { Colors } from '@/constants'

/** Paleta escura com superfícies, texto e tints coerentes */
export const darkTheme = {
  ...Colors,
  primary: {
    50: '#3b1219',
    100: '#5c1a24',
    200: '#7f1d1d',
    300: '#b91c1c',
    400: '#dc2626',
    500: '#ef4444',
    600: '#f87171',
    700: '#fca5a5',
    800: '#fecaca',
    900: '#fee2e2',
  },
  accent: {
    50: '#0c3d5c',
    100: '#0e4d72',
    200: '#075985',
    300: '#0369a1',
    400: '#0284c7',
    500: '#38bdf8',
    600: '#7dd3fc',
    700: '#bae6fd',
    800: '#e0f2fe',
    900: '#f0f9ff',
  },
  gray: {
    50: '#0c1222',
    100: '#1a2332',
    200: '#334155',
    300: '#475569',
    400: '#64748b',
    500: '#94a3b8',
    600: '#cbd5e1',
    700: '#e2e8f0',
    800: '#f1f5f9',
    900: '#f8fafc',
  },
  green: {
    50: '#14532d',
    100: '#166534',
    200: '#15803d',
    300: '#16a34a',
    400: '#22c55e',
    500: '#4ade80',
    600: '#86efac',
    700: '#bbf7d0',
    800: '#dcfce7',
    900: '#f0fdf4',
  },
  orange: {
    50: '#7c2d12',
    100: '#9a3412',
    200: '#c2410c',
    300: '#ea580c',
    400: '#f97316',
    500: '#fb923c',
    600: '#fdba74',
    700: '#fed7aa',
    800: '#ffedd5',
    900: '#fff7ed',
  },
  red: {
    50: '#450a0a',
    100: '#7f1d1d',
    200: '#991b1b',
    300: '#b91c1c',
    400: '#dc2626',
    500: '#ef4444',
    600: '#f87171',
    700: '#fca5a5',
    800: '#fecaca',
    900: '#fee2e2',
  },
  white: '#1a2332',
  black: '#f8fafc',
} as typeof Colors

export type ThemeColors = typeof Colors

export function getThemeColors(isDark: boolean): ThemeColors {
  return isDark ? darkTheme : Colors
}

export function getNavTheme(isDark: boolean) {
  const c = getThemeColors(isDark)
  return {
    background: c.gray[50],
    card: c.white,
    text: c.gray[900],
    textMuted: c.gray[500],
    border: c.gray[200],
  }
}
