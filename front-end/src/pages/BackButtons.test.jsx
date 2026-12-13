import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { test, expect, beforeEach, afterEach } from 'vitest'
import '@testing-library/jest-dom/vitest'
import ReportsContext from '../reports/ReportsContext'
import SupportedBuildingsPage from './SupportedBuildingsPage'
import BuildingDetailsPage from './BuildingDetailsPage'

// Gillani's tests for the Back buttons on the building pages

// The real fetch, so we can put it back after each test
const realFetch = globalThis.fetch

// A pretend back end: no buildings and no locations
async function fakeFetch(address) {
  if (address === '/api/buildings') {
    return { ok: true, status: 200, json: async () => ({ buildings: [] }) }
  }
  if (address === '/api/locations') {
    return { ok: true, status: 200, json: async () => [] }
  }
  // Any one building is not found
  return { ok: false, status: 404, json: async () => ({}) }
}

beforeEach(function () {
  globalThis.fetch = fakeFetch
})

afterEach(function () {
  globalThis.fetch = realFetch
})

// Draws the app's pages, starting at the given addresses.
// The last address is the page the visitor is on now.
function showPages(addresses) {
  render(
    <ReportsContext.Provider value={{ reports: [] }}>
      <MemoryRouter
        initialEntries={addresses}
        initialIndex={addresses.length - 1}
      >
        <Routes>
          <Route path="/" element={<p>Home page</p>} />
          <Route path="/search" element={<p>Search page</p>} />
          <Route path="/buildings" element={<SupportedBuildingsPage />} />
          <Route
            path="/buildings/:buildingId"
            element={<BuildingDetailsPage />}
          />
        </Routes>
      </MemoryRouter>
    </ReportsContext.Provider>,
  )
}

test('Back on the building list goes to Home when it was opened from a link', async () => {
  const user = userEvent.setup()
  showPages(['/buildings'])

  await user.click(screen.getByRole('button', { name: /back/i }))

  expect(screen.getByText('Home page')).toBeInTheDocument()
})

test('Back on the building list goes to the page before it', async () => {
  const user = userEvent.setup()
  showPages(['/search', '/buildings'])

  await user.click(screen.getByRole('button', { name: /back/i }))

  expect(screen.getByText('Search page')).toBeInTheDocument()
})

test('Back on a building goes to the building list when it was opened from a link', async () => {
  const user = userEvent.setup()
  showPages(['/buildings/kimmel-center'])

  await user.click(await screen.findByRole('button', { name: /back/i }))

  expect(
    await screen.findByRole('heading', { name: 'Supported buildings' }),
  ).toBeInTheDocument()
})

test('Back twice from a building opened from a link goes to Home', async () => {
  const user = userEvent.setup()
  showPages(['/buildings/kimmel-center'])

  // First Back: the building list
  await user.click(await screen.findByRole('button', { name: /back/i }))
  expect(
    await screen.findByRole('heading', { name: 'Supported buildings' }),
  ).toBeInTheDocument()

  // Second Back: Home, not the same building again
  await user.click(screen.getByRole('button', { name: /back/i }))
  expect(screen.getByText('Home page')).toBeInTheDocument()
})

test('Back on a building goes to the page before it', async () => {
  const user = userEvent.setup()
  showPages(['/search', '/buildings/kimmel-center'])

  await user.click(await screen.findByRole('button', { name: /back/i }))

  expect(screen.getByText('Search page')).toBeInTheDocument()
})
