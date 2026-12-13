import { useCurrentTime } from '../hooks/useCurrentTime'
import { useEffect, useState } from 'react'
import type { Event } from '../types'
import { eventImage } from '../lib/categories'

interface Props {
  events: Event[]
  onSelect: (event: Event) => void
}

export default function FeaturedCarousel({
  events, onSelect,
}: Props) {
  const now = useCurrentTime()
  const featured = events.filter(event =>
    event.seats_available > 0 &&
    new Date(event.event_datetime).getTime() > now
  ).slice(0, 5)

  const [index, setIndex] = useState(0)
  const [focused, setFocused] = useState(false)
  const count = featured.length
  const active = count ? index % count : 0

  useEffect(() => {
    if (count < 2 || focused) return

    if (window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches) return

    const timer = window.setInterval(() => {
      setIndex(previous => (previous + 1) % count)
    }, 5500)

    return () => window.clearInterval(timer)
  }, [count, focused])

  if (!count) return null

  return (
    <section
      className="featured-carousel"
      aria-label="Featured events"
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={e => {
        if (!e.currentTarget.contains(e.relatedTarget)) {
          setFocused(false)
        }
      }}
    >
      <div
        className="featured-track"
        style={{
          transform: `translateX(-${active * 100}%)`,
        }}
      >
        {featured.map((event, position) => (
          <article
            className="featured-slide"
            key={event.id}
            aria-hidden={position !== active}
          >
            <img
              className="featured-image"
              src={eventImage(event.category, event.id)}
              alt=""
              draggable={false}
            />

            <div className="featured-shade" />

            <div className="featured-information">
              <h1>{event.name}</h1>

              <p>
                {event.venue} &middot;{' '}
                {new Date(event.event_datetime)
                  .toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'long',
                  })}
              </p>

              <button
                className="featured-book"
                tabIndex={position === active ? 0 : -1}
                onClick={() => onSelect(event)}
              >
                Book tickets
              </button>
            </div>
          </article>
        ))}
      </div>

      {count > 1 && (
        <div className="featured-indicators">
          {featured.map((event, position) => (
            <button
              key={event.id}
              className={
                active === position
                  ? 'indicator active'
                  : 'indicator'
              }
              aria-label={`Show ${event.name}`}
              aria-current={position === active}
              onClick={e => {
                setIndex(position)
                e.currentTarget.blur()
              }}
            />
          ))}
        </div>
      )}
    </section>
  )
}

