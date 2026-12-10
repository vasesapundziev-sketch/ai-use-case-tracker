import type { ReactNode } from 'react'

interface Props {
  label: string
  value?: ReactNode
  hint?: string
  children?: ReactNode
}

export function MetricCard({ label, value, hint, children }: Props) {
  return (
    <section className="metric-card">
      <div className="label">{label}</div>
      {value !== undefined && <div className="value">{value}</div>}
      {hint && <div className="label">{hint}</div>}
      {children}
    </section>
  )
}
