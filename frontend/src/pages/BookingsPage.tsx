import { useCurrentTime } from '../hooks/useCurrentTime'
import { useEffect, useState } from 'react'
import {
  Ticket, CalendarDays, ArrowUpRight, CheckCircle2, XCircle,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import type { Booking, Event } from '../types'

const currency = (value: string) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
  }).format(Number(value))

export default function BookingsPage() {
  const now = useCurrentTime()
  const [bookings, setBookings] = useState<Booking[]>([])
  const [events, setEvents] = useState<Event[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [cancelling, setCancelling] = useState<number | null>(null)

  useEffect(() => {
    let active = true

    Promise.all([api.myBookings(), api.events()])
      .then(([bookingData, eventData]) => {
        if (active) {
          setBookings(bookingData)
          setEvents(eventData)
        }
      })
      .catch(err => {
        if (active) setError(err.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => { active = false }
  }, [])

  async function cancelBooking(id: number) {
    if (cancelling !== null) return

    if (!window.confirm('Cancel this booking?')) return

    setCancelling(id)
    setError('')
    setNotice('')

    try {
      const updated = await api.cancelBooking(id)

      setBookings(previous =>
        previous.map(booking =>
          booking.id === id ? updated : booking
        )
      )

      setNotice('Booking cancelled successfully.')
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Cancellation failed.'
      )
    } finally {
      setCancelling(null)
    }
  }

  const confirmed = bookings.filter(
    booking => booking.status === 'confirmed'
  )

  const cancelled = bookings.filter(
    booking => booking.status === 'cancelled'
  )

  return (
    <main className="page-shell">
      <section className="bookings-heading">
        <span className="eyebrow">YOUR EXPERIENCE COLLECTION</span>
        <h1>My bookings<span>.</span></h1>
        <p className="muted">
          Every great experience starts with a reservation.
        </p>
      </section>

      <div className="booking-stats">
        <div>
          <span>Total bookings</span>
          <strong>{bookings.length}</strong>
        </div>
        <div>
          <span>Confirmed</span>
          <strong>{confirmed.length}</strong>
        </div>
        <div>
          <span>Cancelled</span>
          <strong>{cancelled.length}</strong>
        </div>
      </div>

      {error && (
        <div className="error-message" role="alert">{error}</div>
      )}

      {notice && (
        <div className="success-message" role="status">{notice}</div>
      )}

      {loading ? (
        <div className="empty-state">Loading your bookings...</div>
      ) : bookings.length === 0 ? (
        <div className="empty-state">
          <Ticket size={40} strokeWidth={1.2} />
          <h3>Nothing booked yet.</h3>
          <p>Your next great experience is waiting.</p>
          <Link to="/" className="book-button">
            Explore events <ArrowUpRight size={16} />
          </Link>
        </div>
      ) : (
        <div className="booking-list">
          {bookings.map(booking => {
            const event = events.find(
              item => item.id === booking.event_id
            )

            const canCancel =
              booking.status === 'confirmed' &&
              event !== undefined &&
              new Date(event.event_datetime).getTime() > now

            return (
              <article className="booking-ticket" key={booking.id}>
                <div className="ticket-icon">
                  <Ticket size={34} strokeWidth={1.3} />
                </div>

                <div className="ticket-information">
                  <span className="eyebrow">
                    RESERVATION #{booking.id}
                  </span>
                  <h3>{event?.name || `Event #${booking.event_id}`}</h3>

                  <div className="ticket-meta">
                    <CalendarDays size={14} />
                    {event
                      ? new Date(event.event_datetime).toLocaleString('en-IN')
                      : 'Event details unavailable'}
                  </div>

                  <p className="muted">
                    {booking.tickets} ticket(s) · Booked on{' '}
                    {new Date(booking.booked_at).toLocaleDateString('en-IN')}
                  </p>
                </div>

                <div className="ticket-actions">
                  <span className={`ticket-status ${booking.status}`}>
                    {booking.status === 'confirmed'
                      ? <CheckCircle2 size={15} />
                      : <XCircle size={15} />}
                    {booking.status}
                  </span>

                  <strong>{currency(booking.total_price)}</strong>

                  {canCancel && (
                    <button
                      className="cancel-button"
                      disabled={cancelling !== null}
                      onClick={() => void cancelBooking(booking.id)}
                    >
                      {cancelling === booking.id
                        ? 'Cancelling...'
                        : 'Cancel booking'}
                    </button>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      )}
    </main>
  )
}

