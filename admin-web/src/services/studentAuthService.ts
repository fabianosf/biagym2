import { studentApi } from './api'
import {
  STUDENT_ACCESS_KEY,
  STUDENT_REFRESH_KEY,
  clearStudentTokens,
} from '../lib/tokenStorage'
import type { AuthUser } from '../types'

export const studentAuthService = {
  async loginWithCode(email: string, access_code: string) {
    const { data } = await studentApi.post('/api/users/login_with_code/', {
      email,
      access_code,
    })
    const { access, refresh, user } = data

    localStorage.setItem(STUDENT_ACCESS_KEY, access)
    localStorage.setItem(STUDENT_REFRESH_KEY, refresh)

    return { tokens: { access, refresh }, user: user as AuthUser }
  },

  async logout() {
    const refresh = localStorage.getItem(STUDENT_REFRESH_KEY)
    try {
      if (refresh) {
        await studentApi.post('/api/auth/logout/', { refresh })
      }
    } finally {
      clearStudentTokens()
    }
  },

  async getProfile(): Promise<AuthUser> {
    const { data } = await studentApi.get('/api/auth/user/')
    return data
  },

  async validateSession(): Promise<AuthUser | null> {
    const token = localStorage.getItem(STUDENT_ACCESS_KEY)
    if (!token) return null

    try {
      const user = await this.getProfile()
      if (user.role !== 'student') {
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
    const { data } = await studentApi.get('/api/users/dashboard/student/')
    return data
  },
}
