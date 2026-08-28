import api from './api'
import type { AuthUser } from '../types'

export interface ProfileUpdateData {
  first_name: string
  last_name: string
  phone?: string
  avatar_url?: string
}

export interface PasswordChangeData {
  old_password: string
  new_password1: string
  new_password2: string
}

export const settingsService = {
  async getProfile(): Promise<AuthUser> {
    const { data } = await api.get<AuthUser>('/api/auth/user/')
    return data
  },

  async updateProfile(id: string, payload: ProfileUpdateData): Promise<AuthUser> {
    const { data } = await api.patch<AuthUser>(`/api/users/${id}/`, payload)
    return data
  },

  async changePassword(payload: PasswordChangeData): Promise<void> {
    await api.post('/api/auth/password/change/', payload)
  },
}
