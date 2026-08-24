import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { AuthUser } from '../types'
import { authService } from '../services/authService'

interface AuthState {
  user: AuthUser | null
  isAuthenticated: boolean
  isLoading: boolean
  error: string | null

  login: (email: string, password: string) => Promise<void>
  logout: () => Promise<void>
  setUser: (user: AuthUser) => void
  clearError: () => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,

      login: async (email, password) => {
        set({ isLoading: true, error: null })
        try {
          const { user } = await authService.login({ email, password })
          if (user.role !== 'admin') {
            await authService.logout()
            throw new Error('Acesso restrito a administradores.')
          }
          set({ user, isAuthenticated: true, isLoading: false })
        } catch (err: unknown) {
          const message =
            err instanceof Error
              ? err.message
              : 'Credenciais inválidas. Tente novamente.'
          set({ error: message, isLoading: false, isAuthenticated: false, user: null })
          throw err
        }
      },

      logout: async () => {
        await authService.logout()
        set({ user: null, isAuthenticated: false })
      },

      setUser: (user) => set({ user, isAuthenticated: true }),

      clearError: () => set({ error: null }),
    }),
    {
      name: 'biagym-admin-auth',
    }
  )
)
