import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AuthProvider } from './auth/AuthProvider'
import { useAuth } from './auth/useAuth'
import { AppShell } from './components/AppShell'
import { PageLoader } from './components/Feedback'
import { ProtectedRoute } from './components/ProtectedRoute'
import { DashboardPage } from './pages/DashboardPage'
import { LoginPage } from './pages/LoginPage'
import { ShuttlePage } from './pages/ShuttlePage'
import { UsersPage } from './pages/UsersPage'
import { WarehousePage } from './pages/WarehousePage'

function HomeRedirect() {
  const { user, isLoading } = useAuth()
  if (isLoading) return <PageLoader label="Restoring your secure session" />
  if (!user) return <Navigate to="/login" replace />
  return <Navigate to={user.role === 'TECHNICIAN' ? '/warehouse' : '/dashboard'} replace />
}

function LoginRoute() {
  const { user, isLoading } = useAuth()
  const location = useLocation()
  if (isLoading) return <PageLoader label="Restoring your secure session" />
  if (user) {
    const state = location.state as { from?: string } | null
    return (
      <Navigate
        to={state?.from || (user.role === 'TECHNICIAN' ? '/warehouse' : '/dashboard')}
        replace
      />
    )
  }
  return <LoginPage />
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginRoute />} />
      <Route element={<ProtectedRoute />}>
        <Route element={<AppShell />}>
          <Route index element={<HomeRedirect />} />
          <Route path="warehouse" element={<WarehousePage />} />
          <Route path="shuttle" element={<ShuttlePage />} />
          <Route element={<ProtectedRoute roles={['ADMIN', 'AUDITOR']} />}>
            <Route path="dashboard" element={<DashboardPage />} />
          </Route>
          <Route element={<ProtectedRoute roles={['ADMIN']} />}>
            <Route path="users" element={<UsersPage />} />
          </Route>
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App
