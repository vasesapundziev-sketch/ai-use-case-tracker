import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from './useAuth'

// UI-заштита за навигација; вистинските дозволи ги спроведуваат RLS и тригерите во базата.
export function ManagerRoute() {
  const { profile, loading } = useAuth()

  if (loading) return <p className="center">Се вчитува…</p>
  if (profile?.role !== 'manager') return <Navigate to="/my-use-cases" replace />
  return <Outlet />
}
