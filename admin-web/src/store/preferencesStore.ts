import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type Locale = 'pt' | 'en'
export type Theme = 'light' | 'dark'

function applyTheme(theme: Theme) {
  document.documentElement.classList.toggle('dark', theme === 'dark')
}

interface PreferencesState {
  theme: Theme
  locale: Locale
  setTheme: (theme: Theme) => void
  setLocale: (locale: Locale) => void
}

export const usePreferencesStore = create<PreferencesState>()(
  persist(
    (set) => ({
      theme: 'light',
      locale: 'pt',
      setTheme: (theme) => {
        applyTheme(theme)
        set({ theme })
      },
      setLocale: (locale) => set({ locale }),
    }),
    {
      name: 'biagym-admin-preferences',
      onRehydrateStorage: () => (state) => {
        if (state) applyTheme(state.theme)
      },
    }
  )
)

// Apply theme before first paint (persist rehydration is async)
try {
  const raw = localStorage.getItem('biagym-admin-preferences')
  if (raw) {
    const parsed = JSON.parse(raw)
    if (parsed?.state?.theme === 'dark') applyTheme('dark')
  }
} catch {
  /* ignore */
}
