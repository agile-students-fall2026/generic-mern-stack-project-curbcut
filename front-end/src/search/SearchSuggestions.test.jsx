import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { test, expect } from 'vitest'
import '@testing-library/jest-dom/vitest'
import SearchSuggestions from './SearchSuggestions'

// Gillani's tests for the suggestions shown while typing a search (#42).
// render() draws the screen, and screen.getByText() finds words on it.
// MemoryRouter is needed because the suggestions are links.

// One building and one report to show as suggestions
const buildings = [{ id: 'kimmel-center', name: 'Kimmel Center' }]
const reports = [{ id: 'report-1', category: 'Blocked ramp' }]

test('shows a building and a barrier as suggestions', () => {
  render(
    <MemoryRouter>
      <SearchSuggestions buildings={buildings} reports={reports} />
    </MemoryRouter>,
  )

  expect(screen.getByText('Building: Kimmel Center')).toBeInTheDocument()
  expect(screen.getByText('Barrier: Blocked ramp')).toBeInTheDocument()
})

test('each suggestion opens its own page', () => {
  render(
    <MemoryRouter>
      <SearchSuggestions buildings={buildings} reports={reports} />
    </MemoryRouter>,
  )

  const buildingLink = screen.getByText('Building: Kimmel Center')
  const reportLink = screen.getByText('Barrier: Blocked ramp')

  expect(buildingLink).toHaveAttribute('href', '/buildings/kimmel-center')
  expect(reportLink).toHaveAttribute('href', '/reports/report-1')
})

test('says so when nothing matches', () => {
  render(
    <MemoryRouter>
      <SearchSuggestions buildings={[]} reports={[]} />
    </MemoryRouter>,
  )

  expect(screen.getByText('No suggestions found.')).toBeInTheDocument()
})

// The two buttons are tested one at a time, so each test can check that
// only its own button's function ran

test('See all results runs only the See all results function', async () => {
  // These count how many times each function runs
  let seeAllClicks = 0
  let cancelClicks = 0

  function seeAll() {
    seeAllClicks = seeAllClicks + 1
  }

  function cancel() {
    cancelClicks = cancelClicks + 1
  }

  render(
    <MemoryRouter>
      <SearchSuggestions
        buildings={buildings}
        reports={reports}
        onSeeAll={seeAll}
        onCancel={cancel}
      />
    </MemoryRouter>,
  )

  // userEvent clicks the button like a real person would
  const user = userEvent.setup()
  await user.click(screen.getByText('See all results'))

  expect(seeAllClicks).toBe(1)
  expect(cancelClicks).toBe(0)
})

test('Cancel runs only the Cancel function', async () => {
  // These count how many times each function runs
  let seeAllClicks = 0
  let cancelClicks = 0

  function seeAll() {
    seeAllClicks = seeAllClicks + 1
  }

  function cancel() {
    cancelClicks = cancelClicks + 1
  }

  render(
    <MemoryRouter>
      <SearchSuggestions
        buildings={buildings}
        reports={reports}
        onSeeAll={seeAll}
        onCancel={cancel}
      />
    </MemoryRouter>,
  )

  const user = userEvent.setup()
  await user.click(screen.getByText('Cancel'))

  expect(cancelClicks).toBe(1)
  expect(seeAllClicks).toBe(0)
})
