import { adminApi, ensureCsrfCookie, currentSession } from './api'
import { clearAdminTokens } from '../lib/tokenStorage'
import type { LoginCredentials, AuthUser } from '../types'

export const adminAuthService = {
  async login(credentials: LoginCredentials) {
    await ensureCsrfCookie()
    const { data } = await adminApi.post('/auth/login/', credentials)
    clearAdminTokens()
    return { user: data.user as AuthUser }
  },

  async logout() {
    try {
      await adminApi.post('/auth/logout/', {})
    } finally {
      clearAdminTokens()
    }
  },

  async getProfile(): Promise<AuthUser> {
    const { data } = await adminApi.get('/auth/user/')
    return data
  },

  async validateSession(): Promise<AuthUser | null> {
    try {
      const user = await currentSession()
      if (user?.role !== 'admin') {
        clearAdminTokens()
        return null
      }
      return user
    } catch {
      clearAdminTokens()
      return null
    }
  },
}
