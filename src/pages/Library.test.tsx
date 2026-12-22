import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { AnnouncerProvider } from '../hooks/useAnnouncer'
import { StoreProvider } from '../state/StoreProvider'
import { axe } from '../test/axe'
import { Library } from './Library'

const setup = () =>
  render(
    <MemoryRouter>
      <StoreProvider>
        <AnnouncerProvider>
          <Library />
        </AnnouncerProvider>
      </StoreProvider>
    </MemoryRouter>,
  )

describe('library', () => {
  it('shows one status line per tape', () => {
    setup()
    expect(screen.getAllByText('3 moments found')).toHaveLength(2) // tapes 1, 8
    expect(screen.getByText('Ready to watch. Still looking for moments.')).toBeInTheDocument() // tape 4
    expect(screen.getByText('No family moments found')).toBeInTheDocument() // tape 5
    expect(screen.getAllByText('We weren’t sure enough to suggest anything')).toHaveLength(2) // tapes 2, 11
  })

  it('a tape the family opted out of offers a Search button, and searching brings its moments back', async () => {
    const user = userEvent.setup()
    localStorage.setItem('legacybox-moments:v1', JSON.stringify({ muted: { '1': true } }))
    setup()
    const tile = screen.getByRole('link', { name: /XMAS 94/ })
    expect(within(tile).getByText('You’ll pick the highlights')).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: /^Search / })).toHaveLength(1) // only this tape has the button
    await user.click(screen.getByRole('button', { name: 'Search XMAS 94 for moments' }))
    expect(within(screen.getByRole('link', { name: /XMAS 94/ })).getByText('3 moments found')).toBeInTheDocument()
    await waitFor(() => expect(screen.getByRole('link', { name: /XMAS 94/ })).toHaveFocus())
    expect(screen.queryByRole('button', { name: /^Search / })).not.toBeInTheDocument()
  })

  it('shows a renamed tape by its new name, with the original label underneath', () => {
    localStorage.setItem('legacybox-moments:v1', JSON.stringify({ names: { '1': 'Christmas at Grandma’s', '4': 'Lake house' } }))
    setup()
    const tile = screen.getByRole('link', { name: /Christmas at Grandma’s/ })
    expect(within(tile).getByRole('heading', { name: 'Christmas at Grandma’s' })).toBeInTheDocument()
    expect(within(tile).getByText('Tape label: XMAS 94')).toBeInTheDocument()
    // tape 4 has no label to show underneath
    expect(within(screen.getByRole('link', { name: /Lake house/ })).queryByText(/Tape label/)).not.toBeInTheDocument()
    // and an unnamed, unlabeled tape is "Tape N", not "Untitled"
    expect(screen.queryByText('Untitled tape')).not.toBeInTheDocument()
  })

  it('filter chips narrow the tapes by what we found', async () => {
    const user = userEvent.setup()
    setup()
    expect(screen.getAllByRole('link')).toHaveLength(12)
    await user.click(screen.getByRole('button', { name: 'Still looking' }))
    expect(screen.getByRole('button', { name: 'Still looking' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getAllByRole('link')).toHaveLength(1)
    expect(screen.getByText('Ready to watch. Still looking for moments.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Nothing suggested' }))
    expect(screen.getAllByRole('link')).toHaveLength(3) // tapes 2, 5, 11
    await user.click(screen.getByRole('button', { name: 'All' }))
    expect(screen.getAllByRole('link')).toHaveLength(12)
  })

  it('has no axe violations', async () => {
    localStorage.setItem('legacybox-moments:v1', JSON.stringify({ muted: { '1': true } }))
    const { container } = setup()
    expect(await axe(container)).toHaveNoViolations()
  })
})
