import { useCurrentTime } from '../hooks/useCurrentTime'
import { useRef } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { Event } from '../types'
import { eventImage } from '../lib/categories'

interface Props {
  title: string
  events: Event[]
  onSelect: (event: Event) => void
}

export default function EventRow({
  title, events, onSelect,
}: Props) {
  const now = useCurrentTime()
  const track = useRef<HTMLDivElement>(null)

  function scroll(direction: number) {
    const element = track.current
    if (!element) return

    element.scrollBy({
      left: direction * element.clientWidth * 0.8,
      behavior: 'smooth',
    })
  }

  if (!events.length) return null

  return (
    <section className="cinema-row">
      <div className="cinema-row-heading">
        <h2>{title}</h2>

        <div className="row-navigation">
          <button
            aria-label={`Previous ${title}`}
            onClick={() => scroll(-1)}
          >
            <ChevronLeft size={22} />
          </button>

          <button
            aria-label={`Next ${title}`}
            onClick={() => scroll(1)}
          >
            <ChevronRight size={22} />
          </button>
        </div>
      </div>

      <div className="cinema-track" ref={track}>
        {events.map(event => {
          const unavailable =
            event.seats_available === 0 ||
            new Date(event.event_datetime).getTime() <= now

          return (
            <button
              className="cinema-poster"
              key={event.id}
              disabled={unavailable}
              onClick={() => onSelect(event)}
            >
              <div className="poster-image">
                <img
                  src={eventImage(event.category, event.id)}
                  alt=""
                  loading="lazy"
                />

                <div className="poster-overlay">
                  <span>
                    {unavailable ? 'Unavailable' : 'Book tickets'}
                  </span>
                </div>
              </div>

              <div className="poster-information">
                <p className="poster-date">
                  {new Date(event.event_datetime)
                    .toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                    })}
                </p>

                <h3>{event.name}</h3>
                <p>{event.venue}</p>

                <span>
                  {unavailable
                    ? 'Unavailable'
                    : `INR ${Number(event.ticket_price)
                        .toLocaleString('en-IN')} onwards`}
                </span>

                {!unavailable && (
                  <p>{event.seats_available} seats available</p>
                )}
              </div>
            </button>
          )
        })}
      </div>
    </section>
  )
}

