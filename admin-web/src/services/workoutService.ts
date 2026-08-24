import api from './api'
import type { Workout, WorkoutFormData, PaginatedResponse } from '../types'

export const workoutService = {
  async list(params?: { search?: string; level?: string; type?: string; program?: string; page?: number }) {
    const { data } = await api.get<PaginatedResponse<Workout>>('/api/workouts/', { params })
    return data
  },

  async get(id: string) {
    const { data } = await api.get<Workout>(`/api/workouts/${id}/`)
    return data
  },

  async create(formData: WorkoutFormData) {
    const { data } = await api.post<Workout>('/api/workouts/', formData)
    return data
  },

  async update(id: string, formData: Partial<WorkoutFormData>) {
    const { data } = await api.patch<Workout>(`/api/workouts/${id}/`, formData)
    return data
  },

  async delete(id: string) {
    await api.delete(`/api/workouts/${id}/`)
  },
}
