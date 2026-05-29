import { createContext } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import type { Role, UserProfile } from '../types'

export interface AuthContextValue {
  session: Session | null
  user: User | null
  profile: UserProfile | null
  role: Role
  loading: boolean
  signIn: (email: string, password: string, persistSession?: boolean) => Promise<{ error: string | null }>
  signOut: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)
