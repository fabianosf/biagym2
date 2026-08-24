import api from './api'
import type { DashboardStats } from '../types'

export const dashboardService = {
  async getStats(): Promise<DashboardStats> {
    // Aggregate stats from multiple endpoints in parallel
    const [usersRes, programsRes, workoutsRes, assignmentsRes, codesRes] = await Promise.all([
      api.get('/api/users/'),
      api.get('/api/programs/'),
      api.get('/api/workouts/'),
      api.get('/api/assignments/'),
      api.get('/api/users/access-codes/'),
    ])

    const allUsers = usersRes.data.results ?? usersRes.data
    const students = Array.isArray(allUsers)
      ? allUsers.filter((u: { role: string }) => u.role === 'student')
      : []

    return {
      total_students: students.length,
      active_students: students.filter((u: { status: string }) => u.status === 'active').length,
      pending_students: students.filter((u: { status: string }) => u.status === 'pending').length,
      blocked_students: students.filter((u: { status: string }) => u.status === 'blocked').length,
      total_programs: programsRes.data.count ?? (programsRes.data.results ?? programsRes.data).length,
      total_workouts: workoutsRes.data.count ?? (workoutsRes.data.results ?? workoutsRes.data).length,
      total_assignments: assignmentsRes.data.count ?? (assignmentsRes.data.results ?? assignmentsRes.data).length,
      total_access_codes: codesRes.data.count ?? (codesRes.data.results ?? codesRes.data).length,
      used_access_codes: (codesRes.data.results ?? codesRes.data).filter((c: { is_used: boolean }) => c.is_used).length,
      recent_signups: students.slice(0, 5),
    }
  },
}
