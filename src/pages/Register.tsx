import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import '@/styles/auth.css'

export default function Register() {
  const { signUp, session, loading } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [failedAttempts, setFailedAttempts] = useState(0)
  const [cooldown, setCooldown] = useState(false)

  if (loading) {
    return <div className="auth-loading">Cargando...</div>
  }

  if (session) {
    return <Navigate to="/" replace />
  }

  function validatePassword(pwd: string): string | null {
    if (pwd.length < 8) return 'La contraseña debe tener al menos 8 caracteres'
    if (!/[A-Z]/.test(pwd)) return 'Debe incluir al menos una mayúscula'
    if (!/[0-9]/.test(pwd)) return 'Debe incluir al menos un número'
    return null
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    const passwordError = validatePassword(password)
    if (passwordError) {
      setError(passwordError)
      return
    }
    setSubmitting(true)

    const { error: signUpError, needsConfirmation } = await signUp(email, password)

    if (signUpError) {
      const attempts = failedAttempts + 1
      setFailedAttempts(attempts)
      setError(
        attempts >= 5
          ? 'Demasiados intentos fallidos. Espera un momento antes de reintentar.'
          : signUpError.message
      )
      setSubmitting(false)
      setCooldown(true)
      setTimeout(() => setCooldown(false), 3000)
      return
    }

    if (needsConfirmation) {
      setSuccess(true)
      setSubmitting(false)
    }
  }

  if (success) {
    return (
      <div className="auth-page">
        <div className="auth-card">
          <h1>Registro exitoso</h1>
          <div className="auth-success">
            Te enviamos un email de confirmacion a <strong>{email}</strong>. Revisa tu bandeja de
            entrada para activar tu cuenta.
          </div>
          <div className="auth-footer">
            <Link to="/login">Volver al login</Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1>Crear cuenta</h1>
        <p className="auth-subtitle">Registrate para empezar a usar tus notas</p>

        <form className="auth-form" onSubmit={handleSubmit}>
          {error && <div className="auth-error">{error}</div>}

          <div className="auth-field">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="tu@email.com"
              required
              autoComplete="email"
            />
          </div>

          <div className="auth-field">
            <label htmlFor="password">Contrasena</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mínimo 8 caracteres, una mayúscula y un número"
              required
              autoComplete="new-password"
              minLength={8}
            />
          </div>

          <button type="submit" className="auth-submit" disabled={submitting || cooldown}>
            {submitting ? 'Creando cuenta...' : cooldown ? 'Espera...' : 'Crear cuenta'}
          </button>
        </form>

        <div className="auth-footer">
          Ya tenes cuenta? <Link to="/login">Inicia sesion</Link>
        </div>
      </div>
    </div>
  )
}
