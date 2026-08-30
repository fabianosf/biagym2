import { adminApi } from './api'
import {
  ADMIN_ACCESS_KEY,
  ADMIN_REFRESH_KEY,
  clearAdminTokens,
} from '../lib/tokenStorage'
import type { LoginCredentials, AuthUser } from '../types'

export const adminAuthService = {
  async login(credentials: LoginCredentials) {
    const { data } = await adminApi.post('/api/auth/login/', credentials)
    const { access, refresh, user } = data

    localStorage.setItem(ADMIN_ACCESS_KEY, access)
    localStorage.setItem(ADMIN_REFRESH_KEY, refresh)

    return { tokens: { access, refresh }, user: user as AuthUser }
  },

  async logout() {
    const refresh = localStorage.getItem(ADMIN_REFRESH_KEY)
    try {
      if (refresh) {
        await adminApi.post('/api/auth/logout/', { refresh })
      }
    } finally {
      clearAdminTokens()
    }
  },

  async getProfile(): Promise<AuthUser> {
    const { data } = await adminApi.get('/api/auth/user/')
    return data
  },

  async validateSession(): Promise<AuthUser | null> {
    const token = localStorage.getItem(ADMIN_ACCESS_KEY)
    if (!token) return null

    try {
      const user = await this.getProfile()
      if (user.role !== 'admin') {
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
