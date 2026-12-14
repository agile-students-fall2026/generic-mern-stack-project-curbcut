import { render, screen, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { test, expect, vi, beforeEach, afterEach } from 'vitest'
import '@testing-library/jest-dom/vitest'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import AuthProvider from '../auth/AuthProvider'
import LoginPage from './LoginPage'
import AccountPage from './AccountPage'

beforeEach(() => {
  localStorage.clear()
  vi.stubGlobal('fetch', vi.fn())
})

afterEach(() => {
  cleanup()
  localStorage.clear()
  vi.unstubAllGlobals()
})

function renderLoginPage(from) {
  return render(
    <MemoryRouter
      initialEntries={[
        {
          pathname: '/login',
          state: { from },
        },
      ]}
    >
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/account" element={<AccountPage />} />
          <Route path="/report" element={<h1>Report a barrier</h1>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  )
}

function renderAccountPage() {
  return render(
    <MemoryRouter initialEntries={['/account']}>
      <AuthProvider>
        <AccountPage />
      </AuthProvider>
    </MemoryRouter>,
  )
}

async function submitLogin(user) {
  await user.type(screen.getByLabelText('Email'), 'student@example.com')
  await user.type(screen.getByLabelText('Password'), 'password123')
  await user.click(screen.getByRole('button', { name: 'Log in' }))
}

function mockSuccessfulLogin() {
  fetch.mockResolvedValueOnce({
    ok: true,
    status: 200,
    json: async () => ({
      token: 'test-token',
    }),
  })
}

test('shows an error for incorrect credentials', async () => {
  const user = userEvent.setup()
  renderLoginPage()

  fetch.mockResolvedValueOnce({
    ok: false,
    status: 401,
  })

  await submitLogin(user)

  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Email or password is incorrect',
  )

  expect(localStorage.getItem('token')).toBeNull()
  expect(fetch).toHaveBeenCalledTimes(1)
})

test('preserves the entered email after unsuccessful login', async () => {
  const user = userEvent.setup()
  renderLoginPage()

  fetch.mockResolvedValueOnce({
    ok: false,
    status: 401,
  })

  await submitLogin(user)

  expect(await screen.findByRole('alert')).toBeInTheDocument()

  expect(screen.getByLabelText('Email')).toHaveValue('student@example.com')
})

test('stores the authentication token after successful login', async () => {
  const user = userEvent.setup()
  renderLoginPage()

  mockSuccessfulLogin()

  await submitLogin(user)

  expect(await screen.findByText('You are logged in.')).toBeInTheDocument()

  expect(localStorage.getItem('token')).toBe('test-token')

  expect(fetch).toHaveBeenCalledTimes(1)

  expect(fetch).toHaveBeenCalledWith('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'student@example.com',
      password: 'password123',
    }),
  })
})

test('restores authentication when the application reloads', async () => {
  const user = userEvent.setup()
  const { unmount } = renderLoginPage()

  mockSuccessfulLogin()

  await submitLogin(user)

  expect(await screen.findByText('You are logged in.')).toBeInTheDocument()

  unmount()

  renderAccountPage()

  expect(screen.getByText('You are logged in.')).toBeInTheDocument()

  expect(screen.getByRole('button', { name: 'Log out' })).toBeInTheDocument()

  expect(localStorage.getItem('token')).toBe('test-token')

  expect(fetch).toHaveBeenCalledTimes(1)
})

test('returns the user to the intended destination after login', async () => {
  const user = userEvent.setup()
  renderLoginPage('/report')

  mockSuccessfulLogin()

  await submitLogin(user)

  expect(
    await screen.findByRole('heading', { name: 'Report a barrier' }),
  ).toBeInTheDocument()

  expect(localStorage.getItem('token')).toBe('test-token')

  expect(
    screen.queryByRole('heading', { name: 'Account' }),
  ).not.toBeInTheDocument()
})

test('removes the saved authentication token after logout', async () => {
  const user = userEvent.setup()

  localStorage.setItem('token', 'test-token')

  renderAccountPage()

  expect(screen.getByText('You are logged in.')).toBeInTheDocument()

  await user.click(screen.getByRole('button', { name: 'Log out' }))

  expect(localStorage.getItem('token')).toBeNull()

  expect(screen.getByRole('link', { name: 'Log in' })).toBeInTheDocument()

  expect(screen.getByRole('link', { name: 'Sign up' })).toBeInTheDocument()

  expect(
    screen.queryByRole('button', { name: 'Log out' }),
  ).not.toBeInTheDocument()
})
