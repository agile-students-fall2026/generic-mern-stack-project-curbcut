import './AccountPage.css'
import { useContext, useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { AuthContext } from '../auth/AuthContext'
import getDestination from '../auth/getDestination'

function LoginPage() {
  const location = useLocation()
  const destination = getDestination(location.state?.from)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const { token, login } = useContext(AuthContext)
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    if (isSubmitting) return

    setError('')
    setIsSubmitting(true)

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      })

      if (response.status === 401) {
        setError('Email or password is incorrect')
        return
      }

      if (!response.ok) {
        throw new Error('Login request failed')
      }

      const data = await response.json()
      if (typeof data.token !== 'string' || !data.token) {
        throw new Error('Login response is missing a token')
      }

      login(data.token, data.user?.id)
      setPassword('')
    } catch {
      setError('Could not log in. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  if (token) {
    return (
      <Navigate
        to={destination}
        replace
        state={{ updateChoice: location.state?.updateChoice }}
      />
    )
  }

  return (
    <main className="account">
      <h1 className="account__title">Log in</h1>

      <form onSubmit={handleSubmit}>
        <div>
          <label htmlFor="email">Email</label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="username"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </div>

        <div>
          <label htmlFor="password">Password</label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
        </div>

        {error && <p role="alert">{error}</p>}
        <button
          type="submit"
          className="account__button"
          disabled={isSubmitting}
        >
          {isSubmitting ? 'Logging in…' : 'Log in'}
        </button>
      </form>
      <p>
        Need an account?{' '}
        <Link to="/signup" state={location.state} replace>
          Sign up
        </Link>
      </p>
    </main>
  )
}

export default LoginPage
