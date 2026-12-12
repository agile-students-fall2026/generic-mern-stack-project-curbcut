import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { test, expect } from 'vitest'
import '@testing-library/jest-dom/vitest'
import SearchResults from './SearchResults'

// Gillani's tests for the full search results and the no-results messages (#28)

// One building, one report and the building's main entrance
const building = {
  id: 'kimmel-center',
  name: 'Kimmel Center',
  address: '60 Washington Square South',
  activeReportCount: 3,
}

const report = {
  id: 'report-1',
  category: 'Blocked ramp',
  status: 'Active',
  description: 'The ramp is blocked by boxes.',
  entranceId: 'kimmel-main',
  observedAt: '2026-11-01T10:00:00Z',
  updatedAt: '2026-11-01T10:05:00Z',
}

const locations = [
  {
    locationId: 'kimmel-main',
    buildingId: 'kimmel-center',
    buildingName: 'Kimmel Center',
    locationName: 'Main entrance',
    locationType: 'entrance',
  },
]

test('shows how many buildings and barriers matched', () => {
  render(
    <MemoryRouter>
      <SearchResults
        search="Kimmel"
        buildings={[building]}
        reports={[report]}
        locations={locations}
      />
    </MemoryRouter>,
  )

  expect(screen.getByText('Buildings (1)')).toBeInTheDocument()
  expect(screen.getByText('Barriers (1)')).toBeInTheDocument()
  expect(screen.getByText('Kimmel Center')).toBeInTheDocument()
})

test('explains what CurbCut covers when no building matches', () => {
  render(
    <MemoryRouter>
      <SearchResults
        search="xyz"
        buildings={[]}
        reports={[]}
        locations={locations}
      />
    </MemoryRouter>,
  )

  expect(
    screen.getByText(/No supported buildings match "xyz"/),
  ).toBeInTheDocument()
  expect(screen.getByText('See supported buildings')).toHaveAttribute(
    'href',
    '/buildings',
  )
})

test('says no reports does not mean no barriers', async () => {
  render(
    <MemoryRouter>
      <SearchResults
        search="xyz"
        buildings={[]}
        reports={[]}
        locations={locations}
      />
    </MemoryRouter>,
  )

  // Open the Barriers tab
  const user = userEvent.setup()
  await user.click(screen.getByText('Barriers (0)'))

  expect(
    screen.getByText(/This does not mean there are no barriers there/),
  ).toBeInTheDocument()
})

test('opens the Barriers tab first when only barriers match', () => {
  render(
    <MemoryRouter>
      <SearchResults
        search="ramp"
        buildings={[]}
        reports={[report]}
        locations={locations}
      />
    </MemoryRouter>,
  )

  // The report shows right away, without clicking the Barriers tab
  expect(screen.getByText('The ramp is blocked by boxes.')).toBeInTheDocument()
})

test('Try a new search lets the user search again', async () => {
  // This changes to true when the button is clicked
  let searchedAgain = false

  function newSearch() {
    searchedAgain = true
  }

  render(
    <MemoryRouter>
      <SearchResults
        search="xyz"
        buildings={[]}
        reports={[]}
        locations={locations}
        onNewSearch={newSearch}
      />
    </MemoryRouter>,
  )

  const user = userEvent.setup()
  await user.click(screen.getByText('Try a new search'))

  expect(searchedAgain).toBe(true)
})
