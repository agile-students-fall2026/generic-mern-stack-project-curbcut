import './AccountPage.css'
import { useContext, useState } from 'react'
import { AuthContext } from '../auth/AuthContext'

function SignupPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState({})
  const { login } = useContext(AuthContext)

  async function handleSubmit(event) {
    event.preventDefault()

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

    // The signup API call goes here once both fields pass.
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
    } catch {
      setErrors({ form: 'Could not complete signup. Please try again.' })
    }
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
        <button type="submit" className="account__button">
          Sign up
        </button>
      </form>
    </main>
  )
}

export default SignupPage
