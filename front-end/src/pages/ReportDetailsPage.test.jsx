import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, expect, test, vi } from 'vitest'
import '@testing-library/jest-dom/vitest'
import { AuthContext } from '../auth/AuthContext'
import ReportsContext from '../reports/ReportsContext'
import ReportDetailsPage from './ReportDetailsPage'

const report = {
  id: '1',
  buildingId: 'kimmel',
  entranceId: 'main',
  category: 'Blocked ramp',
  status: 'Active',
  observedAt: '2026-12-10T09:00:00Z',
  createdAt: '2026-12-10T09:00:00Z',
  updatedAt: '2026-12-10T09:00:00Z',
  updates: [],
}

const clearance = {
  id: '2',
  choice: "It's cleared",
  note: 'Ramp is clear',
  createdAt: '2026-12-10T10:00:00Z',
  photo: { url: '/clear.png', alt: 'Clear ramp' },
}

const clearedReport = {
  ...report,
  status: 'Resolved',
  updatedAt: clearance.createdAt,
  updates: [clearance],
}

async function openReport() {
  const user = userEvent.setup()
  const request = vi.fn()
  request.mockResolvedValueOnce(Response.json(report))
  request.mockResolvedValueOnce(Response.json([]))
  vi.stubGlobal('fetch', request)
  URL.createObjectURL = (file) => 'blob:' + file.name
  URL.revokeObjectURL = vi.fn()
  HTMLElement.prototype.scrollIntoView = vi.fn()

  render(
    <AuthContext.Provider value={{ token: 'test' }}>
      <ReportsContext.Provider value={{ refreshReports: vi.fn() }}>
        <MemoryRouter initialEntries={['/reports/1']}>
          <Routes>
            <Route path="/reports/:reportId" element={<ReportDetailsPage />} />
          </Routes>
        </MemoryRouter>
      </ReportsContext.Provider>
    </AuthContext.Provider>,
  )

  await screen.findByText('Active')
  return { user, request }
}

afterEach(() => {
  vi.unstubAllGlobals()
  delete URL.createObjectURL
  delete URL.revokeObjectURL
  delete HTMLElement.prototype.scrollIntoView
})

function selectPhoto(name) {
  const file = new File(['photo'], name, { type: 'image/png' })
  const input = document.querySelector('input[type="file"]')
  fireEvent.change(input, { target: { files: [file] } })
}

test('preselects the chosen action and cancels without posting', async () => {
  const { user, request } = await openReport()

  for (const name of ['Still there', "It's cleared"]) {
    await user.click(screen.getByRole('button', { name }))
    expect(screen.getByRole('radio', { name })).toBeChecked()
    await user.click(screen.getByText('Cancel'))
    expect(screen.queryByRole('textbox')).toBeNull()
  }

  expect(request).toHaveBeenCalledTimes(2)
})

test('rejects a blank note and requires a photo for clearance', async () => {
  const { user, request } = await openReport()
  await user.click(screen.getByText("It's cleared"))
  await user.type(screen.getByRole('textbox'), '   ')
  await user.click(screen.getByText('Post update'))
  expect(screen.getByText('Describe what you observed.')).toBeInTheDocument()

  await user.type(screen.getByRole('textbox'), clearance.note)
  await user.click(screen.getByText('Post update'))
  expect(
    screen.getByText('Add a photo showing the cleared location.'),
  ).toBeInTheDocument()
  expect(request).toHaveBeenCalledTimes(2)
})

test('previews, replaces and removes the selected photo', async () => {
  const { user } = await openReport()
  await user.click(screen.getByText("It's cleared"))
  selectPhoto('first.png')
  expect(screen.getByRole('img')).toHaveAttribute('src', 'blob:first.png')
  selectPhoto('second.png')
  expect(screen.getByRole('img')).toHaveAttribute('src', 'blob:second.png')
  await user.click(screen.getByText('Remove photo'))
  expect(screen.queryByRole('img')).toBeNull()
})

test('retries a failed clearance once and shows the reopened report history', async () => {
  const { user, request } = await openReport()
  request.mockResolvedValueOnce(
    Response.json({ error: 'Try again' }, { status: 500 }),
  )
  request.mockResolvedValueOnce(Response.json(clearedReport))

  await user.click(screen.getByText("It's cleared"))
  await user.type(screen.getByRole('textbox'), clearance.note)
  selectPhoto('clear.png')
  const post = screen.getByText('Post update')
  await user.click(post)
  expect(await screen.findByText('Try again')).toBeInTheDocument()
  expect(screen.getByRole('textbox')).toHaveValue(clearance.note)

  fireEvent.click(post)
  expect(post).toBeDisabled()
  fireEvent.click(post)
  expect(await screen.findByText('Update posted.')).toBeInTheDocument()
  expect(request).toHaveBeenCalledTimes(4)
  const [url, options] = request.mock.calls[3]
  expect(url).toBe('/api/reports/1/updates')
  expect(options.method).toBe('POST')
  expect(options.body.get('photo').name).toBe('clear.png')
  expect(options.body.get('choice')).toBe(clearance.choice)
  expect(options.body.get('note')).toBe(clearance.note)
  expect(screen.getByText('Resolved')).toBeInTheDocument()
  expect(
    screen.getByText('Follow-up updates').nextElementSibling,
  ).toHaveTextContent('1')
  expect(screen.getByText('Last updated').nextElementSibling).toHaveTextContent(
    new Date(clearance.createdAt).toLocaleString(),
  )
  expect(screen.getByAltText('Clear ramp')).toHaveAttribute('src', '/clear.png')

  const reopening = {
    id: '3',
    choice: 'Still there',
    note: 'Ramp blocked again',
    createdAt: '2026-12-10T11:00:00Z',
  }
  request.mockResolvedValueOnce(
    Response.json({
      ...report,
      updatedAt: reopening.createdAt,
      updates: [clearance, reopening],
    }),
  )
  await user.click(screen.getByRole('button', { name: 'Still there' }))
  await user.type(screen.getByRole('textbox'), reopening.note)
  await user.click(screen.getByText('Post update'))
  expect(await screen.findByText('Update posted.')).toBeInTheDocument()
  expect(screen.getByText('Active')).toBeInTheDocument()
  expect(
    screen.getByText('Follow-up updates').nextElementSibling,
  ).toHaveTextContent('2')
  expect(screen.getByText('Last updated').nextElementSibling).toHaveTextContent(
    new Date(reopening.createdAt).toLocaleString(),
  )
  const history = screen.getAllByRole('listitem')
  expect(history[0]).toHaveTextContent(reopening.note)
  expect(history[1]).toHaveTextContent(clearance.note)
  expect(screen.getByAltText('Clear ramp')).toHaveAttribute('src', '/clear.png')
})
