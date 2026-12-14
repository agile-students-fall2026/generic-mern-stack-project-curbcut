import {
  render,
  screen,
  cleanup,
  waitFor,
  fireEvent,
  act,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { test, expect, vi, beforeEach, afterEach } from 'vitest'
import '@testing-library/jest-dom/vitest'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import AuthProvider from '../auth/AuthProvider'
import ReportsProvider from '../reports/ReportsProvider'
import ReportRoute from './ReportRoute'
import LoginPage from '../pages/LoginPage'

const sampleLocation = {
  buildingId: 'kimmel',
  buildingName: 'Kimmel Center',
  locationId: 'kimmel-main',
  locationName: 'Main entrance',
  locationType: 'entrance',
}
const secondLocation = {
  buildingId: 'kimmel',
  buildingName: 'Kimmel Center',
  locationId: 'kimmel-side',
  locationName: 'Side entrance',
  locationType: 'entrance',
}

const reportAddress = '/report?buildingId=kimmel&entranceId=kimmel-main'

beforeEach(() => {
  localStorage.clear()

  vi.stubGlobal(
    'URL',
    class extends URL {
      static createObjectURL = vi.fn((file) => `blob:test-${file.name}`)
      static revokeObjectURL = vi.fn()
    },
  )

  vi.stubGlobal(
    'fetch',
    vi.fn(async (url, options = {}) => {
      if (url === '/api/auth/login') {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            token: 'test-token',
          }),
        }
      }
      if (url === '/api/locations') {
        return {
          ok: true,
          status: 200,
          json: async () => [sampleLocation, secondLocation],
        }
      }

      if (url === '/api/reports' && options.method !== 'POST') {
        return {
          ok: true,
          status: 200,
          json: async () => [],
        }
      }

      if (url === '/api/reports' && options.method === 'POST') {
        const report = JSON.parse(options.body)

        return {
          ok: true,
          status: 201,
          json: async () => ({
            ...report,
            id: 'report-001',
            status: 'Active',
            photo: null,
          }),
        }
      }

      throw new Error(`Unexpected request: ${url}`)
    }),
  )
})

afterEach(() => {
  cleanup()
  localStorage.clear()
  vi.unstubAllGlobals()
})

function renderReport(address = '/report', loggedIn = true) {
  if (loggedIn) {
    localStorage.setItem('token', 'test-token')
  }

  return render(
    <MemoryRouter initialEntries={[address]}>
      <AuthProvider>
        <ReportsProvider>
          <Routes>
            <Route path="/report" element={<ReportRoute />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/" element={<h1>Home</h1>} />
            <Route
              path="/buildings/:buildingId"
              element={<h1>Building details</h1>}
            />
          </Routes>
        </ReportsProvider>
      </AuthProvider>
    </MemoryRouter>,
  )
}

async function waitForReportForm() {
  const button = await screen.findByRole('button', {
    name: 'Submit report',
  })

  await waitFor(() => {
    expect(button).toBeEnabled()
  })

  return button
}

async function fillReportForm(user, description = 'Blocked') {
  await user.click(screen.getByRole('button', { name: 'Blocked ramp' }))

  await user.type(screen.getByLabelText(/Description/i), description)
}

function getReportSubmissions() {
  return fetch.mock.calls.filter(
    ([url, options]) => url === '/api/reports' && options?.method === 'POST',
  )
}

function getValidationSummary() {
  return screen.getByText(/fields? needs? attention/i)
}

function supportDialogs() {
  document.querySelectorAll('dialog').forEach((dialog) => {
    if (typeof dialog.showModal !== 'function') {
      dialog.showModal = function () {
        this.setAttribute('open', '')
      }
    }

    if (typeof dialog.close !== 'function') {
      dialog.close = function () {
        this.removeAttribute('open')
      }
    }
  })
}

async function prepareValidReport(user) {
  renderReport(reportAddress)

  const submitButton = await waitForReportForm()

  await fillReportForm(user, 'The ramp is blocked.')

  return submitButton
}

function mockFailedSubmission() {
  fetch.mockResolvedValueOnce({
    ok: false,
    status: 500,
    json: async () => ({}),
  })
}

function createPhoto(name = 'barrier.jpg', type = 'image/jpeg') {
  return new File(['sample photo'], name, { type })
}

function getPhotoInput() {
  return document.querySelector('input[type="file"]')
}

function expectReportValuesPreserved() {
  expect(screen.getByLabelText(/Description/i)).toHaveValue(
    'The ramp is blocked.',
  )

  expect(screen.getByRole('button', { name: 'Blocked ramp' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )

  expect(
    screen.getByRole('button', {
      name: /Kimmel Center.*Main entrance/i,
    }),
  ).toBeInTheDocument()
}

test('prompts logged-out users to authenticate before reporting', async () => {
  renderReport('/report', false)

  expect(
    await screen.findByRole('heading', {
      name: 'Log in or Sign up to submit a report',
    }),
  ).toBeInTheDocument()

  expect(screen.getByRole('link', { name: 'Log in' })).toHaveAttribute(
    'href',
    '/login',
  )

  expect(screen.getByRole('link', { name: 'Sign up' })).toHaveAttribute(
    'href',
    '/signup',
  )

  expect(
    screen.queryByRole('button', { name: 'Submit report' }),
  ).not.toBeInTheDocument()

  expect(getReportSubmissions()).toHaveLength(0)
})

test('prevents submission when required fields are missing', async () => {
  const user = userEvent.setup()

  renderReport()

  const submitButton = await waitForReportForm()

  await user.click(submitButton)

  const alert = getValidationSummary()

  expect(alert).toHaveTextContent('3 fields need attention.')

  expect(alert).toHaveTextContent('Choose a building and entrance or floor.')

  expect(alert).toHaveTextContent('Choose one barrier category.')

  expect(alert).toHaveTextContent(
    'Enter a proper description to clarify the situation to the users.',
  )

  expect(getReportSubmissions()).toHaveLength(0)
})

test('rejects an empty description', async () => {
  const user = userEvent.setup()

  renderReport(reportAddress)

  const submitButton = await waitForReportForm()

  await user.click(screen.getByRole('button', { name: 'Blocked ramp' }))

  await user.click(submitButton)

  expect(getValidationSummary()).toHaveTextContent('1 field needs attention.')

  expect(getValidationSummary()).toHaveTextContent(
    'Enter a proper description to clarify the situation to the users.',
  )

  expect(getReportSubmissions()).toHaveLength(0)
})

test('rejects a whitespace-only description', async () => {
  const user = userEvent.setup()

  renderReport(reportAddress)

  const submitButton = await waitForReportForm()

  await fillReportForm(user, '     ')

  await user.click(submitButton)

  expect(getValidationSummary()).toHaveTextContent(
    'Enter a proper description to clarify the situation to the users.',
  )

  expect(getReportSubmissions()).toHaveLength(0)
})

test('accepts a one-word description', async () => {
  const user = userEvent.setup()

  renderReport(reportAddress)

  const submitButton = await waitForReportForm()

  await fillReportForm(user, 'Blocked')

  await user.click(submitButton)

  expect(
    await screen.findByRole('heading', { name: 'Report submitted' }),
  ).toBeInTheDocument()

  const submissions = getReportSubmissions()

  expect(submissions).toHaveLength(1)

  const body = JSON.parse(submissions[0][1].body)

  expect(body.description).toBe('Blocked')
})

test('submits a valid report without a photo', async () => {
  const user = userEvent.setup()

  renderReport(reportAddress)

  const submitButton = await waitForReportForm()

  await fillReportForm(user, 'The ramp is blocked.')

  await user.click(submitButton)

  expect(
    await screen.findByRole('heading', { name: 'Report submitted' }),
  ).toBeInTheDocument()

  const submissions = getReportSubmissions()

  expect(submissions).toHaveLength(1)

  const [url, options] = submissions[0]

  expect(url).toBe('/api/reports')

  expect(options.method).toBe('POST')

  expect(options.headers.Authorization).toBe('Bearer test-token')

  expect(options.headers['Content-Type']).toBe('application/json')

  const body = JSON.parse(options.body)

  expect(body).toMatchObject({
    buildingId: 'kimmel',
    entranceId: 'kimmel-main',
    category: 'Blocked ramp',
    description: 'The ramp is blocked.',
    observedAt: expect.any(String),
  })

  expect(body).not.toHaveProperty('photo')
})

test('preserves other form values when changing location', async () => {
  const user = userEvent.setup()

  renderReport(reportAddress)

  await waitForReportForm()

  supportDialogs()

  await fillReportForm(user, 'The ramp is blocked.')

  await user.click(screen.getByRole('button', { name: /Main entrance/i }))

  await user.click(await screen.findByRole('button', { name: 'Side entrance' }))

  expect(
    screen.getByRole('button', { name: /Kimmel Center.*Side entrance/i }),
  ).toBeInTheDocument()

  expect(screen.getByLabelText(/Description/i)).toHaveValue(
    'The ramp is blocked.',
  )

  expect(screen.getByRole('button', { name: 'Blocked ramp' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )

  expect(getReportSubmissions()).toHaveLength(0)
})

test('preserves other form values when changing observation time', async () => {
  const user = userEvent.setup()

  renderReport(reportAddress)

  const submitButton = await waitForReportForm()

  supportDialogs()

  await fillReportForm(user, 'The ramp is blocked.')

  await user.click(screen.getByRole('button', { name: 'Change' }))

  const timeInput = screen.getByLabelText('Observation date and time')

  const selectedTime = '2025-01-15T10:30'

  fireEvent.change(timeInput, {
    target: { value: selectedTime },
  })

  await user.click(screen.getByRole('button', { name: 'Confirm' }))

  expect(screen.getByLabelText(/Description/i)).toHaveValue(
    'The ramp is blocked.',
  )

  expect(screen.getByRole('button', { name: 'Blocked ramp' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )

  expect(
    screen.getByRole('button', { name: /Main entrance/i }),
  ).toBeInTheDocument()

  await user.click(submitButton)

  expect(
    await screen.findByRole('heading', { name: 'Report submitted' }),
  ).toBeInTheDocument()

  const submissions = getReportSubmissions()

  const body = JSON.parse(submissions[0][1].body)

  expect(body.observedAt).toBe(new Date(selectedTime).toISOString())
})

test('preserves the selected building and entrance after login', async () => {
  const user = userEvent.setup()

  renderReport(reportAddress, false)

  await user.click(await screen.findByRole('link', { name: 'Log in' }))

  await user.type(screen.getByLabelText('Email'), 'student@example.com')

  await user.type(screen.getByLabelText('Password'), 'password123')

  await user.click(screen.getByRole('button', { name: 'Log in' }))

  await waitForReportForm()

  expect(
    screen.getByRole('button', {
      name: /Kimmel Center.*Main entrance/i,
    }),
  ).toBeInTheDocument()

  expect(localStorage.getItem('token')).toBe('test-token')

  expect(getReportSubmissions()).toHaveLength(0)
})

test('prompts the user to log in again when the session expires', async () => {
  const user = userEvent.setup()

  renderReport(reportAddress)

  const submitButton = await waitForReportForm()

  await fillReportForm(user, 'The ramp is blocked.')

  fetch.mockResolvedValueOnce({
    ok: false,
    status: 401,
  })

  await user.click(submitButton)

  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Your session has expired. Please log in again.',
  )

  expect(localStorage.getItem('token')).toBeNull()

  expect(screen.getByRole('link', { name: 'Log in' })).toBeInTheDocument()

  expect(screen.getByRole('link', { name: 'Sign up' })).toBeInTheDocument()

  expect(
    screen.queryByRole('button', { name: 'Submit report' }),
  ).not.toBeInTheDocument()

  expect(getReportSubmissions()).toHaveLength(1)
})

test('keeps the user logged in when a network request fails', async () => {
  const user = userEvent.setup()

  renderReport(reportAddress)

  const submitButton = await waitForReportForm()

  await fillReportForm(user, 'The ramp is blocked.')

  fetch.mockRejectedValueOnce(new Error('Network error'))

  await user.click(submitButton)

  expect(await screen.findByText('Network error')).toBeInTheDocument()

  expect(localStorage.getItem('token')).toBe('test-token')

  expect(screen.getByRole('button', { name: 'Submit report' })).toBeEnabled()

  expect(screen.getByLabelText(/Description/i)).toHaveValue(
    'The ramp is blocked.',
  )

  expect(screen.queryByRole('link', { name: 'Log in' })).not.toBeInTheDocument()

  expect(getReportSubmissions()).toHaveLength(1)
})

test('displays the saved report information after submission', async () => {
  const user = userEvent.setup()

  const submitButton = await prepareValidReport(user)

  await user.click(submitButton)

  expect(
    await screen.findByRole('heading', { name: 'Report submitted' }),
  ).toBeInTheDocument()

  expect(
    screen.getByText(
      'Thanks! Your report for Kimmel Center has been submitted.',
    ),
  ).toBeInTheDocument()

  expect(screen.getByText('Blocked ramp')).toBeInTheDocument()

  expect(screen.getByText('Kimmel Center · Main entrance')).toBeInTheDocument()

  expect(screen.getByText('Active')).toBeInTheDocument()

  const submissions = getReportSubmissions()

  expect(submissions).toHaveLength(1)

  const body = JSON.parse(submissions[0][1].body)

  expect(document.querySelector('time')).toHaveAttribute(
    'datetime',
    body.observedAt,
  )
})

test('preserves entered information after unsuccessful submission', async () => {
  const user = userEvent.setup()

  const submitButton = await prepareValidReport(user)

  mockFailedSubmission()

  await user.click(submitButton)

  expect(
    await screen.findByText('Could not submit the report. Please try again.'),
  ).toHaveAttribute('role', 'alert')

  expect(screen.getByLabelText(/Description/i)).toHaveValue(
    'The ramp is blocked.',
  )

  expect(screen.getByRole('button', { name: 'Blocked ramp' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )

  expect(
    screen.getByRole('button', {
      name: /Kimmel Center.*Main entrance/i,
    }),
  ).toBeInTheDocument()

  expect(submitButton).toBeEnabled()

  expect(getReportSubmissions()).toHaveLength(1)
})

test('does not display confirmation after unsuccessful submission', async () => {
  const user = userEvent.setup()

  const submitButton = await prepareValidReport(user)

  mockFailedSubmission()

  await user.click(submitButton)

  expect(
    await screen.findByText('Could not submit the report. Please try again.'),
  ).toHaveAttribute('role', 'alert')

  expect(
    screen.queryByRole('heading', { name: 'Report submitted' }),
  ).not.toBeInTheDocument()

  expect(
    screen.getByRole('heading', { name: 'Report a barrier' }),
  ).toBeInTheDocument()

  expect(screen.getByRole('button', { name: 'Submit report' })).toBeEnabled()

  expect(getReportSubmissions()).toHaveLength(1)
})

test('prevents duplicate requests while submitting a report', async () => {
  const user = userEvent.setup()

  const submitButton = await prepareValidReport(user)

  let resolveRequest

  fetch.mockReturnValueOnce(
    new Promise((resolve) => {
      resolveRequest = resolve
    }),
  )

  await user.click(submitButton)

  expect(submitButton).toBeDisabled()

  expect(screen.getByRole('status')).toHaveTextContent(
    'Submitting your report…',
  )

  await user.click(submitButton)
  await user.click(submitButton)

  expect(getReportSubmissions()).toHaveLength(1)

  const body = JSON.parse(getReportSubmissions()[0][1].body)

  await act(async () => {
    resolveRequest({
      ok: true,
      status: 201,
      json: async () => ({
        ...body,
        id: 'report-001',
        status: 'Active',
        photo: null,
      }),
    })
  })

  expect(
    await screen.findByRole('heading', { name: 'Report submitted' }),
  ).toBeInTheDocument()

  expect(getReportSubmissions()).toHaveLength(1)
})

test('navigates to the building without resubmitting the report', async () => {
  const user = userEvent.setup()

  const submitButton = await prepareValidReport(user)

  await user.click(submitButton)

  const buildingLink = await screen.findByRole('link', {
    name: 'Go to Kimmel Center',
  })

  expect(buildingLink).toHaveAttribute('href', '/buildings/kimmel')

  await user.click(buildingLink)

  expect(
    await screen.findByRole('heading', { name: 'Building details' }),
  ).toBeInTheDocument()

  expect(getReportSubmissions()).toHaveLength(1)
})

test('returns home without resubmitting the report', async () => {
  const user = userEvent.setup()

  const submitButton = await prepareValidReport(user)

  await user.click(submitButton)

  const homeLink = await screen.findByRole('link', {
    name: 'Back to Home',
  })

  expect(homeLink).toHaveAttribute('href', '/')

  await user.click(homeLink)

  expect(
    await screen.findByRole('heading', { name: 'Home' }),
  ).toBeInTheDocument()

  expect(getReportSubmissions()).toHaveLength(1)
})

test('starts another report without resubmitting the previous report', async () => {
  const user = userEvent.setup()

  const submitButton = await prepareValidReport(user)

  await user.click(submitButton)

  await user.click(
    await screen.findByRole('button', {
      name: 'Start another report',
    }),
  )

  expect(
    await screen.findByRole('heading', { name: 'Report a barrier' }),
  ).toBeInTheDocument()

  expect(screen.getByLabelText(/Description/i)).toHaveValue('')

  expect(screen.getByRole('button', { name: 'Blocked ramp' })).toHaveAttribute(
    'aria-pressed',
    'false',
  )

  expect(
    screen.getByRole('button', {
      name: /Choose building and entrance or floor/i,
    }),
  ).toBeInTheDocument()

  expect(
    screen.queryByRole('heading', { name: 'Report submitted' }),
  ).not.toBeInTheDocument()

  expect(getReportSubmissions()).toHaveLength(1)
})

test('displays a preview when a valid photo is selected', async () => {
  const user = userEvent.setup()

  await prepareValidReport(user)

  const photo = createPhoto()

  await user.upload(getPhotoInput(), photo)

  const preview = await screen.findByRole('img', {
    name: 'Selected barrier photo',
  })

  expect(preview).toBeInTheDocument()

  expect(preview).toHaveAttribute('src', 'blob:test-barrier.jpg')

  expect(screen.getByText('barrier.jpg')).toBeInTheDocument()

  expect(
    screen.getByRole('button', { name: /Replace photo/i }),
  ).toBeInTheDocument()

  expect(
    screen.getByRole('button', { name: 'Remove photo' }),
  ).toBeInTheDocument()

  expect(getReportSubmissions()).toHaveLength(0)
})

test('preserves other form values when replacing a photo', async () => {
  const user = userEvent.setup()

  await prepareValidReport(user)

  const firstPhoto = createPhoto('first.jpg')
  const secondPhoto = createPhoto('second.png', 'image/png')

  await user.upload(getPhotoInput(), firstPhoto)

  expect(screen.getByText('first.jpg')).toBeInTheDocument()

  await user.upload(getPhotoInput(), secondPhoto)

  expect(screen.queryByText('first.jpg')).not.toBeInTheDocument()

  expect(screen.getByText('second.png')).toBeInTheDocument()

  expect(
    screen.getByRole('img', { name: 'Selected barrier photo' }),
  ).toHaveAttribute('src', 'blob:test-second.png')

  expectReportValuesPreserved()

  expect(getReportSubmissions()).toHaveLength(0)
})

test('preserves other form values when removing a photo', async () => {
  const user = userEvent.setup()

  await prepareValidReport(user)

  await user.upload(getPhotoInput(), createPhoto())

  await user.click(screen.getByRole('button', { name: 'Remove photo' }))

  expect(
    screen.queryByRole('img', { name: 'Selected barrier photo' }),
  ).not.toBeInTheDocument()

  expect(screen.queryByText('barrier.jpg')).not.toBeInTheDocument()

  expect(
    screen.queryByRole('button', { name: 'Remove photo' }),
  ).not.toBeInTheDocument()

  expect(
    screen.getByRole('button', { name: /Tap to add a photo/i }),
  ).toBeInTheDocument()

  expectReportValuesPreserved()

  expect(getReportSubmissions()).toHaveLength(0)
})

test('rejects unsupported photo types', async () => {
  const user = userEvent.setup({ applyAccept: false })

  await prepareValidReport(user)

  const unsupportedPhoto = createPhoto('barrier.gif', 'image/gif')

  await user.upload(getPhotoInput(), unsupportedPhoto)

  expect(screen.getByText('Choose a JPEG or PNG image.')).toBeInTheDocument()

  expect(
    screen.queryByRole('img', { name: 'Selected barrier photo' }),
  ).not.toBeInTheDocument()

  expectReportValuesPreserved()

  expect(getReportSubmissions()).toHaveLength(0)
})

test('rejects photos larger than 5 MB', async () => {
  const user = userEvent.setup()

  await prepareValidReport(user)

  const oversizedPhoto = new File([new Uint8Array(5_000_001)], 'large.jpg', {
    type: 'image/jpeg',
  })

  await user.upload(getPhotoInput(), oversizedPhoto)

  expect(
    screen.getByText('Choose an image no larger than 5 MB.'),
  ).toBeInTheDocument()

  expect(
    screen.queryByRole('img', { name: 'Selected barrier photo' }),
  ).not.toBeInTheDocument()

  expectReportValuesPreserved()

  expect(getReportSubmissions()).toHaveLength(0)
})

test('rejects an empty photo file', async () => {
  const user = userEvent.setup()

  await prepareValidReport(user)

  const emptyPhoto = new File([], 'empty.jpg', {
    type: 'image/jpeg',
  })

  await user.upload(getPhotoInput(), emptyPhoto)

  expect(
    screen.getByText('This file is empty. Choose another image.'),
  ).toBeInTheDocument()

  expect(
    screen.queryByRole('img', { name: 'Selected barrier photo' }),
  ).not.toBeInTheDocument()

  expectReportValuesPreserved()

  expect(getReportSubmissions()).toHaveLength(0)
})

test('removes corrected validation errors and updates the error count on resubmission', async () => {
  const user = userEvent.setup()

  renderReport()

  const submitButton = await waitForReportForm()

  await user.click(submitButton)

  expect(screen.getByText(/3 fields need attention/i)).toBeInTheDocument()

  await user.click(screen.getByRole('button', { name: 'Blocked ramp' }))

  await user.click(submitButton)

  expect(screen.getByText(/2 fields need attention/i)).toBeInTheDocument()

  expect(
    screen.queryByText('Choose one barrier category.'),
  ).not.toBeInTheDocument()

  await user.type(screen.getByLabelText(/Description/i), 'Blocked')

  await user.click(submitButton)

  expect(screen.getByText(/1 field needs attention/i)).toBeInTheDocument()

  expect(
    screen.queryByText(
      'Enter a proper description to clarify the situation to the users.',
    ),
  ).not.toBeInTheDocument()

  expect(screen.getByText(/1 field needs attention/i)).toHaveTextContent(
    'Choose a building and entrance or floor.',
  )

  expect(getReportSubmissions()).toHaveLength(0)
})
