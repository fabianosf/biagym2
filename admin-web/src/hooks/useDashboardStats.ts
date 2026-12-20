import { useCallback, useEffect, useState } from 'react'
import { dashboardService, type DashboardPeriod } from '../services/dashboardService'
import { getAxiosErrorMessage } from '../services/api'
import type { DashboardStats } from '../types'

export function useDashboardStats(period?: DashboardPeriod) {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const startDate = period?.startDate
  const endDate = period?.endDate

  const reload = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await dashboardService.getStats(
        startDate && endDate ? { startDate, endDate } : undefined
      )
      setStats(data)
    } catch (err) {
      setStats(null)
      setError(
        getAxiosErrorMessage(
          err,
          'Não foi possível carregar os dados. Verifique se a API está rodando.'
        )
      )
    } finally {
      setLoading(false)
    }
  }, [startDate, endDate])

  useEffect(() => {
    reload()
  }, [reload])

  return { stats, loading, error, reload }
}
