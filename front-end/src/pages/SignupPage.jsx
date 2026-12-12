import './AccountPage.css'
import { useContext, useEffect, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { AuthContext } from '../auth/AuthContext'
import getDestination from '../auth/getDestination'

function SignupPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState({})
  const [signupSuccess, setSignupSuccess] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const { token, login } = useContext(AuthContext)

  const location = useLocation()
  const navigate = useNavigate()
  const destination = getDestination(location.state?.from)
  const updateChoice = location.state?.updateChoice

  useEffect(() => {
    if (!signupSuccess || !token) return

    const timer = setTimeout(() => {
      navigate(destination, {
        replace: true,
        state: { updateChoice },
      })
    }, 2000)

    return () => clearTimeout(timer)
  }, [signupSuccess, token, navigate, destination, updateChoice])

  async function handleSubmit(event) {
    event.preventDefault()
    if (isSubmitting || token || signupSuccess) return
    const nextErrors = {}

    if (!event.currentTarget.elements.email.validity.valid) {
      nextErrors.email = 'Enter a valid email address.'
    }

    if (password.length < 8) {
      nextErrors.password = 'Use at least 8 characters.'
    }

    setErrors(nextErrors)

    if (nextErrors.email || nextErrors.password) {
      return
    }

    setIsSubmitting(true)

    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })

      const data = await response.json()

      if (response.status === 400 || response.status === 409) {
        setErrors(data.errors)
        return
      }

      if (response.status !== 201 || !data.token) {
        setErrors({ form: 'Could not complete signup. Please try again.' })
        return
      }

      login(data.token)
      setPassword('')
      setSignupSuccess(true)
    } catch {
      setErrors({ form: 'Could not complete signup. Please try again.' })
    } finally {
      setIsSubmitting(false)
    }
  }

  if (signupSuccess && token) {
    return (
      <main className="account">
        <h1 className="account__title">Account created</h1>
        <p role="status">
          Your account has been created successfully. You are now logged in.
        </p>
      </main>
    )
  }

  if (token) {
    return <Navigate to={destination} replace state={{ updateChoice }} />
  }
  return (
    <main className="account">
      <h1 className="account__title">Sign up</h1>

      <form noValidate onSubmit={handleSubmit}>
        <div>
          <label htmlFor="email">Email</label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            disabled={isSubmitting}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? 'email-error' : undefined}
          />
          {errors.email && <p id="email-error">{errors.email}</p>}
        </div>

        <div>
          <label htmlFor="password">Password</label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            aria-invalid={Boolean(errors.password)}
            aria-describedby={errors.password ? 'password-error' : undefined}
          />
          {errors.password && <p id="password-error">{errors.password}</p>}
        </div>
        {errors.form && <p role="alert">{errors.form}</p>}
        <button
          type="submit"
          className="account__button"
          disabled={isSubmitting}
        >
          {isSubmitting ? 'Signing up…' : 'Sign up'}
        </button>
      </form>
      <p>
        Already have an account?{' '}
        <Link to="/login" state={location.state} replace>
          Log in
        </Link>
      </p>
    </main>
  )
}

export default SignupPage
