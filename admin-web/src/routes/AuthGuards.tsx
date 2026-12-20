import { Navigate } from 'react-router-dom'
import { useAdminAuthStore } from '../store/adminAuthStore'
import { useStudentAuthStore } from '../store/studentAuthStore'
import { LoginScreen } from '../student/PublicScreens'
import { CommercialGate } from '../student/Commercial'
import { PublicShell } from '../student/ui'

export function AuthLoading({ variant = 'admin' }: { variant?: 'admin' | 'student' }) {
  if (variant === 'student') {
    return (
      <PublicShell>
        <div className="min-h-full flex items-center justify-center">
          <div className="animate-spin w-10 h-10 border-4 border-[var(--aluno-accent)] border-t-transparent rounded-full" aria-label="Carregando" />
        </div>
      </PublicShell>
    )
  }
  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--app-page)]">
      <div className="animate-spin w-10 h-10 border-4 border-primary-600 border-t-transparent rounded-full" aria-label="Carregando" />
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

export function StudentRoute({ children, allowUnpaid = false }: { children: React.ReactNode; allowUnpaid?: boolean }) {
  const isAuthenticated = useStudentAuthStore((s) => s.isAuthenticated)
  const isHydrating = useStudentAuthStore((s) => s.isHydrating)
  const user = useStudentAuthStore((s) => s.user)

  if (isHydrating) return <AuthLoading variant="student" />
  if (!isAuthenticated || user?.role !== 'student') return <Navigate to="/aluno" replace />
  return <CommercialGate allowUnpaid={allowUnpaid}>{children}</CommercialGate>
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

  if (isHydrating) return <AuthLoading variant="student" />
  if (!isAuthenticated || user?.role !== 'student') return <LoginScreen />
  return <CommercialGate>{children}</CommercialGate>
}

export function PublicStudentRoute({ children }: { children: React.ReactNode }) {
  const isAuthenticated = useStudentAuthStore((s) => s.isAuthenticated)
  const isHydrating = useStudentAuthStore((s) => s.isHydrating)
  const user = useStudentAuthStore((s) => s.user)

  if (isHydrating) return <AuthLoading variant="student" />
  if (isAuthenticated && user?.role === 'student') return <Navigate to="/aluno" replace />
  return <>{children}</>
}
