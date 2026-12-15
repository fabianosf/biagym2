import { lazy, Suspense, useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate, useParams } from 'react-router-dom'
import { clearLegacyTokenStorage } from './lib/tokenStorage'
import { ensureCsrfCookie } from './services/api'
import { useAdminAuthStore } from './store/adminAuthStore'
import { useStudentAuthStore } from './store/studentAuthStore'
import {
  AdminRoute,
  AuthLoading,
  StudentRoute,
  StudentDoor,
  PublicAdminRoute,
  PublicStudentRoute,
} from './routes/AuthGuards'
import Login from './pages/Login'
import { ForgotScreen, NoCodeScreen, OnboardingScreen, RegisterScreen } from './student/PublicScreens'
import { Phone } from './student/ui'

const screens = () => import('./student/Screens')
const CompleteScreen = lazy(() => screens().then(m => ({ default: m.CompleteScreen })))
const FavoritesScreen = lazy(() => screens().then(m => ({ default: m.FavoritesScreen })))
const HistoryScreen = lazy(() => screens().then(m => ({ default: m.HistoryScreen })))
const HomeScreen = lazy(() => screens().then(m => ({ default: m.HomeScreen })))
const NotificationsScreen = lazy(() => screens().then(m => ({ default: m.NotificationsScreen })))
const PlansScreen = lazy(() => screens().then(m => ({ default: m.PlansScreen })))
const PlayerScreen = lazy(() => screens().then(m => ({ default: m.PlayerScreen })))
const ProfileScreen = lazy(() => screens().then(m => ({ default: m.ProfileScreen })))
const ProgramDetailScreen = lazy(() => screens().then(m => ({ default: m.ProgramDetailScreen })))
const ProgramsScreen = lazy(() => screens().then(m => ({ default: m.ProgramsScreen })))
const ProgressScreen = lazy(() => screens().then(m => ({ default: m.ProgressScreen })))
const SettingsScreen = lazy(() => screens().then(m => ({ default: m.SettingsScreen })))
const WorkoutDetailScreen = lazy(() => screens().then(m => ({ default: m.WorkoutDetailScreen })))
const WorkoutsScreen = lazy(() => screens().then(m => ({ default: m.WorkoutsScreen })))

const Dashboard = lazy(() => import('./pages/Dashboard'))
const Students = lazy(() => import('./pages/Students'))
const StudentCreate = lazy(() => import('./pages/StudentCreate'))
const StudentDetail = lazy(() => import('./pages/StudentDetail'))
const StudentAssign = lazy(() => import('./pages/StudentAssign'))
const Programs = lazy(() => import('./pages/Programs'))
const ProgramForm = lazy(() => import('./pages/ProgramForm'))
const Workouts = lazy(() => import('./pages/Workouts'))
const WorkoutForm = lazy(() => import('./pages/WorkoutForm'))
const WorkoutAssign = lazy(() => import('./pages/WorkoutAssign'))
const ProgramAssign = lazy(() => import('./pages/ProgramAssign'))
const AccessCodes = lazy(() => import('./pages/AccessCodes'))
const AccessCodeGenerate = lazy(() => import('./pages/AccessCodeGenerate'))
const Analytics = lazy(() => import('./pages/Analytics'))
const BulkAssign = lazy(() => import('./pages/BulkAssign'))
const Settings = lazy(() => import('./pages/Settings'))

function LegacyRedirect({ to }: { to: string }) {
  const params = useParams()
  const path = Object.entries(params).reduce(
    (acc, [key, value]) => acc.replace(`:${key}`, value ?? ''),
    to,
  )
  return <Navigate to={path} replace />
}

export default function App() {
  const hydrateAdmin = useAdminAuthStore((s) => s.hydrateSession)
  const hydrateStudent = useStudentAuthStore((s) => s.hydrateSession)

  useEffect(() => {
    clearLegacyTokenStorage()
    void ensureCsrfCookie().catch(() => undefined).finally(() => {
      void hydrateAdmin()
      void hydrateStudent()
    })
  }, [hydrateAdmin, hydrateStudent])

  return (
    <BrowserRouter>
      <Suspense fallback={<AuthLoading />}>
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
        <Route path="/aluno/onboarding" element={<PublicStudentRoute><OnboardingScreen /></PublicStudentRoute>} />
        <Route path="/aluno/login" element={<Navigate to="/aluno" replace />} />
        <Route path="/aluno/cadastro" element={<PublicStudentRoute><RegisterScreen /></PublicStudentRoute>} />
        <Route path="/aluno/recuperar" element={<PublicStudentRoute><ForgotScreen /></PublicStudentRoute>} />
        <Route path="/aluno/sem-codigo" element={<PublicStudentRoute><NoCodeScreen /></PublicStudentRoute>} />

        <Route path="/aluno" element={<StudentDoor><HomeScreen /></StudentDoor>} />
        <Route path="/aluno/treinos" element={<StudentRoute><WorkoutsScreen /></StudentRoute>} />
        <Route path="/aluno/progresso" element={<StudentRoute><ProgressScreen /></StudentRoute>} />
        <Route path="/aluno/perfil" element={<StudentRoute><ProfileScreen /></StudentRoute>} />
        <Route path="/aluno/programas" element={<StudentRoute><Phone><ProgramsScreen /></Phone></StudentRoute>} />
        <Route path="/aluno/programas/:id" element={<StudentRoute><Phone><ProgramDetailScreen /></Phone></StudentRoute>} />
        <Route path="/aluno/treinos/:id" element={<StudentRoute><Phone><WorkoutDetailScreen /></Phone></StudentRoute>} />
        <Route path="/aluno/player/:id" element={<StudentRoute><Phone><PlayerScreen /></Phone></StudentRoute>} />
        <Route path="/aluno/conclusao/:id" element={<StudentRoute><Phone><CompleteScreen /></Phone></StudentRoute>} />
        <Route path="/aluno/favoritos" element={<StudentRoute><Phone><FavoritesScreen /></Phone></StudentRoute>} />
        <Route path="/aluno/historico" element={<StudentRoute><Phone><HistoryScreen /></Phone></StudentRoute>} />
        <Route path="/aluno/configuracoes" element={<StudentRoute><Phone><SettingsScreen /></Phone></StudentRoute>} />
        <Route path="/aluno/planos" element={<StudentRoute><Phone><PlansScreen /></Phone></StudentRoute>} />
        <Route path="/aluno/notificacoes" element={<StudentRoute><Phone><NotificationsScreen /></Phone></StudentRoute>} />

        {/* ——— Admin (autenticado, MainLayout nas páginas) ——— */}
        <Route path="/" element={<AdminRoute><Dashboard /></AdminRoute>} />
        <Route path="/alunos" element={<AdminRoute><Students /></AdminRoute>} />
        <Route path="/alunos/nova" element={<AdminRoute><StudentCreate /></AdminRoute>} />
        <Route path="/alunos/:id" element={<AdminRoute><StudentDetail /></AdminRoute>} />
        <Route path="/alunos/:id/atribuir" element={<AdminRoute><StudentAssign /></AdminRoute>} />
        <Route path="/programas" element={<AdminRoute><Programs /></AdminRoute>} />
        <Route path="/programas/novo" element={<AdminRoute><ProgramForm /></AdminRoute>} />
        <Route path="/programas/:id/editar" element={<AdminRoute><ProgramForm /></AdminRoute>} />
        <Route path="/programas/:id/atribuir" element={<AdminRoute><ProgramAssign /></AdminRoute>} />
        <Route path="/treinos" element={<AdminRoute><Workouts /></AdminRoute>} />
        <Route path="/treinos/novo" element={<AdminRoute><WorkoutForm /></AdminRoute>} />
        <Route path="/treinos/:id/editar" element={<AdminRoute><WorkoutForm /></AdminRoute>} />
        <Route path="/treinos/:id/atribuir" element={<AdminRoute><WorkoutAssign /></AdminRoute>} />
        <Route path="/codigos" element={<AdminRoute><AccessCodes /></AdminRoute>} />
        <Route path="/codigos/gerar" element={<AdminRoute><AccessCodeGenerate /></AdminRoute>} />
        <Route path="/atribuicoes" element={<AdminRoute><BulkAssign /></AdminRoute>} />
        <Route path="/analises" element={<AdminRoute><Analytics /></AdminRoute>} />
        <Route path="/configuracoes" element={<AdminRoute><Settings /></AdminRoute>} />

        <Route path="/students/new" element={<Navigate to="/alunos/nova" replace />} />
        <Route path="/students/:id/assign" element={<LegacyRedirect to="/alunos/:id/atribuir" />} />
        <Route path="/students/:id" element={<LegacyRedirect to="/alunos/:id" />} />
        <Route path="/students" element={<Navigate to="/alunos" replace />} />
        <Route path="/programs/new" element={<Navigate to="/programas/novo" replace />} />
        <Route path="/programs/:id/edit" element={<LegacyRedirect to="/programas/:id/editar" />} />
        <Route path="/programs/:id/assign" element={<LegacyRedirect to="/programas/:id/atribuir" />} />
        <Route path="/programs" element={<Navigate to="/programas" replace />} />
        <Route path="/workouts/new" element={<Navigate to="/treinos/novo" replace />} />
        <Route path="/workouts/:id/edit" element={<LegacyRedirect to="/treinos/:id/editar" />} />
        <Route path="/workouts/:id/assign" element={<LegacyRedirect to="/treinos/:id/atribuir" />} />
        <Route path="/workouts" element={<Navigate to="/treinos" replace />} />
        <Route path="/access-codes/generate" element={<Navigate to="/codigos/gerar" replace />} />
        <Route path="/access-codes" element={<Navigate to="/codigos" replace />} />
        <Route path="/assignments/bulk" element={<Navigate to="/atribuicoes" replace />} />
        <Route path="/analytics" element={<Navigate to="/analises" replace />} />
        <Route path="/settings" element={<Navigate to="/configuracoes" replace />} />

        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
      </Suspense>
    </BrowserRouter>
  )
}
