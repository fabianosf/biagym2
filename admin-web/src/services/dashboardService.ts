import api from './api'
import type { DashboardStats } from '../types'

export interface DashboardPeriod {
  startDate: string
  endDate: string
}

export const dashboardService = {
  async getStats(period?: DashboardPeriod): Promise<DashboardStats> {
    const { data } = await api.get<DashboardStats>('/users/dashboard/admin/', {
      params: period ? { start_date: period.startDate, end_date: period.endDate } : undefined,
    })
    return data
  },
}
