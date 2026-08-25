import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from './store/authStore'
import Login from './pages/Login'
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

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  if (!isAuthenticated) return <Navigate to="/login" replace />
  return <>{children}</>
}

function PublicRoute({ children }: { children: React.ReactNode }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  if (isAuthenticated) return <Navigate to="/" replace />
  return <>{children}</>
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public */}
        <Route
          path="/login"
          element={
            <PublicRoute>
              <Login />
            </PublicRoute>
          }
        />

        {/* Protected */}
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/students"
          element={
            <ProtectedRoute>
              <Students />
            </ProtectedRoute>
          }
        />
        <Route
          path="/students/:id"
          element={
            <ProtectedRoute>
              <StudentDetail />
            </ProtectedRoute>
          }
        />
        <Route
          path="/students/:id/assign"
          element={
            <ProtectedRoute>
              <StudentAssign />
            </ProtectedRoute>
          }
        />

        <Route
          path="/programs"
          element={
            <ProtectedRoute>
              <Programs />
            </ProtectedRoute>
          }
        />
        <Route
          path="/programs/new"
          element={
            <ProtectedRoute>
              <ProgramForm />
            </ProtectedRoute>
          }
        />
        <Route
          path="/programs/:id/edit"
          element={
            <ProtectedRoute>
              <ProgramForm />
            </ProtectedRoute>
          }
        />

        <Route
          path="/workouts"
          element={
            <ProtectedRoute>
              <Workouts />
            </ProtectedRoute>
          }
        />
        <Route
          path="/workouts/new"
          element={
            <ProtectedRoute>
              <WorkoutForm />
            </ProtectedRoute>
          }
        />
        <Route
          path="/workouts/:id/edit"
          element={
            <ProtectedRoute>
              <WorkoutForm />
            </ProtectedRoute>
          }
        />

        <Route
          path="/access-codes"
          element={
            <ProtectedRoute>
              <AccessCodes />
            </ProtectedRoute>
          }
        />
        <Route
          path="/access-codes/generate"
          element={
            <ProtectedRoute>
              <AccessCodeGenerate />
            </ProtectedRoute>
          }
        />

        <Route
          path="/assignments/bulk"
          element={
            <ProtectedRoute>
              <BulkAssign />
            </ProtectedRoute>
          }
        />

        <Route
          path="/analytics"
          element={
            <ProtectedRoute>
              <Analytics />
            </ProtectedRoute>
          }
        />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
