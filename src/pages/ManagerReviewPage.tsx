import { useEffect, useMemo, useState } from 'react'
import { AppHeader } from '../components/AppHeader'
import { listAllUseCases } from '../features/manager/reviewApi'
import { ReviewRow } from '../features/manager/ReviewRow'
import { listDepartments } from '../features/use-cases/useCasesApi'
import { STATUSES, type Department, type ReviewUseCase, type UseCaseStatus } from '../types/useCase'

export default function ManagerReviewPage() {
  const [useCases, setUseCases] = useState<ReviewUseCase[]>([])
  const [departments, setDepartments] = useState<Department[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [departmentFilter, setDepartmentFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')

  useEffect(() => {
    let cancelled = false
    Promise.all([listAllUseCases(), listDepartments()])
      .then(([cases, depts]) => {
        if (cancelled) return
        setUseCases(cases)
        setDepartments(depts)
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
  }, [])

  const filtered = useMemo(
    () =>
      useCases.filter(
        (uc) => (!departmentFilter || uc.department_id === departmentFilter) && (!statusFilter || uc.status === statusFilter),
      ),
    [useCases, departmentFilter, statusFilter],
  )

  const handleSaved = (id: string, review: { status: UseCaseStatus; manager_comment: string | null }) => {
    setUseCases((prev) => prev.map((uc) => (uc.id === id ? { ...uc, ...review } : uc)))
  }

  return (
    <main className="card extra-wide">
      <AppHeader />
      <h1>Преглед на use-cases</h1>

      <div className="filters">
        <label>
          Оддел
          <select value={departmentFilter} onChange={(e) => setDepartmentFilter(e.target.value)}>
            <option value="">Сите оддели</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Статус
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">Сите статуси</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
      </div>

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      {loading ? (
        <p>Се вчитува…</p>
      ) : filtered.length === 0 ? (
        <p>Нема записи за избраните филтри.</p>
      ) : (
        <table className="use-cases">
          <thead>
            <tr>
              <th>Наслов и проблем</th>
              <th>Автор</th>
              <th>Оддел</th>
              <th>AI алатка</th>
              <th>Часови/недела</th>
              <th>Статус и коментар</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((uc) => (
              <ReviewRow key={uc.id} useCase={uc} onSaved={handleSaved} />
            ))}
          </tbody>
        </table>
      )}
    </main>
  )
}
