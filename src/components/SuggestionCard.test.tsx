import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useReducer } from 'react'
import { axe } from '../test/axe'
import { describe, expect, it } from 'vitest'
import { getTape } from '../data/library'
import { AnnouncerProvider } from '../hooks/useAnnouncer'
import { initialState, reducer, type StoreState } from '../state/store'
import { resolveMoments } from '../state/useMoments'
import { SuggestionCard, type CardState } from './SuggestionCard'
import { ToastProvider } from './Toast'

const tape = getTape(1)!

/** The card with a real little store behind it, like a page would do. */
function Harness({ seed = initialState, index = 0 }: { seed?: StoreState; index?: number }) {
  const [store, dispatch] = useReducer(reducer, seed)
  const m = resolveMoments(tape, store)[index]
  return (
    <SuggestionCard
      state={m.state}
      title={m.title}
      startS={m.startS}
      lengthS={m.lengthS}
      tapeLengthS={tape.lengthS}
      person="Kate"
      onKeep={() => dispatch({ type: 'keep', id: m.id })}
      onHide={() => dispatch({ type: 'hide', id: m.id })}
      onShow={() => dispatch({ type: 'show', id: m.id })}
      onEdit={(edit) => dispatch({ type: 'edit', id: m.id, edit })}
      onUndoEdit={() => dispatch({ type: 'undoEdit', id: m.id })}
    />
  )
}

const setup = (props?: Parameters<typeof Harness>[0]) =>
  render(
    <AnnouncerProvider>
      <ToastProvider>
        <Harness {...props} />
      </ToastProvider>
    </AnnouncerProvider>,
  )

const SEEDS: Record<CardState, { seed: StoreState; index: number }> = {
  suggested: { seed: initialState, index: 0 },
  lowConfidence: { seed: initialState, index: 1 },
  confirmed: { seed: { ...initialState, moments: { '1:0': { kept: true } } }, index: 0 },
  changed: {
    seed: { ...initialState, moments: { '1:0': { edit: { title: 'Presents at dawn', startS: 252, lengthS: 38 } } } },
    index: 0,
  },
  hidden: { seed: { ...initialState, moments: { '1:0': { hidden: true } } }, index: 0 },
}

describe('each state shows a word, an icon and the right actions', () => {
  it('suggested', () => {
    setup(SEEDS.suggested)
    expect(screen.getByText('Suggested')).toBeInTheDocument()
    expect(screen.getByRole('article', { name: 'Suggested: Opening presents' })).toBeInTheDocument()
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual(['Keep', 'Edit', 'Hide'])
  })
  it('lowConfidence', () => {
    setup(SEEDS.lowConfidence)
    expect(screen.getByText('Maybe')).toBeInTheDocument()
    expect(screen.getByRole('article', { name: 'Possibly: A dog crosses the room' })).toBeInTheDocument()
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual(['Keep', 'Edit', 'Hide'])
  })
  it('confirmed: person wording, no sparkle word, no Keep', () => {
    setup(SEEDS.confirmed)
    expect(screen.getByText('Kept by Kate')).toBeInTheDocument()
    expect(screen.queryByText('Suggested')).not.toBeInTheDocument()
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual(['Edit', 'Hide'])
  })
  it('changed: new title, edited-by wording, Undo edit', () => {
    setup(SEEDS.changed)
    expect(screen.getByRole('heading', { name: 'Presents at dawn' })).toBeInTheDocument()
    expect(screen.getByText('Edited by Kate')).toBeInTheDocument()
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual(['Edit', 'Hide', 'Undo edit'])
  })
  it('hidden: a collapsed row with Show again', () => {
    setup(SEEDS.hidden)
    expect(screen.getByText(/Hidden:/)).toBeInTheDocument()
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual(['Show again'])
  })
  it('buttons name the moment while the visible text stays short', () => {
    setup()
    expect(screen.getByRole('button', { name: 'Hide Opening presents' })).toHaveTextContent(/^Hide$/)
    expect(screen.getByRole('button', { name: 'Keep Opening presents' })).toBeInTheDocument()
  })
  it.each(Object.keys(SEEDS) as CardState[])('has no axe violations: %s', async (state) => {
    const { container } = setup(SEEDS[state])
    expect(await axe(container)).toHaveNoViolations()
  })
})

describe('focus never falls to the page', () => {
  it('Hide → focus on Show again → Show again → focus back on Hide', async () => {
    const user = userEvent.setup()
    setup()
    await user.click(screen.getByRole('button', { name: 'Hide Opening presents' }))
    await waitFor(() => expect(screen.getByRole('button', { name: /Show again/ })).toHaveFocus())
    await user.keyboard('{Enter}')
    await waitFor(() => expect(screen.getByRole('button', { name: 'Hide Opening presents' })).toHaveFocus())
  })
  it('works from the keyboard alone (Tab to Hide, Space)', async () => {
    const user = userEvent.setup()
    setup()
    await user.tab() // Keep
    await user.tab() // Edit
    await user.tab() // Hide
    expect(screen.getByRole('button', { name: 'Hide Opening presents' })).toHaveFocus()
    await user.keyboard(' ')
    await waitFor(() => expect(screen.getByRole('button', { name: /Show again/ })).toHaveFocus())
  })
  it('Keep → focus moves to Edit (Keep is gone)', async () => {
    const user = userEvent.setup()
    setup()
    await user.click(screen.getByRole('button', { name: 'Keep Opening presents' }))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Edit Opening presents' })).toHaveFocus())
    expect(screen.getByText('Kept by Kate')).toBeInTheDocument()
  })
  it('toast Undo after Hide puts focus back on Hide, without the toast having stolen it', async () => {
    const user = userEvent.setup()
    setup()
    await user.click(screen.getByRole('button', { name: 'Hide Opening presents' }))
    const toast = await screen.findByRole('group', { name: 'Notification' })
    expect(toast).toHaveTextContent('Moment hidden')
    expect(toast).not.toContainElement(document.activeElement as HTMLElement)
    await user.click(within(toast).getByRole('button', { name: 'Undo' }))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Hide Opening presents' })).toHaveFocus())
  })
})

describe('announcements', () => {
  it('says what happened, and that Undo is there', async () => {
    const user = userEvent.setup()
    setup()
    await user.click(screen.getByRole('button', { name: 'Hide Opening presents' }))
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Opening presents hidden. Undo available.'))
  })
})

describe('inline edit', () => {
  it('opens a form (not a dialog) with focus on Name, saves, and focus returns to Edit', async () => {
    const user = userEvent.setup()
    setup()
    await user.click(screen.getByRole('button', { name: 'Edit Opening presents' }))
    const name = screen.getByLabelText('Name')
    await waitFor(() => expect(name).toHaveFocus())
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    await user.clear(name)
    await user.type(name, 'Presents at dawn')
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(await screen.findByText('Edited by Kate')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Presents at dawn' })).toBeInTheDocument()
    await waitFor(() => expect(screen.getByRole('button', { name: 'Edit Presents at dawn' })).toHaveFocus())
    expect(screen.getByRole('group', { name: 'Notification' })).toHaveTextContent('Moment edited')
  })
  it('explains problems in words, linked with aria-describedby, and focuses the first one', async () => {
    const user = userEvent.setup()
    setup()
    await user.click(screen.getByRole('button', { name: 'Edit Opening presents' }))
    const end = screen.getByLabelText('Ends at')
    await user.clear(end)
    await user.type(end, '0:01:00') // before the 0:04:12 start
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(end).toHaveFocus()
    expect(end).toHaveAttribute('aria-invalid', 'true')
    const described = end.getAttribute('aria-describedby')!.split(' ').map((id) => document.getElementById(id)?.textContent)
    expect(described.join(' ')).toMatch(/end needs to come after the start/)
    expect(screen.queryByText('Edited by Kate')).not.toBeInTheDocument()
  })
  it('Cancel leaves everything as it was, and focus returns to Edit', async () => {
    const user = userEvent.setup()
    setup()
    await user.click(screen.getByRole('button', { name: 'Edit Opening presents' }))
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Edit Opening presents' })).toHaveFocus())
    expect(screen.getByText('Suggested')).toBeInTheDocument()
  })
  it('Undo edit goes back to the AI’s version', async () => {
    const user = userEvent.setup()
    setup(SEEDS.changed)
    await user.click(screen.getByRole('button', { name: /Undo edit/ }))
    expect(await screen.findByRole('heading', { name: /Opening presents/ })).toBeInTheDocument()
    await waitFor(() => expect(screen.getByRole('button', { name: 'Edit Opening presents' })).toHaveFocus())
  })
})

describe('toast', () => {
  it('goes away by itself after about six seconds', async () => {
    const { vi } = await import('vitest')
    vi.useFakeTimers({ shouldAdvanceTime: true })
    try {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
      setup()
      await user.click(screen.getByRole('button', { name: 'Hide Opening presents' }))
      expect(await screen.findByRole('group', { name: 'Notification' })).toBeInTheDocument()
      act(() => {
        vi.advanceTimersByTime(6100)
      })
      expect(screen.queryByRole('group', { name: 'Notification' })).not.toBeInTheDocument()
    } finally {
      vi.useRealTimers()
    }
  })
})
