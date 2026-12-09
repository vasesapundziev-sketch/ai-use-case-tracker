import { createContext } from 'react'
import type { Session } from '@supabase/supabase-js'
import type { Profile } from '../../types/profile'

export interface AuthState {
  session: Session | null
  profile: Profile | null
  loading: boolean
  signOut: () => Promise<void>
}

export const AuthContext = createContext<AuthState | undefined>(undefined)
