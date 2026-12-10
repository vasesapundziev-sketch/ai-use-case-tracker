import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './features/auth/AuthProvider'
import { ManagerRoute } from './features/auth/ManagerRoute'
import { ProtectedRoute } from './features/auth/ProtectedRoute'
import LoginPage from './pages/LoginPage'
import ManagerDashboardPage from './pages/ManagerDashboardPage'
import ManagerReviewPage from './pages/ManagerReviewPage'
import MyUseCasesPage from './pages/MyUseCasesPage'
import RegisterPage from './pages/RegisterPage'

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route element={<ProtectedRoute />}>
            <Route path="/my-use-cases" element={<MyUseCasesPage />} />
            <Route element={<ManagerRoute />}>
              <Route path="/manager/dashboard" element={<ManagerDashboardPage />} />
              <Route path="/manager/review" element={<ManagerReviewPage />} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/my-use-cases" replace />} />
        </Routes>
        <footer className="app-footer">
          <a href="https://github.com/vasesapundziev-sketch/ai-use-case-tracker">Проектот на GitHub</a>
        </footer>
      </AuthProvider>
    </BrowserRouter>
  )
}
