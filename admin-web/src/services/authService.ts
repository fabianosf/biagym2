import api from './api'
import type { LoginCredentials, AuthUser } from '../types'

export const authService = {
  async login(credentials: LoginCredentials) {
    const { data } = await api.post('/api/auth/login/', credentials)
    const { access, refresh, user } = data

    localStorage.setItem('access_token', access)
    localStorage.setItem('refresh_token', refresh)

    return { tokens: { access, refresh }, user: user as AuthUser }
  },

  async loginWithCode(email: string, access_code: string) {
    const { data } = await api.post('/api/users/login_with_code/', {
      email,
      access_code,
    })
    const { access, refresh, user } = data

    localStorage.setItem('access_token', access)
    localStorage.setItem('refresh_token', refresh)

    return { tokens: { access, refresh }, user: user as AuthUser }
  },

  async logout() {
    const refresh = localStorage.getItem('refresh_token')
    try {
      if (refresh) {
        await api.post('/api/auth/logout/', { refresh })
      }
    } finally {
      localStorage.removeItem('access_token')
      localStorage.removeItem('refresh_token')
    }
  },

  async getProfile(): Promise<AuthUser> {
    const { data } = await api.get('/api/auth/user/')
    return data
  },

  async validateSession(): Promise<AuthUser | null> {
    const token = localStorage.getItem('access_token')
    if (!token) return null

    try {
      const user = await this.getProfile()
      return user
    } catch {
      localStorage.removeItem('access_token')
      localStorage.removeItem('refresh_token')
      return null
    }
  },

  async refreshToken(refresh: string) {
    const { data } = await api.post('/api/auth/token/refresh/', { refresh })
    return data.access as string
  },

  async getStudentDashboard() {
    const { data } = await api.get('/api/users/dashboard/student/')
    return data
  },
}
