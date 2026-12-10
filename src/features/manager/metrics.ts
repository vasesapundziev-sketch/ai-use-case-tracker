import { AI_TOOLS, STATUSES, type AiTool, type Department, type ReviewUseCase, type UseCaseStatus } from '../../types/useCase'

const NO_DEPARTMENT = 'Без оддел'

// Само случаи со статус In use се сметаат во заштедените часови.
function inUse(cases: ReviewUseCase[]): ReviewUseCase[] {
  return cases.filter((c) => c.status === 'In use')
}

export function totalHoursSaved(cases: ReviewUseCase[]): number {
  return inUse(cases).reduce((sum, c) => sum + c.hours_saved_per_week, 0)
}

export function hoursByDepartment(cases: ReviewUseCase[], departments: Department[]): { name: string; hours: number }[] {
  const totals = new Map<string, number>(departments.map((d) => [d.id, 0]))
  let withoutDepartment = 0

  for (const c of inUse(cases)) {
    if (c.department_id && totals.has(c.department_id)) {
      totals.set(c.department_id, (totals.get(c.department_id) ?? 0) + c.hours_saved_per_week)
    } else {
      withoutDepartment += c.hours_saved_per_week
    }
  }

  const rows = departments.map((d) => ({ name: d.name, hours: totals.get(d.id) ?? 0 }))
  if (withoutDepartment > 0) rows.push({ name: NO_DEPARTMENT, hours: withoutDepartment })
  return rows.sort((a, b) => b.hours - a.hours || a.name.localeCompare(b.name))
}

export function countByStatus(cases: ReviewUseCase[]): { status: UseCaseStatus; count: number }[] {
  return STATUSES.map((status) => ({ status, count: cases.filter((c) => c.status === status).length }))
}

export function aiToolRanking(cases: ReviewUseCase[]): { tool: AiTool; count: number; hours: number }[] {
  return AI_TOOLS.map((tool) => {
    const toolCases = cases.filter((c) => c.ai_tool === tool)
    return { tool, count: toolCases.length, hours: totalHoursSaved(toolCases) }
  }).sort(
    (a, b) => b.count - a.count || a.tool.localeCompare(b.tool),
  )
}

export function formatHours(value: number): string {
  return value.toLocaleString('mk-MK', { maximumSignificantDigits: 15 })
}
