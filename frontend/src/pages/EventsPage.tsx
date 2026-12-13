import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import {
  Search, CalendarDays, MapPin, ArrowUpRight,
  Ticket, Plus, Minus, X, SlidersHorizontal,
} from 'lucide-react'
import { api } from '../lib/api'
import type { Event, EventFilters } from '../types'

const categories = [
  'All events', 'concert', 'conference', 'sports', 'theatre',
]

const categoryStyles: Record<string, string> = {
  concert: 'art-concert',
  conference: 'art-conference',
  sports: 'art-sports',
  theatre: 'art-theatre',
}

const currency = (value: string | number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(Number(value))

const formatDate = (value: string) =>
  new Date(value).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })

export default function EventsPage() {
  const [events, setEvents] = useState<Event[]>([])
  const [filters, setFilters] = useState<EventFilters>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showFilters, setShowFilters] = useState(false)
  const [selected, setSelected] = useState<Event | null>(null)
  const [quantity, setQuantity] = useState(1)
  const [booking, setBooking] = useState(false)
  const [bookingError, setBookingError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    let active = true

    api.events()
      .then(data => {
        if (active) setEvents(data)
      })
      .catch(err => {
        if (active) setError(err.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => { active = false }
  }, [])

  async function loadEvents(nextFilters: EventFilters) {
    setLoading(true)
    setError('')

    try {
      setEvents(await api.searchEvents(nextFilters))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load events.')
    } finally {
      setLoading(false)
    }
  }

  function search(e: FormEvent) {
    e.preventDefault()
    void loadEvents(filters)
  }

  function selectCategory(category: string) {
    const next = {
      ...filters,
      category: category === 'All events' ? '' : category,
    }

    setFilters(next)
    void loadEvents(next)
  }

  function openBooking(event: Event) {
    setSelected(event)
    setQuantity(1)
    setBookingError('')
    setNotice('')
  }

  async function confirmBooking() {
    if (!selected || booking) return

    setBooking(true)
    setBookingError('')

    try {
      const result = await api.book(selected.id, quantity)

      setNotice(
        `Booking #${result.id} confirmed. Your tickets are reserved.`
      )

      setSelected(null)
      await loadEvents(filters)
    } catch (err) {
      setBookingError(
        err instanceof Error ? err.message : 'Booking failed.'
      )
      await loadEvents(filters)
    } finally {
      setBooking(false)
    }
  }

  return (
    <main className="page-shell">
      <section className="discovery-hero">
        <div>
          <span className="eyebrow">GO WHERE LIFE HAPPENS</span>
          <h1>Make it<br />memorable<span>.</span></h1>
          <p>Discover experiences. Find your people. Show up.</p>
        </div>

        <div className="hero-decoration" aria-hidden="true">
          <Ticket size={150} strokeWidth={0.6} />
        </div>

        <div className="hero-index">01 / EXPERIENCE MORE</div>
      </section>

      {notice && (
        <div className="success-message" role="status">
          {notice}
        </div>
      )}

      <section className="discovery-section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">WHAT'S HAPPENING</span>
            <h2>Explore events.</h2>
          </div>
          <span className="muted">{events.length} experiences</span>
        </div>

        <form className="search-bar" onSubmit={search}>
          <Search size={20} />
          <input
            aria-label="Search events by name"
            placeholder="Find your next experience..."
            value={filters.name || ''}
            onChange={e => setFilters({
              ...filters, name: e.target.value,
            })}
          />
          <button
            type="button"
            className="filter-toggle"
            onClick={() => setShowFilters(!showFilters)}
          >
            <SlidersHorizontal size={17} /> Filters
          </button>
          <button className="search-button" type="submit">
            Search
          </button>
        </form>

        {showFilters && (
          <div className="advanced-filters">
            <label>
              Venue
              <input
                value={filters.venue || ''}
                onChange={e => setFilters({
                  ...filters, venue: e.target.value,
                })}
                placeholder="City or venue"
              />
            </label>

            {(['min_price', 'max_price'] as const).map(key => (
              <label key={key}>
                {key === 'min_price' ? 'Minimum price' : 'Maximum price'}
                <input
                  type="number"
                  min="0"
                  value={filters[key] || ''}
                  onChange={e => setFilters({
                    ...filters, [key]: e.target.value,
                  })}
                />
              </label>
            ))}

            {(['date_from', 'date_to'] as const).map(key => (
              <label key={key}>
                {key === 'date_from' ? 'From date' : 'To date'}
                <input
                  type="date"
                  onChange={e => setFilters({
                    ...filters,
                    [key]: e.target.value
                      ? new Date(
                          e.target.value +
                          (key === 'date_from'
                            ? 'T00:00:00'
                            : 'T23:59:59.999')
                        ).toISOString()
                      : '',
                  })}
                />
              </label>
            ))}

            <button onClick={() => void loadEvents(filters)}>
              Apply filters
            </button>
          </div>
        )}

        <div className="category-list">
          {categories.map(category => (
            <button
              key={category}
              className={
                (filters.category || 'All events') === category
                  ? 'category active'
                  : 'category'
              }
              onClick={() => selectCategory(category)}
            >
              {category}
            </button>
          ))}
        </div>

        {error && <div className="error-message">{error}</div>}

        {loading ? (
          <div className="empty-state">Finding experiences...</div>
        ) : events.length === 0 ? (
          <div className="empty-state">
            <Search size={32} />
            <h3>No events found.</h3>
            <p>Try a different search or clear your filters.</p>
            <button onClick={() => {
              setFilters({})
              setShowFilters(false)
              void loadEvents({})
            }}>
              Clear filters
            </button>
          </div>
        ) : (
          <div className="event-grid">
            {events.map(event => {
              const unavailable =
                event.seats_available === 0 ||
                new Date(event.event_datetime).getTime() <= Date.now()

              return (
                <article className="event-card" key={event.id}>
                  <div className={
                    `event-art ${categoryStyles[event.category] || 'art-conference'}`
                  }>
                    <div className="art-label">
                      {event.category.toUpperCase()} / INLINE
                    </div>
                    <div className="art-title">{event.name}</div>
                    <div className="art-code">{event.event_code}</div>
                    <ArrowUpRight className="art-arrow" size={28} />
                  </div>

                  <div className="event-details">
                    <div className="event-date">
                      <CalendarDays size={14} />
                      {formatDate(event.event_datetime)}
                    </div>

                    <h3>{event.name}</h3>

                    <div className="event-location">
                      <MapPin size={15} /> {event.venue}
                    </div>

                    <div className="event-card-footer">
                      <div>
                        <strong>{currency(event.ticket_price)}</strong>
                        <span className="availability">
                          {unavailable
                            ? 'Unavailable'
                            : `${event.seats_available} seats available`}
                        </span>
                      </div>

                      <button
                        className="book-button"
                        disabled={unavailable}
                        onClick={() => openBooking(event)}
                      >
                        {unavailable ? 'Unavailable' : 'Book'}
                        <ArrowUpRight size={16} />
                      </button>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </section>

      {selected && (
        <div className="modal-backdrop">
          <section
            className="booking-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="booking-title"
          >
            <button
              className="modal-close"
              aria-label="Close booking"
              disabled={booking}
              onClick={() => setSelected(null)}
            >
              <X size={22} />
            </button>

            <span className="eyebrow">RESERVE YOUR PLACE</span>
            <h2 id="booking-title">{selected.name}</h2>
            <p className="muted">
              {selected.venue} · {formatDate(selected.event_datetime)}
            </p>

            <div className="quantity-row">
              <div>
                <strong>Tickets</strong>
                <p className="muted">{selected.seats_available} available</p>
              </div>
              <div className="quantity-control">
                <button
                  aria-label="Remove one ticket"
                  disabled={quantity <= 1 || booking}
                  onClick={() => setQuantity(quantity - 1)}
                >
                  <Minus size={18} />
                </button>
                <strong>{quantity}</strong>
                <button
                  aria-label="Add one ticket"
                  disabled={quantity >= selected.seats_available || booking}
                  onClick={() => setQuantity(quantity + 1)}
                >
                  <Plus size={18} />
                </button>
              </div>
            </div>

            <div className="total-row">
              <span>Total</span>
              <strong>
                {currency(Number(selected.ticket_price) * quantity)}
              </strong>
            </div>

            {bookingError && (
              <div className="error-message" role="alert">
                {bookingError}
              </div>
            )}

            <button
              className="primary-button w-full"
              disabled={booking}
              onClick={() => void confirmBooking()}
            >
              {booking ? 'Reserving...' : 'Confirm booking'}
              <ArrowUpRight size={18} />
            </button>
          </section>
        </div>
      )}
    </main>
  )
}
