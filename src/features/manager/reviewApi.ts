import { supabase } from '../../lib/supabase'
import type { ReviewUseCase, UseCaseStatus } from '../../types/useCase'

const COLUMNS =
  'id, user_id, title, problem, ai_tool, hours_saved_per_week, status, manager_comment, department_id, created_at, ' +
  'author:profiles(full_name), department:departments(name)'

// Менаџерот ги добива сите записи преку RLS политиката; именото на авторот доаѓа од profiles.
export async function listAllUseCases(): Promise<ReviewUseCase[]> {
  const { data, error } = await supabase.from('use_cases').select(COLUMNS).order('created_at', { ascending: false })
  if (error) throw new Error(error.message)
  return data as unknown as ReviewUseCase[]
}

// Се праќаат само status и manager_comment; другите колони на туѓ запис ги брани тригерот.
export async function saveReview(
  id: string,
  review: { status: UseCaseStatus; manager_comment: string | null },
): Promise<{ status: UseCaseStatus; manager_comment: string | null }> {
  const { data, error } = await supabase
    .from('use_cases')
    .update({ status: review.status, manager_comment: review.manager_comment })
    .eq('id', id)
    .select('status, manager_comment')
  if (error) throw new Error(error.message)
  if (data.length === 0) throw new Error('Записот не е изменет (нема пристап или веќе не постои).')
  return data[0] as { status: UseCaseStatus; manager_comment: string | null }
}
