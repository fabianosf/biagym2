import { usePreferencesStore } from '../store/preferencesStore'

export function useChartTheme() {
  const theme = usePreferencesStore((s) => s.theme)
  const isDark = theme === 'dark'

  return {
    isDark,
    grid: isDark ? '#374151' : '#f0f0f0',
    axis: isDark ? '#9ca3af' : '#6b7280',
    tooltipBg: isDark ? '#1f2937' : '#fff',
    tooltipBorder: isDark ? '#374151' : '#e5e7eb',
    tooltipText: isDark ? '#f9fafb' : '#111827',
  }
}
