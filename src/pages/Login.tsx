import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import '@/styles/auth.css'

export default function Login() {
  const { signIn, session, loading } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [failedAttempts, setFailedAttempts] = useState(0)
  const [cooldown, setCooldown] = useState(false)

  if (loading) {
    return <div className="auth-loading">Cargando...</div>
  }

  if (session) {
    return <Navigate to="/" replace />
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setSubmitting(true)

    const { error: signInError } = await signIn(email, password)

    if (signInError) {
      const attempts = failedAttempts + 1
      setFailedAttempts(attempts)
      setError(
        attempts >= 5
          ? 'Demasiados intentos fallidos. Espera un momento antes de reintentar.'
          : signInError.message
      )
      setSubmitting(false)
      setCooldown(true)
      setTimeout(() => setCooldown(false), 3000)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1>Iniciar sesion</h1>
        <p className="auth-subtitle">Ingresa a tu cuenta para continuar</p>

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
              placeholder="Tu contrasena"
              required
              autoComplete="current-password"
              minLength={6}
            />
          </div>

          <button type="submit" className="auth-submit" disabled={submitting || cooldown}>
            {submitting ? 'Ingresando...' : cooldown ? 'Espera...' : 'Ingresar'}
          </button>
        </form>

        <div className="auth-footer">
          No tenes cuenta? <Link to="/register">Registrate</Link>
        </div>
      </div>
    </div>
  )
}
