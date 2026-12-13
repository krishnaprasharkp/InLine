import { useState } from 'react'
import type { FormEvent } from 'react'
import { ArrowUpRight, ArrowRight, Eye, EyeOff } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { api } from '../lib/api'

export default function AuthPage() {
  const [register, setRegister] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const { login } = useAuth()
  const navigate = useNavigate()

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')
    setBusy(true)

    try {
      if (register) {
        await api.register(email, password)
      }

      await login(email, password)
      navigate('/', { replace: true })
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to continue. Please try again.'
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="auth-layout">
      <section className="auth-brand">
        <div className="brand-logo">InLine<span>.</span></div>

        <div className="auth-brand-content">
          <span className="eyebrow">THE EXPERIENCE PLATFORM</span>
          <h1>Life happens<br />outside the<br />ordinary.</h1>
          <p>
            Discover remarkable events.
            Be part of something worth remembering.
          </p>
        </div>

        <div className="auth-brand-footer">
          <span>Made for experiences.</span>
          <ArrowUpRight size={22} />
        </div>
      </section>

      <section className="auth-form-section">
        <div className="auth-form-wrapper">
          <span className="eyebrow">YOUR NEXT EXPERIENCE</span>

          <h2>
            {register ? 'Create an account.' : 'Welcome back.'}
          </h2>

          <p className="muted">
            {register
              ? 'Good experiences start here.'
              : 'Sign in to discover what is happening next.'}
          </p>

          <form onSubmit={handleSubmit}>
            <label htmlFor="email">Email address</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              required
            />

            <label htmlFor="password">Password</label>
            <div className="password-field">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="Enter your password"
                autoComplete={
                  register ? 'new-password' : 'current-password'
                }
                minLength={register ? 8 : 1}
                required
              />

              <button
                type="button"
                className="password-toggle"
                aria-label={
                  showPassword ? 'Hide password' : 'Show password'
                }
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            {error && (
              <div className="error-message" role="alert">
                {error}
              </div>
            )}

            <button
              className="primary-button"
              type="submit"
              disabled={busy}
            >
              {busy
                ? 'Please wait...'
                : register ? 'Create account' : 'Sign in'}
              <ArrowRight size={18} />
            </button>
          </form>

          <div className="auth-switch">
            {register ? 'Already have an account?' : 'New to InLine?'}
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setRegister(!register)
                setError('')
              }}
            >
              {register ? 'Sign in' : 'Create an account'}
            </button>
          </div>
        </div>
      </section>
    </main>
  )
}
