export const AI_TOOLS = ['ChatGPT', 'Claude', 'Copilot', 'Gemini', 'Other'] as const
export type AiTool = (typeof AI_TOOLS)[number]

export type UseCaseStatus = 'Idea' | 'Testing' | 'In use' | 'Rejected'

export interface Department {
  id: string
  name: string
}

export const STATUSES: UseCaseStatus[] = ['Idea', 'Testing', 'In use', 'Rejected']

export interface ReviewUseCase extends UseCase {
  author: { full_name: string } | null
  department: { name: string } | null
}

export interface UseCase {
  id: string
  user_id: string
  title: string
  problem: string
  ai_tool: AiTool
  hours_saved_per_week: number
  status: UseCaseStatus
  manager_comment: string | null
  department_id: string | null
  created_at: string
}

// Само полињата што авторот смее да ги испрати; status и manager_comment ги штити базата.
export interface UseCaseInput {
  title: string
  problem: string
  ai_tool: AiTool
  hours_saved_per_week: number
  department_id: string | null
}
