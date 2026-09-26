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
  notifyNewWorkouts: boolean
  setTheme: (theme: Theme) => void
  setLocale: (locale: Locale) => void
  setNotifyNewWorkouts: (value: boolean) => void
}

export const usePreferencesStore = create<PreferencesState>()(
  persist(
    (set) => ({
      theme: 'light',
      locale: 'pt',
      notifyNewWorkouts: true,
      setTheme: (theme) => {
        applyTheme(theme)
        set({ theme })
      },
      setLocale: (locale) => set({ locale }),
      setNotifyNewWorkouts: (notifyNewWorkouts) => set({ notifyNewWorkouts }),
    }),
    {
      name: 'biagym-admin-preferences',
      merge: (persisted, current) => {
        const saved = (persisted ?? {}) as Partial<PreferencesState>
        return {
          ...current,
          ...saved,
          notifyNewWorkouts: saved.notifyNewWorkouts !== false,
        }
      },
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
