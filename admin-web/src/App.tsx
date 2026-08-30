import { useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { migrateLegacyTokens } from './lib/tokenStorage'
import { useAdminAuthStore } from './store/adminAuthStore'
import { useStudentAuthStore } from './store/studentAuthStore'
import {
  AdminRoute,
  StudentRoute,
  PublicAdminRoute,
  PublicStudentRoute,
} from './routes/AuthGuards'
import Login from './pages/Login'
import StudentLogin from './pages/StudentLogin'
import StudentNoCode from './pages/StudentNoCode'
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

export default function App() {
  const hydrateAdmin = useAdminAuthStore((s) => s.hydrateSession)
  const hydrateStudent = useStudentAuthStore((s) => s.hydrateSession)

  useEffect(() => {
    migrateLegacyTokens()
    void hydrateAdmin()
    void hydrateStudent()
  }, [hydrateAdmin, hydrateStudent])

  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Routes>
        {/* ——— Admin (público) ——— */}
        <Route
          path="/login"
          element={
            <PublicAdminRoute>
              <Login />
            </PublicAdminRoute>
          }
        />

        {/* ——— Aluno (público) ——— */}
        <Route
          path="/aluno/login"
          element={
            <PublicStudentRoute>
              <StudentLogin />
            </PublicStudentRoute>
          }
        />
        <Route
          path="/aluno/sem-codigo"
          element={
            <PublicStudentRoute>
              <StudentNoCode />
            </PublicStudentRoute>
          }
        />

        {/* ——— Aluno (autenticado, sem MainLayout) ——— */}
        <Route
          path="/aluno"
          element={
            <StudentRoute>
              <StudentPortal />
            </StudentRoute>
          }
        />
        <Route path="/aluno/*" element={<Navigate to="/aluno" replace />} />

        {/* ——— Admin (autenticado, MainLayout nas páginas) ——— */}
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
