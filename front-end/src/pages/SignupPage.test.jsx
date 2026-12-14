import { render, screen, cleanup, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { test, expect, vi, beforeEach, afterEach } from 'vitest'
import '@testing-library/jest-dom/vitest'
import { MemoryRouter } from 'react-router-dom'
import AuthProvider from '../auth/AuthProvider'
import SignupPage from './SignupPage'

beforeEach(() => {
  localStorage.clear()
  vi.stubGlobal('fetch', vi.fn())
})

afterEach(() => {
  cleanup()
  localStorage.clear()
  vi.unstubAllGlobals()
})

function renderSignupPage() {
  render(
    <MemoryRouter initialEntries={['/signup']}>
      <AuthProvider>
        <SignupPage />
      </AuthProvider>
    </MemoryRouter>,
  )
}

async function fillSignupForm(user, email, password) {
  await user.type(screen.getByLabelText('Email'), email)
  await user.type(screen.getByLabelText('Password'), password)
}

test('shows a validation error for an invalid email', async () => {
  const user = userEvent.setup()
  renderSignupPage()

  await fillSignupForm(user, 'invalid-email', 'password123')

  await user.click(screen.getByRole('button', { name: 'Sign up' }))

  expect(screen.getByText('Enter a valid email address.')).toBeInTheDocument()

  expect(fetch).not.toHaveBeenCalled()
})

test('rejects a password shorter than eight characters', async () => {
  const user = userEvent.setup()
  renderSignupPage()

  await fillSignupForm(user, 'student@example.com', '1234567')

  await user.click(screen.getByRole('button', { name: 'Sign up' }))

  expect(screen.getByText('Use at least 8 characters.')).toBeInTheDocument()

  expect(fetch).not.toHaveBeenCalled()
})

test('shows an error when the email already exists', async () => {
  const user = userEvent.setup()
  renderSignupPage()

  fetch.mockResolvedValueOnce({
    status: 409,
    json: async () => ({
      errors: {
        email: 'An account with this email already exists.',
      },
    }),
  })

  await fillSignupForm(user, 'student@example.com', 'password123')

  await user.click(screen.getByRole('button', { name: 'Sign up' }))

  expect(
    await screen.findByText('An account with this email already exists.'),
  ).toBeInTheDocument()

  expect(fetch).toHaveBeenCalledTimes(1)
})

test('preserves the entered email after unsuccessful signup', async () => {
  const user = userEvent.setup()
  renderSignupPage()

  fetch.mockResolvedValueOnce({
    status: 500,
    json: async () => ({}),
  })

  await fillSignupForm(user, 'student@example.com', 'password123')

  await user.click(screen.getByRole('button', { name: 'Sign up' }))

  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Could not complete signup. Please try again.',
  )

  expect(screen.getByLabelText('Email')).toHaveValue('student@example.com')

  expect(localStorage.getItem('token')).toBeNull()
})

test('prevents duplicate registration requests', async () => {
  const user = userEvent.setup()
  renderSignupPage()

  let resolveRequest

  fetch.mockReturnValueOnce(
    new Promise((resolve) => {
      resolveRequest = resolve
    }),
  )

  await fillSignupForm(user, 'student@example.com', 'password123')

  const button = screen.getByRole('button', { name: 'Sign up' })

  await user.click(button)

  expect(button).toBeDisabled()

  await user.click(button)
  await user.click(button)

  expect(fetch).toHaveBeenCalledTimes(1)

  await act(async () => {
    resolveRequest({
      status: 500,
      json: async () => ({}),
    })
  })

  expect(button).toBeEnabled()
})

test('logs the user in and displays confirmation after signup', async () => {
  const user = userEvent.setup()
  renderSignupPage()

  fetch.mockResolvedValueOnce({
    status: 201,
    json: async () => ({
      token: 'test-token',
    }),
  })

  await fillSignupForm(user, 'student@example.com', 'password123')

  await user.click(screen.getByRole('button', { name: 'Sign up' }))

  expect(await screen.findByRole('status')).toHaveTextContent(
    'Your account has been created successfully. You are now logged in.',
  )

  expect(localStorage.getItem('token')).toBe('test-token')

  expect(fetch).toHaveBeenCalledTimes(1)

  expect(fetch).toHaveBeenCalledWith('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'student@example.com',
      password: 'password123',
    }),
  })
})
