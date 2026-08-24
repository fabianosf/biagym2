import api from './api'
import type { Student, StudentProgress, PaginatedResponse } from '../types'

export const studentService = {
  async list(params?: { search?: string; status?: string; page?: number }) {
    const { data } = await api.get<PaginatedResponse<Student>>('/api/users/', {
      params: { role: 'student', ...params },
    })
    return data
  },

  async get(id: string) {
    const { data } = await api.get<Student>(`/api/users/${id}/`)
    return data
  },

  async getProgress(id: string) {
    const { data } = await api.get<StudentProgress>(`/api/users/${id}/progress/`)
    return data
  },

  async getAssignments(id: string) {
    const { data } = await api.get(`/api/users/${id}/assignments/`)
    return data
  },

  async updateStatus(id: string, status: 'active' | 'blocked' | 'pending') {
    const { data } = await api.patch<Student>(`/api/users/${id}/status/`, { status })
    return data
  },

  async delete(id: string) {
    await api.delete(`/api/users/${id}/`)
  },
}
