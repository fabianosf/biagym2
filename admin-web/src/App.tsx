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
import AccessCodes from './pages/AccessCodes'
import AccessCodeGenerate from './pages/AccessCodeGenerate'
import Analytics from './pages/Analytics'
import BulkAssign from './pages/BulkAssign'

function AdminRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, user } = useAuthStore()
  if (!isAuthenticated) return <Navigate to="/login" replace />
  if (user?.role === 'student') return <Navigate to="/aluno" replace />
  if (user?.role !== 'admin') return <Navigate to="/login" replace />
  return <>{children}</>
}

function StudentRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, user } = useAuthStore()
  if (!isAuthenticated) return <Navigate to="/aluno/login" replace />
  if (user?.role !== 'student') return <Navigate to="/login" replace />
  return <>{children}</>
}

function PublicAdminRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, user } = useAuthStore()
  if (isAuthenticated && user?.role === 'admin') return <Navigate to="/" replace />
  if (isAuthenticated && user?.role === 'student') return <Navigate to="/aluno" replace />
  return <>{children}</>
}

function PublicStudentRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, user } = useAuthStore()
  if (isAuthenticated && user?.role === 'student') return <Navigate to="/aluno" replace />
  if (isAuthenticated && user?.role === 'admin') return <Navigate to="/" replace />
  return <>{children}</>
}

export default function App() {
  return (
    <BrowserRouter>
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
        <Route path="/workouts" element={<AdminRoute><Workouts /></AdminRoute>} />
        <Route path="/workouts/new" element={<AdminRoute><WorkoutForm /></AdminRoute>} />
        <Route path="/workouts/:id/edit" element={<AdminRoute><WorkoutForm /></AdminRoute>} />
        <Route path="/access-codes" element={<AdminRoute><AccessCodes /></AdminRoute>} />
        <Route path="/access-codes/generate" element={<AdminRoute><AccessCodeGenerate /></AdminRoute>} />
        <Route path="/assignments/bulk" element={<AdminRoute><BulkAssign /></AdminRoute>} />
        <Route path="/analytics" element={<AdminRoute><Analytics /></AdminRoute>} />

        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
