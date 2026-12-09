import { useEffect, useState } from 'react'
import { useAuth } from '../features/auth/useAuth'
import { UseCaseForm } from '../features/use-cases/UseCaseForm'
import {
  createUseCase,
  deleteUseCase,
  listDepartments,
  listMyUseCases,
  updateUseCase,
} from '../features/use-cases/useCasesApi'
import type { Department, UseCase, UseCaseInput } from '../types/useCase'

const roleLabels = { employee: 'Вработен', manager: 'Менаџер' } as const

type Editing = { mode: 'new' } | { mode: 'edit'; useCase: UseCase } | null

export default function MyUseCasesPage() {
  const { session, profile, signOut } = useAuth()
  const userId = session?.user.id
  const name = profile?.full_name ?? (session?.user.user_metadata?.full_name as string | undefined) ?? session?.user.email

  const [useCases, setUseCases] = useState<UseCase[]>([])
  const [departments, setDepartments] = useState<Department[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [editing, setEditing] = useState<Editing>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    if (!userId) return
    let cancelled = false
    Promise.all([listMyUseCases(userId), listDepartments()])
      .then(([cases, depts]) => {
        if (cancelled) return
        setUseCases(cases)
        setDepartments(depts)
        setError(null)
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Грешка при вчитување.')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [userId, reloadKey])

  const reload = () => setReloadKey((k) => k + 1)

  const handleSubmit = async (input: UseCaseInput) => {
    if (editing?.mode === 'edit') await updateUseCase(editing.useCase.id, input)
    else await createUseCase(input)
    setEditing(null)
    reload()
  }

  const handleDelete = async (useCase: UseCase) => {
    if (!window.confirm(`Дали сигурно сакаш да го избришеш записот „${useCase.title}“?`)) return
    try {
      await deleteUseCase(useCase.id)
      setError(null)
      reload()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Грешка при бришење.')
    }
  }

  return (
    <main className="card wide">
      <header className="bar">
        <div>
          <strong>{name}</strong>
          <span className="badge">{profile ? roleLabels[profile.role] : '—'}</span>
        </div>
        <button type="button" onClick={signOut}>
          Одјави се
        </button>
      </header>

      <div className="bar title-bar">
        <h1>Мои AI use-cases</h1>
        {!editing && (
          <button type="button" onClick={() => setEditing({ mode: 'new' })}>
            Нов запис
          </button>
        )}
      </div>

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      {editing && (
        <UseCaseForm
          key={editing.mode === 'edit' ? editing.useCase.id : 'new'}
          initial={editing.mode === 'edit' ? editing.useCase : null}
          departments={departments}
          defaultDepartmentId={profile?.department_id ?? null}
          onSubmit={handleSubmit}
          onCancel={() => setEditing(null)}
        />
      )}

      {loading ? (
        <p>Се вчитува…</p>
      ) : useCases.length === 0 ? (
        <p>Сè уште немаш записи.</p>
      ) : (
        <table className="use-cases">
          <thead>
            <tr>
              <th>Наслов</th>
              <th>AI алатка</th>
              <th>Часови/недела</th>
              <th>Статус</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {useCases.map((uc) => (
              <tr key={uc.id}>
                <td>
                  {uc.title}
                  {uc.manager_comment && <div className="comment">Менаџер: {uc.manager_comment}</div>}
                </td>
                <td>{uc.ai_tool}</td>
                <td>{uc.hours_saved_per_week}</td>
                <td>
                  <span className="badge">{uc.status}</span>
                </td>
                <td className="row-actions">
                  <button type="button" className="secondary" onClick={() => setEditing({ mode: 'edit', useCase: uc })}>
                    Уреди
                  </button>
                  <button type="button" className="danger" onClick={() => handleDelete(uc)}>
                    Избриши
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </main>
  )
}
