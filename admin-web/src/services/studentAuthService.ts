import { studentApi } from './api'
import {
  STUDENT_ACCESS_KEY,
  STUDENT_REFRESH_KEY,
  clearStudentTokens,
} from '../lib/tokenStorage'
import type { AuthUser } from '../types'

function storeSession(data: { access: string; refresh: string; user: AuthUser }) {
  localStorage.setItem(STUDENT_ACCESS_KEY, data.access)
  localStorage.setItem(STUDENT_REFRESH_KEY, data.refresh)
  return { tokens: { access: data.access, refresh: data.refresh }, user: data.user }
}

export const studentAuthService = {
  async loginWithCode(email: string, access_code: string) {
    const { data } = await studentApi.post('/users/login_with_code/', {
      email,
      access_code,
    })
    if (data.must_set_password && !data.access) {
      return { mustSetPassword: true as const }
    }
    return { mustSetPassword: false as const, ...storeSession(data) }
  },

  async setPasswordWithCode(email: string, access_code: string, password: string, password_confirm: string) {
    const { data } = await studentApi.post('/users/set_password_with_code/', {
      email,
      access_code,
      password,
      password_confirm,
    })
    return storeSession(data)
  },

  async loginWithPassword(email: string, password: string) {
    const { data } = await studentApi.post('/users/login_with_password/', {
      email,
      password,
    })
    return storeSession(data)
  },

  async logout() {
    const refresh = localStorage.getItem(STUDENT_REFRESH_KEY)
    try {
      if (refresh) {
        await studentApi.post('/auth/logout/', { refresh })
      }
    } finally {
      clearStudentTokens()
    }
  },

  async getProfile(): Promise<AuthUser> {
    const { data } = await studentApi.get('/auth/user/')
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
    const { data } = await studentApi.get('/users/dashboard/student/')
    return data
  },
}
