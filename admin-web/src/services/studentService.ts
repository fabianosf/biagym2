import api from './api'
import type { Student, StudentProgress, PaginatedResponse } from '../types'

export const studentService = {
  async list(params?: { search?: string; status?: string; page?: number; page_size?: number }) {
    const { data } = await api.get<PaginatedResponse<Student>>('/users/', {
      params: { role: 'student', ...params },
    })
    return data
  },

  async get(id: string) {
    const { data } = await api.get<Student>(`/users/${id}/`)
    return data
  },

  async getProgress(id: string) {
    const { data } = await api.get<StudentProgress>(`/users/${id}/progress/`)
    return data
  },

  async getAssignments(id: string) {
    const { data } = await api.get(`/users/${id}/assignments/`)
    return data
  },

  async updateStatus(id: string, status: 'active' | 'blocked' | 'pending') {
    const { data } = await api.patch<Student>(`/users/${id}/status/`, { status })
    return data
  },

  async delete(id: string) {
    await api.delete(`/users/${id}/`)
  },

  async issueCode(id: string) {
    const { data } = await api.post<{ issued_code: string }>(`/users/${id}/issue_code/`)
    return data
  },

  async create(payload: { name: string; email: string }) {
    const { data } = await api.post<{ id: string; email: string; issued_code: string }>('/users/', payload)
    return data
  },

  async update(id: string, payload: {
    name: string
    email: string
    phone: string | null
    birth_date: string | null
    fitness_goal: string | null
    weight: number | null
    height: number | null
  }) {
    const { data } = await api.patch<Student>(`/users/${id}/`, payload)
    return data
  },
}
