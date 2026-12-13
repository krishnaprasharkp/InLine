import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import {
  Plus, Pencil, Trash2, CalendarDays,
  Users, X, LayoutDashboard,
} from 'lucide-react'
import { api } from '../lib/api'
import type { Event, EventInput } from '../types'

const emptyForm = {
  event_code: '',
  name: '',
  venue: '',
  category: 'concert',
  event_datetime: '',
  ticket_price: '',
  seats_available: 0,
}

function localDateTime(value: string) {
  const date = new Date(value)
  const local = new Date(
    date.getTime() - date.getTimezoneOffset() * 60000
  )
  return local.toISOString().slice(0, 16)
}

export default function AdminPage() {
  const [events, setEvents] = useState<Event[]>([])
  const [form, setForm] = useState<EventInput>(emptyForm)
  const [editing, setEditing] = useState<number | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [additionalSeats, setAdditionalSeats] = useState(0)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  async function refresh() {
    setEvents(await api.events())
  }

  useEffect(() => {
    api.events()
      .then(setEvents)
      .catch(err => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  function createNew() {
    setEditing(null)
    setForm({ ...emptyForm })
    setShowForm(true)
    setError('')
    setNotice('')
  }

  function editEvent(event: Event) {
    setEditing(event.id)
    setAdditionalSeats(0)
    setForm({
      event_code: event.event_code,
      name: event.name,
      venue: event.venue,
      category: event.category,
      event_datetime: localDateTime(event.event_datetime),
      ticket_price: event.ticket_price,
      seats_available: event.seats_available,
    })
    setShowForm(true)
    setError('')
    setNotice('')
  }

  async function addSeatsFromEditor() {
    if (editing === null || busy) return

    if (!Number.isInteger(additionalSeats) || additionalSeats <= 0) {
      setError('Enter a positive whole number of seats.')
      return
    }

    setBusy(true)
    setError('')

    try {
      const updated = await api.addSeats(editing, additionalSeats)

      setForm(previous => ({
        ...previous,
        seats_available: updated.seats_available,
      }))

      setAdditionalSeats(0)
      setNotice('Additional seats saved successfully.')
      await refresh()
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to add seats.'
      )
    } finally {
      setBusy(false)
    }
  }
  async function saveEvent(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setBusy(true)
    setError('')
    setNotice('')

    try {
      const payload = {
        ...form,
        event_datetime: new Date(
          form.event_datetime
        ).toISOString(),
      }

      if (editing !== null) {
        await api.updateEvent(editing, payload)
        setNotice('Event updated successfully.')
      } else {
        await api.createEvent(payload)
        setNotice('Event created successfully.')
      }

      setShowForm(false)
      await refresh()
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to save event.'
      )
    } finally {
      setBusy(false)
    }
  }

  async function removeEvent(event: Event) {
    if (!window.confirm(`Delete "${event.name}"?`)) return

    setBusy(true)
    setError('')
    setNotice('')

    try {
      await api.deleteEvent(event.id)
      setNotice('Event deleted successfully.')
      await refresh()
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Deletion failed.'
      )
    } finally {
      setBusy(false)
    }
  }

  async function increaseSeats(event: Event) {
    const input = window.prompt(
      `How many seats should be added to ${event.name}?`,
      '10',
    )

    if (input === null) return

    const seats = Number(input)

    if (!Number.isInteger(seats) || seats <= 0) {
      setError('Enter a positive whole number of seats.')
      return
    }

    setBusy(true)
    setError('')
    setNotice('')

    try {
      await api.addSeats(event.id, seats)
      setNotice(`${seats} seats added successfully.`)
      await refresh()
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Inventory update failed.'
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="page-shell">
      <section className="admin-heading">
        <div>
          <span className="eyebrow">INLINE / WORKSPACE</span>
          <h1>Manage events<span>.</span></h1>
          <p className="muted">
            Create experiences. Manage availability.
          </p>
        </div>

        <button
          className="primary-button"
          disabled={busy}
          onClick={createNew}
        >
          <Plus size={18} /> New event
        </button>
      </section>

      <div className="booking-stats">
        <div>
          <span><CalendarDays size={16} /> Upcoming events</span>
          <strong>{events.length}</strong>
        </div>
        <div>
          <span><Users size={16} /> Available seats</span>
          <strong>
            {events.reduce((total, event) =>
              total + event.seats_available, 0)}
          </strong>
        </div>
        <div>
          <span>Sold out</span>
          <strong>
            {events.filter(event =>
              event.seats_available === 0).length}
          </strong>
        </div>
      </div>

      {error && (
        <div className="error-message" role="alert">{error}</div>
      )}

      {notice && (
        <div className="success-message" role="status">{notice}</div>
      )}

      <div className="admin-table-wrapper">
        <div className="admin-table-heading">
          <LayoutDashboard size={19} />
          <strong>Event inventory</strong>
        </div>

        {loading ? (
          <div className="empty-state">Loading events...</div>
        ) : events.length === 0 ? (
          <div className="empty-state">No upcoming events.</div>
        ) : (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Event</th>
                <th>Category</th>
                <th>Date</th>
                <th>Price</th>
                <th>Available</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {events.map(event => (
                <tr key={event.id}>
                  <td>
                    <strong>{event.name}</strong>
                    <small>{event.event_code} / {event.venue}</small>
                  </td>
                  <td className="capitalize">{event.category}</td>
                  <td>
                    {new Date(event.event_datetime)
                      .toLocaleDateString('en-IN')}
                  </td>
                  <td>INR {event.ticket_price}</td>
                  <td>{event.seats_available}</td>
                  <td>
                    <div className="admin-actions">
                      <button
                        title="Edit event"
                        aria-label={`Edit ${event.name}`}
                        disabled={busy}
                        onClick={() => editEvent(event)}
                      >
                        <Pencil size={16} />
                      </button>

                      <button
                        title="Add seats"
                        aria-label={`Add seats to ${event.name}`}
                        disabled={busy}
                        onClick={() => void increaseSeats(event)}
                      >
                        <Plus size={18} />
                      </button>

                      <button
                        title="Delete event"
                        aria-label={`Delete ${event.name}`}
                        disabled={busy}
                        onClick={() => void removeEvent(event)}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showForm && (
        <div className="modal-backdrop">
          <section
            className="booking-modal admin-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="event-form-title"
          >
            <button
              className="modal-close"
              disabled={busy}
              aria-label="Close form"
              onClick={() => setShowForm(false)}
            >
              <X size={22} />
            </button>

            <span className="eyebrow">EVENT MANAGEMENT</span>
            <h2 id="event-form-title">
              {editing === null ? 'Create event.' : 'Edit event.'}
            </h2>

            <form className="admin-form" onSubmit={saveEvent}>
              <label>
                Event code
                <input required maxLength={50}
                  value={form.event_code}
                  onChange={e => setForm({
                    ...form, event_code: e.target.value,
                  })}
                />
              </label>

              <label>
                Event name
                <input required maxLength={200}
                  value={form.name}
                  onChange={e => setForm({
                    ...form, name: e.target.value,
                  })}
                />
              </label>

              <label>
                Venue
                <input required maxLength={200}
                  value={form.venue}
                  onChange={e => setForm({
                    ...form, venue: e.target.value,
                  })}
                />
              </label>

              <label>
                Category
                <select
                  value={form.category}
                  onChange={e => setForm({
                    ...form, category: e.target.value,
                  })}
                >
                  {['concert', 'movie', 'comedy', 'sports', 'theatre', 'conference', 'festival', 'workshop']
                    .map(category => (
                      <option key={category}>{category}</option>
                    ))}
                </select>
              </label>

              <label>
                Event date and time
                <input required type="datetime-local"
                  value={form.event_datetime}
                  onChange={e => setForm({
                    ...form, event_datetime: e.target.value,
                  })}
                />
              </label>

              <label>
                Ticket price (INR)
                <input required type="number" min="0" step="0.01"
                  value={form.ticket_price}
                  onChange={e => setForm({
                    ...form, ticket_price: e.target.value,
                  })}
                />
              </label>

              <label>
                Available seats
                <input required type="number" min="0" step="1"
                  disabled={editing !== null}
                  value={form.seats_available}
                  onChange={e => setForm({
                    ...form,
                    seats_available: Number(e.target.value),
                  })}
                />
              </label>

              {editing !== null && (
                <div className="inventory-editor">
                  <span className="eyebrow">INVENTORY MANAGEMENT</span>

                  <div className="inventory-summary">
                    <span>Last known available seats</span>
                    <strong>{form.seats_available}</strong>
                  </div>

                  <label>
                    Additional seats
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={additionalSeats || ''}
                      placeholder="Enter additional seats"
                      onChange={e =>
                        setAdditionalSeats(Number(e.target.value))
                      }
                    />
                  </label>

                  <button
                    type="button"
                    className="inventory-add-button"
                    disabled={
                      busy ||
                      additionalSeats <= 0 ||
                      !Number.isInteger(additionalSeats)
                    }
                    onClick={() => void addSeatsFromEditor()}
                  >
                    <Plus size={17} /> Add seats
                  </button>

                  <p className="muted">
                    Inventory changes are saved immediately and
                    independently of event details.
                  </p>
                </div>
              )}

              {error && (
                <div className="error-message" role="alert">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                className="primary-button"
              >
                {busy ? 'Saving...' : 'Save event'}
              </button>
            </form>
          </section>
        </div>
      )}
    </main>
  )
}



