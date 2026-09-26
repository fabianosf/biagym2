import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { AuthUser } from '../types'
import { studentAuthService } from '../services/studentAuthService'
import { getAxiosErrorMessage } from '../services/api'

interface StudentAuthState {
  user: AuthUser | null
  isAuthenticated: boolean
  isLoading: boolean
  isHydrating: boolean
  error: string | null

  hydrateSession: () => Promise<void>
  login: (email: string, accessCode: string) => Promise<'session' | 'password'>
  loginWithPassword: (email: string, password: string) => Promise<void>
  setPassword: (email: string, accessCode: string, password: string, confirm: string) => Promise<void>
  logout: () => Promise<void>
  clearError: () => void
}

function extractError(err: unknown): string {
  return getAxiosErrorMessage(err, 'E-mail ou código de acesso inválidos. Verifique os dados ou fale com seu treinador.')
}

export const useStudentAuthStore = create<StudentAuthState>()(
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
          const user = await studentAuthService.validateSession()
          if (!user) {
            set({ user: null, isAuthenticated: false, isHydrating: false })
            return
          }
          set({ user, isAuthenticated: true, isHydrating: false })
        } catch {
          await studentAuthService.logout().catch(() => {})
          set({ user: null, isAuthenticated: false, isHydrating: false })
        }
      },

      login: async (email, accessCode) => {
        set({ isLoading: true, error: null })
        try {
          const result = await studentAuthService.loginWithCode(email, accessCode)
          if (result.mustSetPassword) {
            set({ isLoading: false })
            return 'password'
          }
          const user = result.user
          if (user.role !== 'student') {
            await studentAuthService.logout()
            throw new Error('Esta área é exclusiva para alunos.')
          }
          if (user.status !== 'active') {
            await studentAuthService.logout()
            throw new Error('Sua conta ainda não está ativa. Aguarde o administrador.')
          }
          set({ user, isAuthenticated: true, isLoading: false })
          return 'session'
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

      loginWithPassword: async (email, password) => {
        set({ isLoading: true, error: null })
        try {
          const { user } = await studentAuthService.loginWithPassword(email, password)
          if (user.role !== 'student') {
            await studentAuthService.logout()
            throw new Error('Esta área é exclusiva para alunos.')
          }
          if (user.status !== 'active') {
            await studentAuthService.logout()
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

      setPassword: async (email, accessCode, password, confirm) => {
        set({ isLoading: true, error: null })
        try {
          const { user } = await studentAuthService.setPasswordWithCode(email, accessCode, password, confirm)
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
        await studentAuthService.logout()
        set({ user: null, isAuthenticated: false })
      },

      clearError: () => set({ error: null }),
    }),
    {
      name: 'biagym-student-auth',
      partialize: (state) => ({
        user: state.user?.role === 'student' ? state.user : null,
        isAuthenticated: state.user?.role === 'student' ? state.isAuthenticated : false,
      }),
      onRehydrateStorage: () => (state) => {
        if (state && state.user?.role !== 'student') {
          state.user = null
          state.isAuthenticated = false
        }
      },
    }
  )
)
