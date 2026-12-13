import { useCurrentTime } from '../hooks/useCurrentTime'
import PriceRange from '../components/PriceRange'
import FeaturedCarousel from '../components/FeaturedCarousel'
import EventRow from '../components/EventRow'
import { categories as discoveryCategories } from '../lib/categories'
import { useEffect, useState } from 'react'
import {
  Search,
  Plus, Minus, X,
} from 'lucide-react'
import { api } from '../lib/api'
import type { Event, EventFilters } from '../types'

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
  const now = useCurrentTime()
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
    <main className="page-shell discovery-page">

      <nav className="experience-navigation"
        aria-label="Event categories">
        {discoveryCategories.map(category => (
          <button
            key={category.value}
            className={
              (filters.category || '') === category.value
                ? 'experience-tab active'
                : 'experience-tab'
            }
            aria-pressed={
              (filters.category || '') === category.value
            }
            onClick={() => {
              const next = {
                ...filters,
                category: category.value || undefined,
              }
              setFilters(next)
              void loadEvents(next)
            }}
          >
            {category.label}
          </button>
        ))}
      </nav>

      <form
        className="search-bar"
        onSubmit={e => {
          e.preventDefault()
          void loadEvents(filters)
        }}
      >
        <Search size={18} />

        <input
          aria-label="Search events"
          placeholder="Search events"
          value={filters.name || ''}
          onChange={e => setFilters({
            ...filters,
            name: e.target.value,
          })}
        />

        <button
          type="button"
          onClick={() => setShowFilters(!showFilters)}
          aria-expanded={showFilters}
        >
          Filters
        </button>

        <button type="submit" className="search-button">
          Search
        </button>
      </form>

      {showFilters && (
        <div className="advanced-filters">
          <label>
            Venue
            <input
              placeholder="City or venue"
              value={filters.venue || ''}
              onChange={e => setFilters({
                ...filters, venue: e.target.value,
              })}
            />
          </label>

          <PriceRange
  min={filters.min_price}
  max={filters.max_price}
  onChange={(min, max) => setFilters(previous => ({
    ...previous,
    min_price: min || undefined,
    max_price: max || undefined,
  }))}
/>

          <label>
            From
            <input
              type="date"
              value={filters.date_from?.slice(0, 10) || ''}
              onChange={e => setFilters({
                ...filters,
                date_from: e.target.value
                  ? new Date(
                      `${e.target.value}T00:00:00`
                    ).toISOString()
                  : undefined,
              })}
            />
          </label>

          <label>
            To
            <input
              type="date"
              value={filters.date_to?.slice(0, 10) || ''}
              onChange={e => setFilters({
                ...filters,
                date_to: e.target.value
                  ? new Date(
                      `${e.target.value}T23:59:59.999`
                    ).toISOString()
                  : undefined,
              })}
            />
          </label>

          <button
            className="search-button"
            onClick={() => void loadEvents(filters)}
          >
            Apply filters
          </button>

          <button onClick={() => {
            setFilters({})
            void loadEvents({})
          }}>
            Reset
          </button>
        </div>
      )}

      {notice && (
        <div className="success-message" role="status">
          {notice}
        </div>
      )}

      {error && (
        <div className="error-message" role="alert">
          {error}
        </div>
      )}

      {loading ? (
        <div className="empty-state">Loading events...</div>
      ) : events.length === 0 ? (
        <div className="empty-state">
          <h3>No events found.</h3>
          <button onClick={() => {
            setFilters({})
            void loadEvents({})
          }}>
            Clear filters
          </button>
        </div>
      ) : (
        <>
          {!Object.values(filters).some(Boolean) && (
            <FeaturedCarousel
              events={events}
              onSelect={openBooking}
            />
          )}

          <EventRow
            title={filters.category
              ? discoveryCategories.find(
                  category => category.value === filters.category
                )?.label || 'Events'
              : Object.values(filters).some(Boolean)
                ? 'Search results'
                : 'Happening soon'}
            events={events}
            onSelect={openBooking}
          />

          {!Object.values(filters).some(Boolean) &&
            discoveryCategories
              .filter(category => category.value)
              .map(category => (
                <EventRow
                  key={category.value}
                  title={category.label}
                  events={events.filter(
                    event => event.category === category.value
                  )}
                  onSelect={openBooking}
                />
              ))}
        </>
      )}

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

            <h2 id="booking-title">{selected.name}</h2>
            <p className="muted">{selected.venue}</p>
            <p className="muted">
              {formatDate(selected.event_datetime)}
            </p>

            <div className="quantity-row">
              <div>
                <strong>Tickets</strong>
                <p className="muted">
                  {currency(selected.ticket_price)} per ticket
                </p>
              </div>

              <div className="quantity-control">
                <button
                  aria-label="Remove ticket"
                  disabled={quantity <= 1 || booking}
                  onClick={() => setQuantity(quantity - 1)}
                >
                  <Minus size={16} />
                </button>

                <span>{quantity}</span>

                <button
                  aria-label="Add ticket"
                  disabled={
                    quantity >= selected.seats_available || booking
                  }
                  onClick={() => setQuantity(quantity + 1)}
                >
                  <Plus size={16} />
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
              disabled={
                booking ||
                quantity > selected.seats_available ||
                new Date(selected.event_datetime).getTime() <= now
              }
              onClick={() => void confirmBooking()}
            >
              {booking ? 'Reserving...' : 'Confirm booking'}
            </button>
          </section>
        </div>
      )}
    </main>
  )
}



