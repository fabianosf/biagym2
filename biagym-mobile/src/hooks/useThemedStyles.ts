import { useMemo } from 'react'
import { getThemeColors, type ThemeColors } from '@/theme'
import { useAppTheme } from '@/store/preferencesStore'

export function useThemeColors(): ThemeColors {
  const { isDark } = useAppTheme()
  return getThemeColors(isDark)
}

export function useThemedStyles<T>(factory: (colors: ThemeColors) => T): T {
  const { isDark } = useAppTheme()
  return useMemo(() => factory(getThemeColors(isDark)), [isDark])
}
