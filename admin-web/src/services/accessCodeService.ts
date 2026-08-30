import api from './api'
import type { AccessCode, AccessCodeGenerateData, PaginatedResponse } from '../types'

export const accessCodeService = {
  async list(params?: { is_used?: boolean; page?: number }) {
    const { data } = await api.get<PaginatedResponse<AccessCode>>('/users/access-codes/', { params })
    return data
  },

  async generate(formData: AccessCodeGenerateData) {
    const { data } = await api.post<AccessCode[]>('/users/access-codes/generate/', formData)
    return data
  },

  async invalidate(id: string) {
    const { data } = await api.post(`/users/access-codes/${id}/invalidate/`)
    return data
  },
}
