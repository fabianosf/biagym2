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
  loginStudent: (email: string, accessCode: string) => Promise<void>
  logout: () => Promise<void>
  setUser: (user: AuthUser) => void
  clearError: () => void
}

function extractError(err: unknown): string {
  const ax = err as { readableMessage?: string; message?: string }
  return (
    ax.readableMessage ||
    (err instanceof Error ? err.message : null) ||
    'Credenciais inválidas. Tente novamente.'
  )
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
    }
  )
)
