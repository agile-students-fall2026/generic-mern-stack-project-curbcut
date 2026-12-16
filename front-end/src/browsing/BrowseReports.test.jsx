import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import '@testing-library/jest-dom/vitest'
import BrowseReports from './BrowseReports'

const kimmelLocation = {
  locationId: 'kimmel-main',
  buildingId: 'kimmel-center',
  buildingName: 'Kimmel Center',
  locationName: 'Main entrance',
  locationType: 'entrance',
}

const bobstLocation = {
  locationId: 'bobst-main',
  buildingId: 'bobst-library',
  buildingName: 'Bobst Library',
  locationName: 'Main entrance',
  locationType: 'entrance',
}

const report = {
  id: 'report-1',
  buildingId: 'kimmel-center',
  entranceId: 'kimmel-main',
  category: 'Blocked ramp',
  status: 'Active',
  title: 'Ramp blocked by boxes',
  description: 'Boxes cover the full ramp.',
  observedAt: '2026-12-10T09:00:00Z',
  updatedAt: '2026-12-10T10:00:00Z',
}

function renderBrowse(initialEntry = '/browse') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <BrowseReports />
    </MemoryRouter>,
  )
}

function browseRequestCalls(request) {
  return request.mock.calls
    .map(([url]) => String(url))
    .filter((url) => url.startsWith('/api/browse'))
}

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = vi.fn(function showModal() {
    this.open = true
  })
  HTMLDialogElement.prototype.close = vi.fn(function close() {
    this.open = false
  })
})

afterEach(() => {
  vi.unstubAllGlobals()
  delete HTMLDialogElement.prototype.showModal
  delete HTMLDialogElement.prototype.close
})

test('loads reports and shows the result count and location', async () => {
  const request = vi.fn(async (url) => {
    if (String(url) === '/api/locations') {
      return Response.json([kimmelLocation, bobstLocation])
    }
    if (String(url).startsWith('/api/browse')) {
      return Response.json({
        reports: [report],
        categories: ['Blocked ramp', 'Missing curb cut'],
        pagination: { total: 1, totalPages: 1 },
      })
    }
    throw new Error(`Unexpected request: ${url}`)
  })
  vi.stubGlobal('fetch', request)

  renderBrowse()

  const count = await screen.findByText(
    (_, element) =>
      element?.classList.contains('browse-reports__count') &&
      element.textContent.includes('1 matching report'),
  )
  expect(count).toBeInTheDocument()
  expect(screen.getByText('Ramp blocked by boxes')).toBeInTheDocument()
  expect(screen.getByText('Kimmel Center — Main entrance')).toBeInTheDocument()
  expect(
    screen.getByText(
      (_, element) =>
        element?.classList.contains('report-card__category') &&
        element.textContent === 'Blocked ramp',
    ),
  ).toBeInTheDocument()
  expect(
    screen.getByText(
      (_, element) =>
        element?.classList.contains('report-card__status') &&
        element.textContent === 'Active',
    ),
  ).toBeInTheDocument()
  expect(
    screen.getByText(
      (_, element) =>
        element?.classList.contains('browse-reports__count') &&
        element.textContent.includes('Sorted by last updated'),
    ),
  ).toBeInTheDocument()
})

test('searches and changes the status filter', async () => {
  const request = vi.fn(async (url) => {
    if (String(url) === '/api/locations') {
      return Response.json([kimmelLocation, bobstLocation])
    }
    if (String(url).startsWith('/api/browse')) {
      return Response.json({
        reports: [],
        categories: ['Blocked ramp'],
        pagination: { total: 0, totalPages: 0 },
      })
    }
    throw new Error(`Unexpected request: ${url}`)
  })
  vi.stubGlobal('fetch', request)

  renderBrowse()
  await waitFor(() =>
    expect(browseRequestCalls(request).length).toBeGreaterThan(0),
  )

  const user = userEvent.setup()
  await user.type(
    screen.getByRole('searchbox', { name: 'Search reports' }),
    'ramp',
  )
  await user.click(screen.getByRole('button', { name: 'Resolved' }))

  await waitFor(() => {
    const latestUrl = browseRequestCalls(request).at(-1)
    const query = new URL(latestUrl, 'http://localhost').searchParams
    expect(query.get('search')).toBe('ramp')
    expect(query.get('status')).toBe('Resolved')
  })
})

test('applies category, observation period and sort choices', async () => {
  const request = vi.fn(async (url) => {
    if (String(url) === '/api/locations') {
      return Response.json([kimmelLocation, bobstLocation])
    }
    if (String(url).startsWith('/api/browse')) {
      return Response.json({
        reports: [],
        categories: ['Blocked ramp', 'Missing curb cut'],
        pagination: { total: 0, totalPages: 0 },
      })
    }
    throw new Error(`Unexpected request: ${url}`)
  })
  vi.stubGlobal('fetch', request)

  renderBrowse()
  await waitFor(() =>
    expect(browseRequestCalls(request).length).toBeGreaterThan(0),
  )

  const user = userEvent.setup()
  await user.click(screen.getByRole('button', { name: 'Filters' }))
  await user.selectOptions(
    screen.getByRole('combobox', { name: 'Category' }),
    'Blocked ramp',
  )
  await user.selectOptions(
    screen.getByRole('combobox', { name: 'Observation date' }),
    'past-week',
  )
  await user.selectOptions(
    screen.getByRole('combobox', { name: 'Sort by' }),
    'observed-oldest',
  )
  await user.click(screen.getByRole('button', { name: 'Apply filters' }))

  await waitFor(() => {
    const latestUrl = browseRequestCalls(request).at(-1)
    const query = new URL(latestUrl, 'http://localhost').searchParams
    expect(query.get('category')).toBe('Blocked ramp')
    expect(query.get('observationPeriod')).toBe('past-week')
    expect(query.get('sort')).toBe('observed-oldest')
  })

  expect(
    await screen.findByText(
      (_, element) =>
        element?.classList.contains('browse-reports__count') &&
        element.textContent.includes('Sorted by first observed'),
    ),
  ).toBeInTheDocument()
})

test('loads another page and appends reports', async () => {
  const secondReport = {
    ...report,
    id: 'report-2',
    category: 'Missing curb cut',
    title: 'No curb cut at entrance',
  }
  const request = vi.fn(async (url) => {
    if (String(url) === '/api/locations') {
      return Response.json([kimmelLocation, bobstLocation])
    }
    if (String(url).startsWith('/api/browse')) {
      const query = new URL(String(url), 'http://localhost').searchParams
      const reports = query.get('page') === '2' ? [secondReport] : [report]
      return Response.json({
        reports,
        categories: ['Blocked ramp', 'Missing curb cut'],
        pagination: { total: 2, totalPages: 2 },
      })
    }
    throw new Error(`Unexpected request: ${url}`)
  })
  vi.stubGlobal('fetch', request)

  renderBrowse()
  expect(await screen.findByText('Ramp blocked by boxes')).toBeInTheDocument()

  await userEvent.click(
    screen.getByRole('button', { name: 'Load more reports' }),
  )

  expect(await screen.findByText('No curb cut at entrance')).toBeInTheDocument()
  const calls = browseRequestCalls(request)
  expect(
    calls.some(
      (url) =>
        new URL(url, 'http://localhost').searchParams.get('page') === '2',
    ),
  ).toBe(true)
})

test('shows a clearable no-results state', async () => {
  const request = vi.fn(async (url) => {
    if (String(url) === '/api/locations') {
      return Response.json([kimmelLocation, bobstLocation])
    }
    if (String(url).startsWith('/api/browse')) {
      return Response.json({
        reports: [],
        categories: [],
        pagination: { total: 0, totalPages: 0 },
      })
    }
    throw new Error(`Unexpected request: ${url}`)
  })
  vi.stubGlobal('fetch', request)

  renderBrowse()
  await waitFor(() =>
    expect(browseRequestCalls(request).length).toBeGreaterThan(0),
  )

  const user = userEvent.setup()
  await user.type(
    screen.getByRole('searchbox', { name: 'Search reports' }),
    'missing',
  )

  expect(
    await screen.findByText(/No reports match these search and filter choices/),
  ).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Clear filters' }))

  await waitFor(() => {
    expect(
      screen.getByRole('searchbox', { name: 'Search reports' }),
    ).toHaveValue('')
  })
})

test('shows a building name and removes the building filter when cleared', async () => {
  const request = vi.fn(async (url) => {
    if (String(url) === '/api/locations') {
      return Response.json([kimmelLocation, bobstLocation])
    }
    if (String(url).startsWith('/api/browse')) {
      return Response.json({
        reports: [],
        categories: [],
        pagination: { total: 0, totalPages: 0 },
      })
    }
    throw new Error(`Unexpected request: ${url}`)
  })
  vi.stubGlobal('fetch', request)

  renderBrowse('/browse?buildingId=kimmel-center')

  expect(await screen.findByText('Kimmel Center')).toBeInTheDocument()
  const user = userEvent.setup()
  await user.click(screen.getByRole('button', { name: 'Clear filters' }))

  await waitFor(() => {
    const latestUrl = browseRequestCalls(request).at(-1)
    expect(
      new URL(latestUrl, 'http://localhost').searchParams.get('buildingId'),
    ).toBe('')
  })
})

test('retries a failed report request', async () => {
  let reportRequestCount = 0
  const request = vi.fn(async (url) => {
    if (String(url) === '/api/locations') {
      return Response.json([kimmelLocation, bobstLocation])
    }
    if (String(url).startsWith('/api/browse')) {
      reportRequestCount += 1
      if (reportRequestCount === 1) {
        return Response.json({ error: 'Try again' }, { status: 500 })
      }
      return Response.json({
        reports: [report],
        categories: ['Blocked ramp'],
        pagination: { total: 1, totalPages: 1 },
      })
    }
    throw new Error(`Unexpected request: ${url}`)
  })
  vi.stubGlobal('fetch', request)

  renderBrowse()

  expect(
    await screen.findByText('Reports could not be loaded.'),
  ).toBeInTheDocument()
  await userEvent.click(
    screen.getByRole('button', { name: 'Retry loading reports' }),
  )

  expect(await screen.findByText('Ramp blocked by boxes')).toBeInTheDocument()
})

test('shows a location warning without hiding reports', async () => {
  const request = vi.fn(async (url) => {
    if (String(url) === '/api/locations') {
      return Response.json({ error: 'Bad locations' }, { status: 500 })
    }
    if (String(url).startsWith('/api/browse')) {
      return Response.json({
        reports: [report],
        categories: ['Blocked ramp'],
        pagination: { total: 1, totalPages: 1 },
      })
    }
    throw new Error(`Unexpected request: ${url}`)
  })
  vi.stubGlobal('fetch', request)

  renderBrowse()

  expect(
    await screen.findByText(/Location details could not be loaded/),
  ).toBeInTheDocument()
  expect(screen.getByText('Ramp blocked by boxes')).toBeInTheDocument()
})

test('shows Bobst Library for a Bobst building id', async () => {
  const request = vi.fn(async (url) => {
    if (String(url) === '/api/locations') {
      return Response.json([kimmelLocation, bobstLocation])
    }
    if (String(url).startsWith('/api/browse')) {
      return Response.json({
        reports: [],
        categories: [],
        pagination: { total: 0, totalPages: 0 },
      })
    }
    throw new Error(`Unexpected request: ${url}`)
  })
  vi.stubGlobal('fetch', request)

  renderBrowse('/browse?buildingId=bobst-library')

  expect(await screen.findByText('Bobst Library')).toBeInTheDocument()
  expect(screen.getByText(/^Reports for/)).toBeInTheDocument()
})

test('shows a short unknown building id message', async () => {
  const request = vi.fn(async (url) => {
    if (String(url) === '/api/locations') {
      return Response.json([kimmelLocation, bobstLocation])
    }
    if (String(url).startsWith('/api/browse')) {
      return Response.json({
        reports: [],
        categories: [],
        pagination: { total: 0, totalPages: 0 },
      })
    }
    throw new Error(`Unexpected request: ${url}`)
  })
  vi.stubGlobal('fetch', request)

  renderBrowse('/browse?buildingId=does-not-exist')

  expect(await screen.findByText(/Unknown building id:/)).toHaveTextContent(
    'Unknown building id: does-not-exist',
  )
  expect(screen.queryByText(/^Reports for/)).not.toBeInTheDocument()
})
