import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../features/auth/useAuth'

export default function RegisterPage() {
  const { session, loading } = useAuth()
  const navigate = useNavigate()

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  if (!loading && session) return <Navigate to="/my-use-cases" replace />

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setInfo(null)
    setSubmitting(true)
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName.trim() } },
    })
    setSubmitting(false)
    if (error) {
      setError(error.message)
      return
    }
    if (data.session) {
      navigate('/my-use-cases', { replace: true })
    } else {
      setInfo('Регистрацијата е успешна. Потврди ја е-поштата преку линкот што ти го испративме, па најави се.')
    }
  }

  return (
    <main className="card">
      <h1>Регистрација</h1>
      <form onSubmit={onSubmit}>
        <label>
          Име и презиме
          <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} required autoComplete="name" />
        </label>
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
            minLength={6}
            autoComplete="new-password"
          />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        {info && <p className="info" role="status">{info}</p>}
        <button type="submit" disabled={submitting}>{submitting ? 'Се регистрира…' : 'Регистрирај се'}</button>
      </form>
      <p>
        Веќе имаш профил? <Link to="/login">Најави се</Link>
      </p>
    </main>
  )
}
