import { describe, expect, it, vi } from 'vitest'
import { act, render, screen } from '@testing-library/react'
import FeaturedCarousel from '../components/FeaturedCarousel'
import type { Event } from '../types'

const first: Event = {
  id: 1,
  event_code: 'TEST-001',
  name: 'After Hours',
  category: 'concert',
  venue: 'Bengaluru',
  event_datetime: '2099-06-20T18:00:00Z',
  ticket_price: '1499.00',
  seats_available: 50,
}

const second: Event = {
  ...first,
  id: 2,
  event_code: 'TEST-002',
  name: 'Future of Intelligence',
  category: 'conference',
}

function mockMotionPreference(reduced = false) {
  vi.stubGlobal('matchMedia', vi.fn(() => ({
    matches: reduced,
  })))
}

describe('FeaturedCarousel', () => {
  it('automatically advances to the next event', () => {
    vi.useFakeTimers()
    mockMotionPreference()

    try {
      const { container, unmount } = render(
        <FeaturedCarousel
          events={[first, second]}
          onSelect={vi.fn()}
        />
      )

      const track = container.querySelector('.featured-track')

      expect(track).toHaveStyle('transform: translateX(-0%)')

      act(() => {
        vi.advanceTimersByTime(5500)
      })

      expect(track).toHaveStyle('transform: translateX(-100%)')

      unmount()
    } finally {
      vi.useRealTimers()
      vi.unstubAllGlobals()
    }
  })

  it('excludes sold-out events from featured listings', () => {
    mockMotionPreference()

    try {
      render(
        <FeaturedCarousel
          events={[
            first,
            { ...second, seats_available: 0 },
          ]}
          onSelect={vi.fn()}
        />
      )

      expect(screen.getByText(first.name)).toBeInTheDocument()
      expect(screen.queryByText(second.name)).not.toBeInTheDocument()
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('does not render when no event is bookable', () => {
    const { container } = render(
      <FeaturedCarousel
        events={[{ ...first, seats_available: 0 }]}
        onSelect={vi.fn()}
      />
    )

    expect(container).toBeEmptyDOMElement()
  })

  it('respects reduced-motion preferences', () => {
    vi.useFakeTimers()
    mockMotionPreference(true)

    try {
      const { container, unmount } = render(
        <FeaturedCarousel
          events={[first, second]}
          onSelect={vi.fn()}
        />
      )

      act(() => {
        vi.advanceTimersByTime(11000)
      })

      expect(
        container.querySelector('.featured-track')
      ).toHaveStyle('transform: translateX(-0%)')

      unmount()
    } finally {
      vi.useRealTimers()
      vi.unstubAllGlobals()
    }
  })
})
