import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { ToastProvider } from '../components/Toast'
import { AnnouncerProvider } from '../hooks/useAnnouncer'
import { StoreProvider } from '../state/StoreProvider'
import { axe } from '../test/axe'
import { TapePage } from './TapePage'

const setup = (tape: number) =>
  render(
    <MemoryRouter initialEntries={[`/tape/${tape}`]}>
      <StoreProvider>
        <AnnouncerProvider>
          <ToastProvider>
            <Routes>
              <Route path="tape/:id" element={<TapePage />} />
            </Routes>
          </ToastProvider>
        </AnnouncerProvider>
      </StoreProvider>
    </MemoryRouter>,
  )

describe('tape page', () => {
  it('lists moments with only Hide; hiding removes it and offers "1 hidden · Show", focus moves there', async () => {
    const user = userEvent.setup()
    setup(1)
    expect(screen.getAllByRole('button', { name: /^Hide / })).toHaveLength(3)
    expect(screen.queryByRole('button', { name: /^Keep / })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Hide A dog crosses the room' }))
    const toggle = await screen.findByRole('button', { name: 'Show 1 hidden moment' })
    await waitFor(() => expect(toggle).toHaveFocus())
    expect(screen.queryByText('A dog crosses the room')).not.toBeInTheDocument()
    // Show the hidden ones: the collapsed row with "Show again"
    await user.click(toggle)
    await user.click(screen.getByRole('button', { name: /Show again: A dog/ }))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Hide A dog crosses the room' })).toHaveFocus())
  })

  it('toast Undo brings a removed moment back and focuses its Hide button', async () => {
    const user = userEvent.setup()
    setup(1)
    await user.click(screen.getByRole('button', { name: 'Hide Opening presents' }))
    await user.click(within(await screen.findByRole('group', { name: 'Notification' })).getByRole('button', { name: 'Undo' }))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Hide Opening presents' })).toHaveFocus())
  })

  it('choosing a moment opens it with Keep, Edit, Hide and "Moment 1 of 3"', async () => {
    const user = userEvent.setup()
    setup(1)
    await user.click(screen.getByRole('button', { name: 'Opening presents' }))
    expect(await screen.findByText('Moment 1 of 3')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: /Opening presents/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Keep Opening presents' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Next moment' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Next moment' }))
    expect(await screen.findByText('Moment 2 of 3')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Watch it in the full tape' }))
    expect(await screen.findByRole('button', { name: 'Play highlights' })).toBeInTheDocument()
  })

  it('tape 2: says it was not sure, offers Describe it and Add a moment', () => {
    setup(2)
    expect(screen.getByText(/We weren’t sure what’s on this tape, so we didn’t suggest anything/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Describe it' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add a moment' })).toBeInTheDocument()
  })

  it('tape 2: offers to ask the invited family, and shows the private line in the facts', async () => {
    const user = userEvent.setup()
    setup(2)
    expect(screen.getByText(/You know it better than we do/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Ask Maureen about DAD - MARCH' }))
    expect(screen.getByRole('button', { name: 'Asked Maureen about DAD - MARCH' })).toHaveFocus()
    expect(screen.getByRole('button', { name: 'Ask Liam about DAD - MARCH' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Make private' }))
    expect(screen.getByText(/Around 2003 · 48 min · Only you can see this tape/)).toBeInTheDocument()
  })

  it('has no axe violations on tape 1', async () => {
    const { container } = setup(1)
    expect(await axe(container)).toHaveNoViolations()
  })

  describe('rename', () => {
    it('renames, shows the original label and keeps the year; Undo brings the label back; focus returns to Rename', async () => {
      const user = userEvent.setup()
      setup(1)
      await user.click(screen.getByRole('button', { name: 'Rename XMAS 94' }))
      const field = screen.getByRole('textbox', { name: 'Tape name' })
      await waitFor(() => expect(field).toHaveFocus())
      expect((field as HTMLInputElement).selectionStart).toBe(0)
      expect((field as HTMLInputElement).selectionEnd).toBe('XMAS 94'.length)
      await user.keyboard('Christmas at Grandma’s{Enter}') // typing replaces the selected text

      expect(await screen.findByRole('heading', { level: 1, name: 'Christmas at Grandma’s' })).toBeInTheDocument()
      expect(screen.getByText('Tape label: XMAS 94')).toBeInTheDocument()
      // the year still comes from the ORIGINAL label
      expect(screen.getByText(/1994, from your tape label/)).toBeInTheDocument()
      expect(within(screen.getByRole('group', { name: 'Notification' })).getByText('Tape renamed')).toBeInTheDocument()
      await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Tape renamed to Christmas at Grandma’s. Undo available.'))
      await waitFor(() => expect(screen.getByRole('button', { name: 'Rename Christmas at Grandma’s' })).toHaveFocus())
      expect(JSON.parse(localStorage.getItem('legacybox-moments:v1')!).names).toEqual({ '1': 'Christmas at Grandma’s' })

      await user.click(within(screen.getByRole('group', { name: 'Notification' })).getByRole('button', { name: 'Undo' }))
      expect(await screen.findByRole('heading', { level: 1, name: 'XMAS 94' })).toBeInTheDocument()
      expect(screen.queryByText(/Tape label:/)).not.toBeInTheDocument()
      await waitFor(() => expect(screen.getByRole('button', { name: 'Rename XMAS 94' })).toHaveFocus())
    })

    it('Escape cancels and returns focus to Rename', async () => {
      const user = userEvent.setup()
      setup(1)
      await user.click(screen.getByRole('button', { name: 'Rename XMAS 94' }))
      await user.keyboard('Something else{Escape}')
      expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
      expect(screen.getByRole('heading', { level: 1, name: 'XMAS 94' })).toBeInTheDocument()
      await waitFor(() => expect(screen.getByRole('button', { name: 'Rename XMAS 94' })).toHaveFocus())
      expect(screen.queryByRole('group', { name: 'Notification' })).not.toBeInTheDocument()
    })

    it('an empty name shows a written error linked with aria-describedby and keeps the form open', async () => {
      const user = userEvent.setup()
      setup(1)
      await user.click(screen.getByRole('button', { name: 'Rename XMAS 94' }))
      const field = screen.getByRole('textbox', { name: 'Tape name' })
      await user.clear(field)
      await user.type(field, '   {Enter}')
      expect(field).toHaveAttribute('aria-invalid', 'true')
      const error = document.getElementById(field.getAttribute('aria-describedby')!)!
      expect(error).toHaveTextContent('Give the tape a name, or press Cancel.')
      expect(field).toHaveFocus()
      await user.click(screen.getByRole('button', { name: 'Cancel' }))
      expect(screen.getByRole('heading', { level: 1, name: 'XMAS 94' })).toBeInTheDocument()
    })

    it('tape 4 has no label: it is called "Tape 4" and never shows a label line, even after a rename', async () => {
      const user = userEvent.setup()
      setup(4)
      expect(screen.getByRole('heading', { level: 1, name: 'Tape 4' })).toBeInTheDocument()
      expect(screen.queryByText(/Tape label:/)).not.toBeInTheDocument()
      await user.click(screen.getByRole('button', { name: 'Rename Tape 4' }))
      await user.keyboard('Lake house{Enter}')
      expect(await screen.findByRole('heading', { level: 1, name: 'Lake house' })).toBeInTheDocument()
      expect(screen.queryByText(/Tape label:/)).not.toBeInTheDocument()
    })

    it('has no axe violations while renaming', async () => {
      const user = userEvent.setup()
      const { container } = setup(1)
      await user.click(screen.getByRole('button', { name: 'Rename XMAS 94' }))
      expect(await axe(container)).toHaveNoViolations()
    })
  })
})
