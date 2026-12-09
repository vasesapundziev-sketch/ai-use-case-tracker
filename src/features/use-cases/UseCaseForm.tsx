import { useState, type FormEvent } from 'react'
import { AI_TOOLS, type AiTool, type Department, type UseCase, type UseCaseInput } from '../../types/useCase'

interface Props {
  initial: UseCase | null
  departments: Department[]
  defaultDepartmentId: string | null
  onSubmit: (input: UseCaseInput) => Promise<void>
  onCancel: () => void
}

export function UseCaseForm({ initial, departments, defaultDepartmentId, onSubmit, onCancel }: Props) {
  const [title, setTitle] = useState(initial?.title ?? '')
  const [problem, setProblem] = useState(initial?.problem ?? '')
  const [aiTool, setAiTool] = useState<AiTool>(initial?.ai_tool ?? 'ChatGPT')
  const [departmentId, setDepartmentId] = useState(initial ? (initial.department_id ?? '') : (defaultDepartmentId ?? ''))
  const [hours, setHours] = useState(String(initial?.hours_saved_per_week ?? 0))
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)

    const hoursValue = Number(hours)
    if (!title.trim()) return setError('Насловот е задолжителен.')
    if (!problem.trim()) return setError('Описот на проблемот е задолжителен.')
    if (hours.trim() === '' || !Number.isFinite(hoursValue) || hoursValue < 0) {
      return setError('Часовите мора да бидат број поголем или еднаков на 0.')
    }

    setSubmitting(true)
    try {
      await onSubmit({
        title: title.trim(),
        problem: problem.trim(),
        ai_tool: aiTool,
        hours_saved_per_week: hoursValue,
        department_id: departmentId || null,
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Непозната грешка.')
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="use-case-form">
      <h2>{initial ? 'Уреди запис' : 'Нов запис'}</h2>
      <label>
        Наслов *
        <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} required />
      </label>
      <label>
        Опис на проблемот *
        <textarea value={problem} onChange={(e) => setProblem(e.target.value)} rows={4} required />
      </label>
      <label>
        AI алатка
        <select value={aiTool} onChange={(e) => setAiTool(e.target.value as AiTool)}>
          {AI_TOOLS.map((tool) => (
            <option key={tool} value={tool}>
              {tool}
            </option>
          ))}
        </select>
      </label>
      <label>
        Оддел
        <select value={departmentId} onChange={(e) => setDepartmentId(e.target.value)}>
          <option value="">— без оддел —</option>
          {departments.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Заштедени часови неделно
        <input type="number" min="0" step="any" value={hours} onChange={(e) => setHours(e.target.value)} required />
      </label>
      {initial && (
        <>
          <label>
            Статус (само за читање)
            <input type="text" value={initial.status} readOnly disabled />
          </label>
          <label>
            Коментар од менаџер (само за читање)
            <textarea value={initial.manager_comment ?? ''} readOnly disabled rows={2} placeholder="—" />
          </label>
        </>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <div className="actions">
        <button type="submit" disabled={submitting}>
          {submitting ? 'Се зачувува…' : 'Зачувај'}
        </button>
        <button type="button" className="secondary" onClick={onCancel} disabled={submitting}>
          Откажи
        </button>
      </div>
    </form>
  )
}
