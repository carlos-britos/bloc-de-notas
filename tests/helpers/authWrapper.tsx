import type { ReactNode } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { AuthContext } from '@/contexts/AuthContext'
import type { AuthContextType } from '@/contexts/AuthContext'

const defaultContext: AuthContextType = {
  user: null,
  session: null,
  loading: false,
  signIn: async () => ({ error: null }),
  signUp: async () => ({ error: null, needsConfirmation: false }),
  signOut: async () => {},
}

export function createAuthWrapper(overrides: Partial<AuthContextType> = {}, initialRoute = '/') {
  const value = { ...defaultContext, ...overrides }

  return function AuthWrapper({ children }: { children: ReactNode }) {
    return (
      <MemoryRouter initialEntries={[initialRoute]}>
        <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
      </MemoryRouter>
    )
  }
}
