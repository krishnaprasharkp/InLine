interface Props {
  min?: string
  max?: string
  onChange: (min: string, max: string) => void
}

const LIMIT = 10000
const STEP = 100

const format = (value: number) =>
  value.toLocaleString('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  })

export default function PriceRange({
  min, max, onChange,
}: Props) {
  const lower = Number(min || 0)
  const upper = Number(max || LIMIT)

  return (
    <div className="price-filter">
      <span className="price-filter-label">Ticket price</span>

      <div className="price-values">
        <span>{format(lower)}</span>
        <span>
          {format(upper)}{upper === LIMIT ? '+' : ''}
        </span>
      </div>

      <div className="price-slider">
        <div className="price-slider-track" />

        <div
          className="price-slider-fill"
          style={{
            left: `${lower / LIMIT * 100}%`,
            right: `${100 - upper / LIMIT * 100}%`,
          }}
        />

        <input
          type="range"
          min={0}
          max={LIMIT}
          step={STEP}
          value={lower}
          aria-label="Minimum ticket price"
          onChange={e => {
            const value = Math.min(
              Number(e.target.value), upper - STEP
            )

            onChange(
              value === 0 ? '' : String(value),
              max || ''
            )
          }}
        />

        <input
          type="range"
          min={0}
          max={LIMIT}
          step={STEP}
          value={upper}
          aria-label="Maximum ticket price"
          onChange={e => {
            const value = Math.max(
              Number(e.target.value), lower + STEP
            )

            onChange(
              min || '',
              value === LIMIT ? '' : String(value)
            )
          }}
        />
      </div>

      <div className="price-limits">
        <span>{format(0)}</span>
        <span>{format(LIMIT)}+</span>
      </div>
    </div>
  )
}
