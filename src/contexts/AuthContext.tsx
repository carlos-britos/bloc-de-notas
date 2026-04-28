import { createContext, useEffect, useState, useCallback } from 'react'
import type { ReactNode } from 'react'
import type { User, Session } from '@supabase/supabase-js'
import {
  signIn as supabaseSignIn,
  signUp as supabaseSignUp,
  signOut as supabaseSignOut,
  getSession,
  onAuthStateChange,
} from '@/lib/supabase/auth'

export interface AuthContextType {
  user: User | null
  session: Session | null
  loading: boolean
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>
  signUp: (
    email: string,
    password: string
  ) => Promise<{ error: Error | null; needsConfirmation: boolean }>
  signOut: () => Promise<void>
}

export const AuthContext = createContext<AuthContextType | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getSession().then(({ data }) => {
      setSession(data.session)
      setUser(data.session?.user ?? null)
      setLoading(false)
    })

    const {
      data: { subscription },
    } = onAuthStateChange(async (_event, newSession) => {
      setSession(newSession)
      setUser(newSession?.user ?? null)
    })

    return () => subscription.unsubscribe()
  }, [])

  const signIn = useCallback(async (email: string, password: string) => {
    const { error } = await supabaseSignIn(email, password)
    return { error: error ? new Error('Email o contraseña incorrectos') : null }
  }, [])

  const signUp = useCallback(async (email: string, password: string) => {
    const { data, error } = await supabaseSignUp(email, password)
    if (error) {
      return {
        error: new Error('No se pudo crear la cuenta. Verifica los datos e intenta de nuevo.'),
        needsConfirmation: false,
      }
    }
    // Si el usuario fue creado pero no tiene sesión, necesita confirmar email
    const needsConfirmation = !!data.user && !data.session
    return { error: null, needsConfirmation }
  }, [])

  const handleSignOut = useCallback(async () => {
    await supabaseSignOut()
  }, [])

  return (
    <AuthContext.Provider
      value={{ user, session, loading, signIn, signUp, signOut: handleSignOut }}
    >
      {children}
    </AuthContext.Provider>
  )
}
