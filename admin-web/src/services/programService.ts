import api from './api'
import type { Program, ProgramFormData, PaginatedResponse } from '../types'

export const programService = {
  async list(params?: { search?: string; level?: string; page?: number }) {
    const { data } = await api.get<PaginatedResponse<Program>>('/api/programs/', { params })
    return data
  },

  async get(id: string) {
    const { data } = await api.get<Program>(`/api/programs/${id}/`)
    return data
  },

  async create(formData: ProgramFormData) {
    const { data } = await api.post<Program>('/api/programs/', formData)
    return data
  },

  async update(id: string, formData: Partial<ProgramFormData>) {
    const { data } = await api.patch<Program>(`/api/programs/${id}/`, formData)
    return data
  },

  async delete(id: string) {
    await api.delete(`/api/programs/${id}/`)
  },
}
