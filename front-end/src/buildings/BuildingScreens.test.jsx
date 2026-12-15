import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import '@testing-library/jest-dom/vitest'
import SupportedBuildings from './SupportedBuildings'
import BuildingDetails from './BuildingDetails'
import EntranceDetails from './EntranceDetails'
import FloorsAndElevators from './FloorsAndElevators'

const building = {
  id: 'kimmel',
  name: 'Kimmel Center',
  availability: 'available',
  elevators: [
    { id: 'east', name: 'East elevator' },
    { id: 'west', name: 'West elevator' },
  ],
}

const planned = {
  id: 'library',
  name: 'Library',
  availability: 'coming-soon',
}

const entrance = {
  buildingId: 'kimmel',
  locationId: 'main',
  locationName: 'Main entrance',
  locationType: 'entrance',
  stepFree: true,
  stepFreeDetails: 'Level entry',
  doorType: 'Automatic',
  doorWidthInches: 36,
  rampDetails: 'No ramp needed',
  nearestElevatorId: 'west',
  elevatorDirections: 'Turn left',
}

beforeEach(() => {
  vi.stubGlobal('fetch', async (url) => {
    if (url === '/api/buildings') {
      return Response.json({ buildings: [building, planned] })
    }
    if (url === '/api/buildings/kimmel') {
      return Response.json(building)
    }
    if (url === '/api/locations') {
      return Response.json([entrance])
    }
    throw new Error('Unexpected request: ' + url)
  })
})

afterEach(() => {
  vi.unstubAllGlobals()
})

test('only available buildings link to building details', async () => {
  render(
    <MemoryRouter>
      <SupportedBuildings getBuildingHref={(id) => '/buildings/' + id} />
    </MemoryRouter>,
  )

  const available = await screen.findByRole('region', { name: 'Available now' })
  const comingSoon = screen.getByRole('region', { name: 'Coming soon' })
  expect(
    within(available).getByRole('link', { name: /Kimmel Center/ }),
  ).toHaveAttribute('href', '/buildings/kimmel')
  expect(within(comingSoon).getByText('Library')).toBeInTheDocument()
  expect(within(comingSoon).queryByRole('link')).toBeNull()
})

test('counts active reports for the building and each entrance', async () => {
  const reports = [
    { id: '1', buildingId: 'kimmel', entranceId: 'main', status: 'Active' },
    { id: '2', buildingId: 'kimmel', floorId: 'lobby', status: 'Active' },
    { id: '3', buildingId: 'kimmel', entranceId: 'main', status: 'Resolved' },
    { id: '4', buildingId: 'library', status: 'Active' },
  ]

  render(
    <MemoryRouter>
      <BuildingDetails
        buildingId="kimmel"
        reports={reports}
        getEntranceHref={(id, entranceId) =>
          '/buildings/' + id + '/' + entranceId
        }
        getReportHref={(id) => '/reports/' + id}
        browseReportsHref="/reports"
        reportBarrierHref="/report"
      />
    </MemoryRouter>,
  )

  const label = await screen.findByText('Active reports')
  expect(label.nextElementSibling).toHaveTextContent(/^2$/)
  const entrances = screen.getByRole('region', { name: 'Entrances' })
  expect(within(entrances).getByText('1 active report')).toBeInTheDocument()
})

test('shows step-free access, door width, ramp and nearest elevator', async () => {
  render(
    <MemoryRouter>
      <EntranceDetails
        buildingId="kimmel"
        entranceId="main"
        buildingHref="/buildings/kimmel"
        reportBarrierHref="/report"
      />
    </MemoryRouter>,
  )

  expect(await screen.findByText('Yes · Level entry')).toBeInTheDocument()
  expect(screen.getByText('Automatic · 36 in wide')).toBeInTheDocument()
  expect(screen.getByText('No ramp needed')).toBeInTheDocument()
  expect(screen.getByText('West elevator · Turn left')).toBeInTheDocument()
})

test('distinguishes limited, absent and unknown elevator service by floor', () => {
  const floors = [
    {
      locationId: '1',
      locationName: 'Lobby',
      number: 1,
      elevatorIds: ['east'],
    },
    { locationId: '2', locationName: 'Gallery', number: 2, elevatorIds: [] },
    { locationId: '3', locationName: 'Offices', number: 3 },
    {
      locationId: '4',
      locationName: 'Reading room',
      number: 4,
      elevatorService: 'Two east-side elevators',
    },
  ]

  render(<FloorsAndElevators floors={floors} elevators={building.elevators} />)

  expect(screen.getByRole('row', { name: /Reading room/ })).toHaveTextContent(
    'Two east-side elevators',
  )
  expect(screen.getByRole('row', { name: /Lobby/ })).toHaveTextContent(
    'East elevator only',
  )
  expect(screen.getByRole('row', { name: /Gallery/ })).toHaveTextContent(
    'No serving elevators listed',
  )
  expect(screen.getByRole('row', { name: /Offices/ })).toHaveTextContent(
    'Elevator coverage unknown',
  )
})
