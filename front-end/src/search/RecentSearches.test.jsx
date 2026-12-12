import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { test, expect } from 'vitest'
import '@testing-library/jest-dom/vitest'
import RecentSearches from './RecentSearches'

// Gillani's tests for repeating a recent search (#48)

test('shows nothing when there are no earlier searches', () => {
  render(<RecentSearches searches={[]} />)

  expect(screen.queryByText('Recent searches')).toBeNull()
})

test('lists the earlier searches', () => {
  render(<RecentSearches searches={['ramp', 'Kimmel']} />)

  expect(screen.getByText('Recent searches')).toBeInTheDocument()
  expect(screen.getByText('ramp')).toBeInTheDocument()
  expect(screen.getByText('Kimmel')).toBeInTheDocument()
})

test('clicking a recent search searches for it again', async () => {
  // This remembers which search was clicked
  let chosenSearch = ''

  function selectSearch(search) {
    chosenSearch = search
  }

  render(
    <RecentSearches searches={['ramp', 'Kimmel']} onSelect={selectSearch} />,
  )

  const user = userEvent.setup()
  await user.click(screen.getByText('Kimmel'))

  expect(chosenSearch).toBe('Kimmel')
})
