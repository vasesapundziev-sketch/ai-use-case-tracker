import { NavLink } from 'react-router-dom'
import { useAuth } from '../features/auth/useAuth'

const roleLabels = { employee: 'Вработен', manager: 'Менаџер' } as const

export function AppHeader() {
  const { session, profile, signOut } = useAuth()
  const name = profile?.full_name ?? (session?.user.user_metadata?.full_name as string | undefined) ?? session?.user.email

  return (
    <header className="bar app-header">
      <div className="bar-left">
        <div>
          <strong>{name}</strong>
          <span className="badge">{profile ? roleLabels[profile.role] : '—'}</span>
        </div>
        <nav className="nav">
          <NavLink to="/my-use-cases">Мои use-cases</NavLink>
          {profile?.role === 'manager' && <NavLink to="/manager/dashboard">Dashboard</NavLink>}
          {profile?.role === 'manager' && <NavLink to="/manager/review">Преглед (менаџер)</NavLink>}
        </nav>
      </div>
      <button type="button" onClick={signOut}>
        Одјави се
      </button>
    </header>
  )
}
