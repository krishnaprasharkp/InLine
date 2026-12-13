import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import EventsPage from '../pages/EventsPage'
import { api } from '../lib/api'
import type { Event, Booking } from '../types'

vi.mock('../lib/api', () => ({
  api: {
    events: vi.fn(),
    searchEvents: vi.fn(),
    book: vi.fn(),
  },
}))

const event: Event = {
  id: 1,
  event_code: 'TEST-001',
  name: 'After Hours',
  category: 'concert',
  venue: 'Bengaluru',
  event_datetime: '2099-06-20T18:00:00Z',
  ticket_price: '1500.00',
  seats_available: 3,
}

const booking: Booking = {
  id: 42,
  user_id: 1,
  event_id: 1,
  tickets: 2,
  total_price: '3000.00',
  status: 'confirmed',
  booked_at: '2026-12-13T10:00:00Z',
  cancelled_at: null,
}

async function openBooking() {
  const user = userEvent.setup()

  render(<EventsPage />)

  await user.click(
    await screen.findByRole('button', {
      name: 'Book tickets',
    })
  )

  const dialog = screen.getByRole('dialog')

  return { user, dialog }
}

describe('Customer booking workflow', () => {
  beforeEach(() => {
    vi.resetAllMocks()

    vi.mocked(api.events).mockResolvedValue([event])
    vi.mocked(api.searchEvents).mockResolvedValue([event])

    vi.stubGlobal('matchMedia', vi.fn(() => ({
      matches: true,
    })))
  })

  it('opens the booking dialog with event details', async () => {
    const { dialog } = await openBooking()

    expect(
      within(dialog).getByText('After Hours')
    ).toBeInTheDocument()

    expect(
      within(dialog).getByText('Bengaluru')
    ).toBeInTheDocument()
  })

  it('calculates total price from selected quantity', async () => {
    const { user, dialog } = await openBooking()

    await user.click(
      within(dialog).getByRole('button', {
        name: 'Add ticket',
      })
    )

    expect(dialog.textContent).toMatch(/3,000/)
  })

  it('prevents selecting more tickets than available', async () => {
    const { user, dialog } = await openBooking()

    const add = within(dialog).getByRole('button', {
      name: 'Add ticket',
    })

    await user.click(add)
    await user.click(add)

    expect(add).toBeDisabled()
  })

  it('prevents reducing ticket quantity below one', async () => {
    const { dialog } = await openBooking()

    expect(
      within(dialog).getByRole('button', {
        name: 'Remove ticket',
      })
    ).toBeDisabled()
  })

  it('submits the booking and displays confirmation', async () => {
    vi.mocked(api.book).mockResolvedValue(booking)

    const { user, dialog } = await openBooking()

    await user.click(
      within(dialog).getByRole('button', {
        name: 'Add ticket',
      })
    )

    await user.click(
      within(dialog).getByRole('button', {
        name: 'Confirm booking',
      })
    )

    expect(api.book).toHaveBeenCalledWith(1, 2)

    expect(
      await screen.findByText(/Booking #42 confirmed/)
    ).toBeInTheDocument()

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('displays backend errors without losing the booking dialog', async () => {
    vi.mocked(api.book).mockRejectedValue(
      new Error('Insufficient available seats')
    )

    const { user, dialog } = await openBooking()

    await user.click(
      within(dialog).getByRole('button', {
        name: 'Confirm booking',
      })
    )

    expect(
      await screen.findByText('Insufficient available seats')
    ).toBeInTheDocument()

    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('closes the dialog without creating a booking', async () => {
    const { user, dialog } = await openBooking()

    await user.click(
      within(dialog).getByRole('button', {
        name: 'Close booking',
      })
    )

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(api.book).not.toHaveBeenCalled()
  })
})
