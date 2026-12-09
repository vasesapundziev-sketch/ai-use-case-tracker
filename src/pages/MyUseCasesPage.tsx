import { useAuth } from '../features/auth/useAuth'

const roleLabels = { employee: 'Вработен', manager: 'Менаџер' } as const

export default function MyUseCasesPage() {
  const { session, profile, signOut } = useAuth()
  const name = profile?.full_name ?? (session?.user.user_metadata?.full_name as string | undefined) ?? session?.user.email

  return (
    <main className="card wide">
      <header className="bar">
        <div>
          <strong>{name}</strong>
          <span className="badge">{profile ? roleLabels[profile.role] : '—'}</span>
        </div>
        <button type="button" onClick={signOut}>Одјави се</button>
      </header>
      <h1>Мои AI use-cases</h1>
      <p>Листата на записи ќе биде додадена во следниот чекор.</p>
    </main>
  )
}
