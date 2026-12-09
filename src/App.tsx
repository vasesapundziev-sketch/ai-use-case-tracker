import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './features/auth/AuthProvider'
import { ProtectedRoute } from './features/auth/ProtectedRoute'
import LoginPage from './pages/LoginPage'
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
          </Route>
          <Route path="*" element={<Navigate to="/my-use-cases" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}
