import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { AuthUser } from '../types'
import { adminAuthService } from '../services/adminAuthService'
import { getAxiosErrorMessage } from '../services/api'

interface AdminAuthState {
  user: AuthUser | null
  isAuthenticated: boolean
  isLoading: boolean
  isHydrating: boolean
  error: string | null

  hydrateSession: () => Promise<void>
  login: (email: string, password: string) => Promise<void>
  logout: () => Promise<void>
  setUser: (user: AuthUser) => void
  clearError: () => void
}

function extractError(err: unknown): string {
  return getAxiosErrorMessage(err, 'Credenciais inválidas. Tente novamente.')
}

export const useAdminAuthStore = create<AdminAuthState>()(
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
          const user = await adminAuthService.validateSession()
          if (!user) {
            set({ user: null, isAuthenticated: false, isHydrating: false })
            return
          }
          set({ user, isAuthenticated: true, isHydrating: false })
        } catch {
          await adminAuthService.logout().catch(() => {})
          set({ user: null, isAuthenticated: false, isHydrating: false })
        }
      },

      login: async (email, password) => {
        set({ isLoading: true, error: null })
        try {
          const { user } = await adminAuthService.login({
            email: email.trim(),
            password: password.trim(),
          })
          if (user.role !== 'admin') {
            await adminAuthService.logout()
            throw new Error('Este painel é só para administradores. Alunos: use /aluno/login')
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
        await adminAuthService.logout()
        set({ user: null, isAuthenticated: false })
      },

      setUser: (user) => set({ user, isAuthenticated: true }),

      clearError: () => set({ error: null }),
    }),
    {
      name: 'biagym-admin-auth',
      partialize: (state) => ({
        user: state.user?.role === 'admin' ? state.user : null,
        isAuthenticated: state.user?.role === 'admin' ? state.isAuthenticated : false,
      }),
      onRehydrateStorage: () => (state) => {
        if (state && state.user?.role !== 'admin') {
          state.user = null
          state.isAuthenticated = false
        }
      },
    }
  )
)
