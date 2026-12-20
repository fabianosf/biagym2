import { studentApi, ensureCsrfCookie, currentSession } from './api'
import { clearStudentTokens } from '../lib/tokenStorage'
import type { AuthUser } from '../types'

export const studentAuthService = {
  async loginWithCode(email: string, access_code: string) {
    await ensureCsrfCookie()
    const { data } = await studentApi.post('/users/login_with_code/', {
      email,
      access_code,
    })
    if (data.must_set_password && !data.user) {
      return { mustSetPassword: true as const }
    }
    clearStudentTokens()
    return { mustSetPassword: false as const, user: data.user as AuthUser }
  },

  async setPasswordWithCode(email: string, access_code: string, password: string, password_confirm: string) {
    await ensureCsrfCookie()
    const { data } = await studentApi.post('/users/set_password_with_code/', {
      email,
      access_code,
      password,
      password_confirm,
    })
    clearStudentTokens()
    return { user: data.user as AuthUser }
  },

  async loginWithPassword(email: string, password: string) {
    await ensureCsrfCookie()
    const { data } = await studentApi.post('/users/login_with_password/', {
      email,
      password,
    })
    clearStudentTokens()
    return { user: data.user as AuthUser }
  },

  async logout() {
    try {
      await studentApi.post('/auth/logout/', {})
    } finally {
      clearStudentTokens()
    }
  },

  async getProfile(): Promise<AuthUser> {
    const { data } = await studentApi.get('/auth/user/')
    return data
  },

  async validateSession(): Promise<AuthUser | null> {
    try {
      const user = await currentSession()
      if (user?.role !== 'student') {
        clearStudentTokens()
        return null
      }
      return user
    } catch {
      clearStudentTokens()
      return null
    }
  },

  async getStudentDashboard() {
    const { data } = await studentApi.get('/users/dashboard/student/')
    return data
  },
}
