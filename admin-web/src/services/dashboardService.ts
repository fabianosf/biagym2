import api from './api'
import type { DashboardStats } from '../types'

export const dashboardService = {
  async getStats(): Promise<DashboardStats> {
    const [studentsRes, programsRes, workoutsRes, codesRes] = await Promise.all([
      api.get('/api/users/', { params: { role: 'student', page_size: 200 } }),
      api.get('/api/programs/'),
      api.get('/api/workouts/'),
      api.get('/api/users/access-codes/'),
    ])

    const students: any[] = studentsRes.data.results ?? studentsRes.data ?? []

    const active = students.filter((u) => u.status === 'active').length
    const pending = students.filter((u) => u.status === 'pending').length
    const blocked = students.filter((u) => u.status === 'blocked').length

    const totalPrograms =
      programsRes.data.count ?? (programsRes.data.results ?? programsRes.data).length
    const totalWorkouts =
      workoutsRes.data.count ?? (workoutsRes.data.results ?? workoutsRes.data).length

    const allCodes: any[] = codesRes.data.results ?? codesRes.data ?? []
    const totalCodes = codesRes.data.count ?? allCodes.length
    const usedCodes = allCodes.filter((c) => c.is_used).length

    // Recent signups — last 5 ordered by created_at desc (already sorted by backend)
    const recentSignups = students.slice(0, 5)

    return {
      total_students: studentsRes.data.count ?? students.length,
      active_students: active,
      pending_students: pending,
      blocked_students: blocked,
      total_programs: totalPrograms,
      total_workouts: totalWorkouts,
      total_assignments: 0,
      total_access_codes: totalCodes,
      used_access_codes: usedCodes,
      recent_signups: recentSignups,
    }
  },
}
