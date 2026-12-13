import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import EventRow from '../components/EventRow'
import type { Event } from '../types'

const event: Event = {
  id: 1,
  event_code: 'TEST-001',
  name: 'After Hours',
  category: 'concert',
  venue: 'Bengaluru',
  event_datetime: '2099-06-20T18:00:00Z',
  ticket_price: '1499.00',
  seats_available: 50,
}

describe('EventRow', () => {
  it('renders event name, venue and availability', () => {
    render(
      <EventRow
        title="Music"
        events={[event]}
        onSelect={vi.fn()}
      />
    )

    expect(screen.getByText('After Hours')).toBeInTheDocument()
    expect(screen.getByText('Bengaluru')).toBeInTheDocument()
    expect(screen.getByText('50 seats available')).toBeInTheDocument()
  })

  it('opens the selected event for booking', async () => {
    const onSelect = vi.fn()
    const user = userEvent.setup()

    render(
      <EventRow
        title="Music"
        events={[event]}
        onSelect={onSelect}
      />
    )

    await user.click(
      screen.getByRole('button', { name: /After Hours/i })
    )

    expect(onSelect).toHaveBeenCalledExactlyOnceWith(event)
  })

  it('prevents selecting a sold-out event', async () => {
    const onSelect = vi.fn()
    const user = userEvent.setup()

    render(
      <EventRow
        title="Music"
        events={[{ ...event, seats_available: 0 }]}
        onSelect={onSelect}
      />
    )

    const button = screen.getByRole('button', {
      name: /After Hours/i,
    })

    expect(button).toBeDisabled()
    await user.click(button)
    expect(onSelect).not.toHaveBeenCalled()
  })

  it('prevents booking an event that has already started', () => {
    render(
      <EventRow
        title="Music"
        events={[{
          ...event,
          event_datetime: '2020-01-01T10:00:00Z',
        }]}
        onSelect={vi.fn()}
      />
    )

    expect(
      screen.getByRole('button', { name: /After Hours/i })
    ).toBeDisabled()
  })

  it('does not display an empty event section', () => {
    const { container } = render(
      <EventRow
        title="Music"
        events={[]}
        onSelect={vi.fn()}
      />
    )

    expect(container).toBeEmptyDOMElement()
  })
})
