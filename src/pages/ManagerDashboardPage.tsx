import { useEffect, useMemo, useState } from 'react'
import { AppHeader } from '../components/AppHeader'
import { MetricCard } from '../features/manager/MetricCard'
import {
  aiToolRanking,
  countByStatus,
  formatHours,
  hoursByDepartment,
  totalHoursSaved,
} from '../features/manager/metrics'
import { listAllUseCases } from '../features/manager/reviewApi'
import { listDepartments } from '../features/use-cases/useCasesApi'
import type { Department, ReviewUseCase } from '../types/useCase'

export default function ManagerDashboardPage() {
  const [useCases, setUseCases] = useState<ReviewUseCase[]>([])
  const [departments, setDepartments] = useState<Department[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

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

  const total = useMemo(() => totalHoursSaved(useCases), [useCases])
  const byDepartment = useMemo(() => hoursByDepartment(useCases, departments), [useCases, departments])
  const byStatus = useMemo(() => countByStatus(useCases), [useCases])
  const tools = useMemo(() => aiToolRanking(useCases), [useCases])

  return (
    <main className="card extra-wide">
      <AppHeader />
      <h1>Dashboard</h1>

      {error ? (
        <p className="error" role="alert">
          {error}
        </p>
      ) : loading ? (
        <p>Се вчитува…</p>
      ) : (
        <>
          <div className="metric-grid">
            <MetricCard label="Заштедени часови неделно" value={formatHours(total)} hint="Само случаи со статус In use" />
            {byStatus.map(({ status, count }) => (
              <MetricCard key={status} label={`Случаи: ${status}`} value={count} />
            ))}
          </div>

          <div className="metric-grid two-col">
            <MetricCard label="Часови неделно по оддел (In use)">
              <ul className="metric-list">
                {byDepartment.length === 0 && <li>—</li>}
                {byDepartment.map((row) => (
                  <li key={row.name}>
                    <span>{row.name}</span>
                    <strong>{formatHours(row.hours)}</strong>
                  </li>
                ))}
              </ul>
            </MetricCard>
            <MetricCard label="Случаи и заштедени часови по AI алатка">
              <ol className="metric-list">
                {tools.map((row) => (
                  <li key={row.tool}>
                    <span>{row.tool}</span>
                    <strong>{row.count} случаи · {formatHours(row.hours)} ч.</strong>
                  </li>
                ))}
              </ol>
            </MetricCard>
          </div>
        </>
      )}
    </main>
  )
}
