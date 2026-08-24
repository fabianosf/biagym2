import api from './api'
import type { Assignment, AssignmentFormData, PaginatedResponse } from '../types'

export const assignmentService = {
  async list(params?: { user?: string; page?: number }) {
    const { data } = await api.get<PaginatedResponse<Assignment>>('/api/assignments/', { params })
    return data
  },

  async create(formData: AssignmentFormData) {
    const { data } = await api.post<Assignment>('/api/assignments/', formData)
    return data
  },

  async delete(id: string) {
    await api.delete(`/api/assignments/${id}/`)
  },
}
