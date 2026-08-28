import { useCallback, useEffect, useState } from 'react'
import { dashboardService } from '../services/dashboardService'
import { getAxiosErrorMessage } from '../services/api'
import type { DashboardStats } from '../types'

export function useDashboardStats() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const reload = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await dashboardService.getStats()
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
  }, [])

  useEffect(() => {
    reload()
  }, [reload])

  return { stats, loading, error, reload }
}
