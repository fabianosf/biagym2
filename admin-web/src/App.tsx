import { useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from './store/authStore'
import Login from './pages/Login'
import StudentLogin from './pages/StudentLogin'
import StudentPortal from './pages/StudentPortal'
import Dashboard from './pages/Dashboard'
import Students from './pages/Students'
import StudentDetail from './pages/StudentDetail'
import StudentAssign from './pages/StudentAssign'
import Programs from './pages/Programs'
import ProgramForm from './pages/ProgramForm'
import Workouts from './pages/Workouts'
import WorkoutForm from './pages/WorkoutForm'
import WorkoutAssign from './pages/WorkoutAssign'
import ProgramAssign from './pages/ProgramAssign'
import AccessCodes from './pages/AccessCodes'
import AccessCodeGenerate from './pages/AccessCodeGenerate'
import Analytics from './pages/Analytics'
import BulkAssign from './pages/BulkAssign'
import Settings from './pages/Settings'

function AuthLoading() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950">
      <div className="animate-spin w-10 h-10 border-4 border-primary-600 border-t-transparent rounded-full" />
    </div>
  )
}

function AdminRoute({ children }: { children: React.ReactNode }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const isHydrating = useAuthStore((s) => s.isHydrating)
  const user = useAuthStore((s) => s.user)

  if (isHydrating) return <AuthLoading />
  if (!isAuthenticated) return <Navigate to="/login" replace />
  if (user?.role === 'student') return <Navigate to="/aluno" replace />
  if (user?.role !== 'admin') return <Navigate to="/login" replace />
  return <>{children}</>
}

function StudentRoute({ children }: { children: React.ReactNode }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const isHydrating = useAuthStore((s) => s.isHydrating)
  const user = useAuthStore((s) => s.user)

  if (isHydrating) return <AuthLoading />
  if (!isAuthenticated) return <Navigate to="/aluno/login" replace />
  if (user?.role !== 'student') return <Navigate to="/login" replace />
  return <>{children}</>
}

function PublicAdminRoute({ children }: { children: React.ReactNode }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const isHydrating = useAuthStore((s) => s.isHydrating)
  const user = useAuthStore((s) => s.user)

  if (isHydrating) return <AuthLoading />
  if (isAuthenticated && user?.role === 'admin') return <Navigate to="/" replace />
  if (isAuthenticated && user?.role === 'student') return <Navigate to="/aluno" replace />
  return <>{children}</>
}

function PublicStudentRoute({ children }: { children: React.ReactNode }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const isHydrating = useAuthStore((s) => s.isHydrating)
  const user = useAuthStore((s) => s.user)

  if (isHydrating) return <AuthLoading />
  if (isAuthenticated && user?.role === 'student') return <Navigate to="/aluno" replace />
  if (isAuthenticated && user?.role === 'admin') return <Navigate to="/" replace />
  return <>{children}</>
}

export default function App() {
  const hydrateSession = useAuthStore((s) => s.hydrateSession)

  useEffect(() => {
    void hydrateSession()
  }, [hydrateSession])

  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Routes>
        <Route
          path="/login"
          element={
            <PublicAdminRoute>
              <Login />
            </PublicAdminRoute>
          }
        />

        <Route
          path="/aluno/login"
          element={
            <PublicStudentRoute>
              <StudentLogin />
            </PublicStudentRoute>
          }
        />
        <Route
          path="/aluno"
          element={
            <StudentRoute>
              <StudentPortal />
            </StudentRoute>
          }
        />

        <Route path="/" element={<AdminRoute><Dashboard /></AdminRoute>} />
        <Route path="/students" element={<AdminRoute><Students /></AdminRoute>} />
        <Route path="/students/:id" element={<AdminRoute><StudentDetail /></AdminRoute>} />
        <Route path="/students/:id/assign" element={<AdminRoute><StudentAssign /></AdminRoute>} />
        <Route path="/programs" element={<AdminRoute><Programs /></AdminRoute>} />
        <Route path="/programs/new" element={<AdminRoute><ProgramForm /></AdminRoute>} />
        <Route path="/programs/:id/edit" element={<AdminRoute><ProgramForm /></AdminRoute>} />
        <Route path="/programs/:id/assign" element={<AdminRoute><ProgramAssign /></AdminRoute>} />
        <Route path="/workouts" element={<AdminRoute><Workouts /></AdminRoute>} />
        <Route path="/workouts/new" element={<AdminRoute><WorkoutForm /></AdminRoute>} />
        <Route path="/workouts/:id/edit" element={<AdminRoute><WorkoutForm /></AdminRoute>} />
        <Route path="/workouts/:id/assign" element={<AdminRoute><WorkoutAssign /></AdminRoute>} />
        <Route path="/access-codes" element={<AdminRoute><AccessCodes /></AdminRoute>} />
        <Route path="/access-codes/generate" element={<AdminRoute><AccessCodeGenerate /></AdminRoute>} />
        <Route path="/assignments/bulk" element={<AdminRoute><BulkAssign /></AdminRoute>} />
        <Route path="/analytics" element={<AdminRoute><Analytics /></AdminRoute>} />
        <Route path="/settings" element={<AdminRoute><Settings /></AdminRoute>} />

        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
