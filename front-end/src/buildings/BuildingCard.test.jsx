import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { test, expect } from 'vitest'
import '@testing-library/jest-dom/vitest'
import BuildingCard from './BuildingCard'

// Gillani's tests for the active-report line on building cards (#11)

const building = { id: 'kimmel-center', name: 'Kimmel Center' }

test('shows "1 active report" for one report', () => {
  render(
    <MemoryRouter>
      <BuildingCard
        building={building}
        locations={[]}
        href="/buildings/kimmel-center"
        activeReportCount={1}
      />
    </MemoryRouter>,
  )

  expect(screen.getByText('1 active report')).toBeInTheDocument()
})

test('shows "3 active reports" for three reports', () => {
  render(
    <MemoryRouter>
      <BuildingCard
        building={building}
        locations={[]}
        href="/buildings/kimmel-center"
        activeReportCount={3}
      />
    </MemoryRouter>,
  )

  expect(screen.getByText('3 active reports')).toBeInTheDocument()
})

test('shows no report line on pages that do not send a count', () => {
  render(
    <MemoryRouter>
      <BuildingCard
        building={building}
        locations={[]}
        href="/buildings/kimmel-center"
      />
    </MemoryRouter>,
  )

  // queryByText gives null instead of an error when the words are missing
  expect(screen.queryByText(/active report/)).toBeNull()
})
