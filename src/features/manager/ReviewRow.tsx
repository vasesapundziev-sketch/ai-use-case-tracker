import { useState } from 'react'
import { STATUSES, type ReviewUseCase, type UseCaseStatus } from '../../types/useCase'
import { saveReview } from './reviewApi'

interface Props {
  useCase: ReviewUseCase
  onSaved: (id: string, review: { status: UseCaseStatus; manager_comment: string | null }) => void
}

export function ReviewRow({ useCase, onSaved }: Props) {
  const [status, setStatus] = useState<UseCaseStatus>(useCase.status)
  const [comment, setComment] = useState(useCase.manager_comment ?? '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const normalizedComment = comment.trim() === '' ? null : comment.trim()
  const dirty = status !== useCase.status || normalizedComment !== useCase.manager_comment

  const handleSave = async () => {
    setSaving(true)
    setError(null)
    try {
      const saved = await saveReview(useCase.id, { status, manager_comment: normalizedComment })
      setStatus(saved.status)
      setComment(saved.manager_comment ?? '')
      onSaved(useCase.id, saved)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Грешка при зачувување.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <tr>
      <td>
        <strong>{useCase.title}</strong>
        <div className="comment">{useCase.problem}</div>
      </td>
      <td>{useCase.author?.full_name ?? '—'}</td>
      <td>{useCase.department?.name ?? '—'}</td>
      <td>{useCase.ai_tool}</td>
      <td>{useCase.hours_saved_per_week}</td>
      <td className="review-cell">
        <select value={status} onChange={(e) => setStatus(e.target.value as UseCaseStatus)} disabled={saving} aria-label="Статус">
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          rows={2}
          maxLength={500}
          disabled={saving}
          placeholder="Краток коментар"
          aria-label="Коментар од менаџер"
        />
        <button type="button" onClick={handleSave} disabled={!dirty || saving}>
          {saving ? 'Се зачувува…' : 'Зачувај'}
        </button>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
      </td>
    </tr>
  )
}
