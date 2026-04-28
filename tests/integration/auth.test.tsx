import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { AuthContext } from '@/contexts/AuthContext'
import type { AuthContextType } from '@/contexts/AuthContext'
import Login from '@/pages/Login'
import Register from '@/pages/Register'
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'
import type { User, Session } from '@supabase/supabase-js'
import type { ReactNode } from 'react'

const fakeUser = { id: '123', email: 'test@test.com' } as User
const fakeSession = { user: fakeUser } as Session

function renderWithAuth(
  ui: ReactNode,
  overrides: Partial<AuthContextType> = {},
  initialRoute = '/'
) {
  const defaultContext: AuthContextType = {
    user: null,
    session: null,
    loading: false,
    signIn: async () => ({ error: null }),
    signUp: async () => ({ error: null, needsConfirmation: false }),
    signOut: async () => {},
  }

  return render(
    <MemoryRouter initialEntries={[initialRoute]}>
      <AuthContext.Provider value={{ ...defaultContext, ...overrides }}>{ui}</AuthContext.Provider>
    </MemoryRouter>
  )
}

describe('Login', () => {
  it('muestra el formulario de login', () => {
    renderWithAuth(<Login />)
    expect(screen.getByLabelText('Email')).toBeInTheDocument()
    expect(screen.getByLabelText('Contrasena')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Ingresar' })).toBeInTheDocument()
  })

  it('redirige al dashboard si ya hay sesion', () => {
    renderWithAuth(
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/" element={<div>Dashboard</div>} />
      </Routes>,
      { session: fakeSession, user: fakeUser },
      '/login'
    )
    expect(screen.getByText('Dashboard')).toBeInTheDocument()
  })

  it('muestra error cuando signIn falla', async () => {
    const signIn = vi.fn().mockResolvedValue({
      error: new Error('Invalid login credentials'),
    })

    renderWithAuth(<Login />, { signIn })

    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'test@test.com' },
    })
    fireEvent.change(screen.getByLabelText('Contrasena'), {
      target: { value: 'wrongpassword' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Ingresar' }))

    await waitFor(() => {
      expect(screen.getByText('Invalid login credentials')).toBeInTheDocument()
    })
  })

  it('llama a signIn con email y password', async () => {
    const signIn = vi.fn().mockResolvedValue({ error: null })

    renderWithAuth(<Login />, { signIn })

    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'test@test.com' },
    })
    fireEvent.change(screen.getByLabelText('Contrasena'), {
      target: { value: 'password123' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Ingresar' }))

    await waitFor(() => {
      expect(signIn).toHaveBeenCalledWith('test@test.com', 'password123')
    })
  })

  it('tiene link a registro', () => {
    renderWithAuth(<Login />)
    expect(screen.getByText('Registrate')).toBeInTheDocument()
  })
})

describe('Register', () => {
  it('muestra el formulario de registro', () => {
    renderWithAuth(<Register />)
    expect(screen.getByLabelText('Email')).toBeInTheDocument()
    expect(screen.getByLabelText('Contrasena')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Crear cuenta' })).toBeInTheDocument()
  })

  it('muestra mensaje de confirmacion tras registro exitoso', async () => {
    const signUp = vi.fn().mockResolvedValue({ error: null, needsConfirmation: true })

    renderWithAuth(<Register />, { signUp })

    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'new@test.com' },
    })
    fireEvent.change(screen.getByLabelText('Contrasena'), {
      target: { value: 'Password123' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }))

    await waitFor(() => {
      expect(screen.getByText('Registro exitoso')).toBeInTheDocument()
    })
  })

  it('muestra error cuando signUp falla', async () => {
    const signUp = vi.fn().mockResolvedValue({
      error: new Error('User already registered'),
      needsConfirmation: false,
    })

    renderWithAuth(<Register />, { signUp })

    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'existing@test.com' },
    })
    fireEvent.change(screen.getByLabelText('Contrasena'), {
      target: { value: 'Password123' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }))

    await waitFor(() => {
      expect(screen.getByText('User already registered')).toBeInTheDocument()
    })
  })

  it('redirige si ya hay sesion', () => {
    renderWithAuth(
      <Routes>
        <Route path="/register" element={<Register />} />
        <Route path="/" element={<div>Dashboard</div>} />
      </Routes>,
      { session: fakeSession, user: fakeUser },
      '/register'
    )
    expect(screen.getByText('Dashboard')).toBeInTheDocument()
  })

  it('tiene link a login', () => {
    renderWithAuth(<Register />)
    expect(screen.getByText('Inicia sesion')).toBeInTheDocument()
  })
})

describe('ProtectedRoute', () => {
  it('muestra loading mientras verifica sesion', () => {
    renderWithAuth(
      <ProtectedRoute>
        <div>Contenido protegido</div>
      </ProtectedRoute>,
      { loading: true }
    )
    expect(screen.getByText('Cargando...')).toBeInTheDocument()
  })

  it('redirige a login si no hay sesion', () => {
    renderWithAuth(
      <Routes>
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <div>Contenido protegido</div>
            </ProtectedRoute>
          }
        />
        <Route path="/login" element={<div>Login Page</div>} />
      </Routes>,
      { session: null }
    )
    expect(screen.getByText('Login Page')).toBeInTheDocument()
  })

  it('muestra el contenido si hay sesion', () => {
    renderWithAuth(
      <ProtectedRoute>
        <div>Contenido protegido</div>
      </ProtectedRoute>,
      { session: fakeSession, user: fakeUser }
    )
    expect(screen.getByText('Contenido protegido')).toBeInTheDocument()
  })
})
