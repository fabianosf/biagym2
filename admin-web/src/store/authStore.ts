import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { AuthUser } from '../types'
import { authService } from '../services/authService'
import { getAxiosErrorMessage } from '../services/api'

interface AuthState {
  user: AuthUser | null
  isAuthenticated: boolean
  isLoading: boolean
  isHydrating: boolean
  error: string | null

  hydrateSession: () => Promise<void>
  login: (email: string, password: string) => Promise<void>
  loginStudent: (email: string, accessCode: string) => Promise<void>
  logout: () => Promise<void>
  setUser: (user: AuthUser) => void
  clearError: () => void
}

function extractError(err: unknown): string {
  return getAxiosErrorMessage(err, 'Credenciais inválidas. Tente novamente.')
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      isAuthenticated: false,
      isLoading: false,
      isHydrating: true,
      error: null,

      hydrateSession: async () => {
        set({ isHydrating: true })
        try {
          const user = await authService.validateSession()
          if (!user) {
            set({ user: null, isAuthenticated: false, isHydrating: false })
            return
          }
          set({ user, isAuthenticated: true, isHydrating: false })
        } catch {
          await authService.logout().catch(() => {})
          set({ user: null, isAuthenticated: false, isHydrating: false })
        }
      },

      login: async (email, password) => {
        set({ isLoading: true, error: null })
        try {
          const { user } = await authService.login({
            email: email.trim(),
            password: password.trim(),
          })
          if (user.role !== 'admin') {
            await authService.logout()
            throw new Error(
              'Este painel é só para administradores. Alunos: use /aluno/login'
            )
          }
          set({ user, isAuthenticated: true, isLoading: false })
        } catch (err: unknown) {
          set({
            error: extractError(err),
            isLoading: false,
            isAuthenticated: false,
            user: null,
          })
          throw err
        }
      },

      loginStudent: async (email, accessCode) => {
        set({ isLoading: true, error: null })
        try {
          const { user } = await authService.loginWithCode(email, accessCode)
          if (user.role !== 'student') {
            await authService.logout()
            throw new Error('Esta área é exclusiva para alunos.')
          }
          if (user.status !== 'active') {
            await authService.logout()
            throw new Error('Sua conta ainda não está ativa. Aguarde o administrador.')
          }
          set({ user, isAuthenticated: true, isLoading: false })
        } catch (err: unknown) {
          set({
            error: extractError(err),
            isLoading: false,
            isAuthenticated: false,
            user: null,
          })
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
      partialize: (state) => ({
        user: state.user,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
)
