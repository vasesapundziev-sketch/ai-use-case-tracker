export type Role = 'employee' | 'manager'

export interface Profile {
  id: string
  full_name: string
  role: Role
  department_id: string | null
}
