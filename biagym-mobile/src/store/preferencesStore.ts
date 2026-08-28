import { create } from 'zustand'
import { StorageKeys } from '@/constants'
import { storage } from '@/utils/storage'
import { setI18nLocale, type AppLocale } from '@/i18n'

export type ThemeMode = 'light' | 'dark'

interface PreferencesState {
  theme: ThemeMode
  locale: AppLocale
  hydrated: boolean
  setTheme: (theme: ThemeMode) => Promise<void>
  setLocale: (locale: AppLocale) => Promise<void>
  hydrate: () => Promise<void>
}

export const usePreferencesStore = create<PreferencesState>((set) => ({
  theme: 'light',
  locale: 'pt',
  hydrated: false,

  setTheme: async (theme) => {
    await storage.setItem(StorageKeys.THEME, theme)
    set({ theme })
  },

  setLocale: async (locale) => {
    await storage.setItem(StorageKeys.LOCALE, locale)
    setI18nLocale(locale)
    set({ locale })
  },

  hydrate: async () => {
    const storedTheme = await storage.getItem(StorageKeys.THEME)
    const storedLocale = await storage.getItem(StorageKeys.LOCALE)

    const theme: ThemeMode = storedTheme === 'dark' ? 'dark' : 'light'
    const locale: AppLocale = storedLocale === 'en' ? 'en' : 'pt'

    setI18nLocale(locale)
    set({ theme, locale, hydrated: true })
  },
}))

export function useAppTheme() {
  const theme = usePreferencesStore((s) => s.theme)
  const isDark = theme === 'dark'
  return { isDark, theme }
}
