import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../features/auth/useAuth'

const demoManagerEmail = 'demo-manager@example.com'
// This value is intentionally displayed for the dedicated course demo account.
const demoManagerPassword = import.meta.env.VITE_DEMO_MANAGER_PASSWORD

export default function LoginPage() {
  const { session, loading } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from ?? '/my-use-cases'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  if (!loading && session) return <Navigate to={from} replace />

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    setSubmitting(false)
    if (error) {
      setError(error.message)
      return
    }
    navigate(from, { replace: true })
  }

  return (
    <main className="card">
      <h1>Најава</h1>
      {demoManagerPassword && (
        <section className="demo-account" aria-labelledby="demo-account-heading">
          <h2 id="demo-account-heading">Демо менаџер</h2>
          <p>Е-пошта <code>{demoManagerEmail}</code></p>
          <p>Лозинка <code>{demoManagerPassword}</code></p>
        </section>
      )}
      <form onSubmit={onSubmit}>
        <label>
          Е-пошта
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
        </label>
        <label>
          Лозинка
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="current-password"
          />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <button type="submit" disabled={submitting}>{submitting ? 'Се најавува…' : 'Најави се'}</button>
      </form>
      <p>
        Немаш профил? <Link to="/register">Регистрирај се</Link>
      </p>
    </main>
  )
}
