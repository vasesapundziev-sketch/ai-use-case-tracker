import { supabase } from '../../lib/supabase'
import type { Department, UseCase, UseCaseInput } from '../../types/useCase'

const COLUMNS =
  'id, user_id, title, problem, ai_tool, hours_saved_per_week, status, manager_comment, department_id, created_at'

export async function listDepartments(): Promise<Department[]> {
  const { data, error } = await supabase.from('departments').select('id, name').order('name')
  if (error) throw new Error(error.message)
  return data
}

// Се филтрира по user_id бидејќи менаџерот преку RLS ги гледа и туѓите записи.
export async function listMyUseCases(userId: string): Promise<UseCase[]> {
  const { data, error } = await supabase
    .from('use_cases')
    .select(COLUMNS)
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
  if (error) throw new Error(error.message)
  return data as UseCase[]
}

// status и manager_comment не се праќаат: базата ги поставува на 'Idea' и NULL.
export async function createUseCase(input: UseCaseInput): Promise<void> {
  const { error } = await supabase.from('use_cases').insert(input)
  if (error) throw new Error(error.message)
}

export async function updateUseCase(id: string, input: UseCaseInput): Promise<void> {
  const { data, error } = await supabase.from('use_cases').update(input).eq('id', id).select('id')
  if (error) throw new Error(error.message)
  if (data.length === 0) throw new Error('Записот не е изменет (нема пристап или веќе не постои).')
}

export async function deleteUseCase(id: string): Promise<void> {
  const { data, error } = await supabase.from('use_cases').delete().eq('id', id).select('id')
  if (error) throw new Error(error.message)
  if (data.length === 0) throw new Error('Записот не е избришан (нема пристап или веќе не постои).')
}
