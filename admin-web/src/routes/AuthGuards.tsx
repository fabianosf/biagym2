import { Navigate } from 'react-router-dom'
import { useAdminAuthStore } from '../store/adminAuthStore'
import { useStudentAuthStore } from '../store/studentAuthStore'
import { LoginScreen } from '../student/PublicScreens'

export function AuthLoading() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950">
      <div className="animate-spin w-10 h-10 border-4 border-primary-600 border-t-transparent rounded-full" />
    </div>
  )
}

export function AdminRoute({ children }: { children: React.ReactNode }) {
  const isAuthenticated = useAdminAuthStore((s) => s.isAuthenticated)
  const isHydrating = useAdminAuthStore((s) => s.isHydrating)
  const user = useAdminAuthStore((s) => s.user)

  if (isHydrating) return <AuthLoading />
  if (!isAuthenticated || user?.role !== 'admin') return <Navigate to="/login" replace />
  return <>{children}</>
}

export function StudentRoute({ children }: { children: React.ReactNode }) {
  const isAuthenticated = useStudentAuthStore((s) => s.isAuthenticated)
  const isHydrating = useStudentAuthStore((s) => s.isHydrating)
  const user = useStudentAuthStore((s) => s.user)

  if (isHydrating) return <AuthLoading />
  if (!isAuthenticated || user?.role !== 'student') return <Navigate to="/aluno" replace />
  return <>{children}</>
}

export function PublicAdminRoute({ children }: { children: React.ReactNode }) {
  const isAuthenticated = useAdminAuthStore((s) => s.isAuthenticated)
  const isHydrating = useAdminAuthStore((s) => s.isHydrating)
  const user = useAdminAuthStore((s) => s.user)

  if (isHydrating) return <AuthLoading />
  if (isAuthenticated && user?.role === 'admin') return <Navigate to="/" replace />
  return <>{children}</>
}

export function StudentDoor({ children }: { children: React.ReactNode }) {
  const isAuthenticated = useStudentAuthStore((s) => s.isAuthenticated)
  const isHydrating = useStudentAuthStore((s) => s.isHydrating)
  const user = useStudentAuthStore((s) => s.user)

  if (isHydrating) return <AuthLoading />
  if (!isAuthenticated || user?.role !== 'student') return <LoginScreen />
  return <>{children}</>
}

export function PublicStudentRoute({ children }: { children: React.ReactNode }) {
  const isAuthenticated = useStudentAuthStore((s) => s.isAuthenticated)
  const isHydrating = useStudentAuthStore((s) => s.isHydrating)
  const user = useStudentAuthStore((s) => s.user)

  if (isHydrating) return <AuthLoading />
  if (isAuthenticated && user?.role === 'student') return <Navigate to="/aluno" replace />
  return <>{children}</>
}
