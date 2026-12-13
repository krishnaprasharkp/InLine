import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import PriceRange from '../components/PriceRange'

describe('PriceRange', () => {
  it('defaults to the complete price range', () => {
    render(<PriceRange onChange={vi.fn()} />)

    expect(
      screen.getByLabelText('Minimum ticket price')
    ).toHaveValue('0')

    expect(
      screen.getByLabelText('Maximum ticket price')
    ).toHaveValue('10000')
  })

  it('reports a changed minimum price', () => {
    const onChange = vi.fn()

    render(
      <PriceRange
        min="500"
        max="5000"
        onChange={onChange}
      />
    )

    fireEvent.change(
      screen.getByLabelText('Minimum ticket price'),
      { target: { value: '1000' } }
    )

    expect(onChange).toHaveBeenCalledWith('1000', '5000')
  })

  it('prevents minimum price crossing maximum price', () => {
    const onChange = vi.fn()

    render(
      <PriceRange
        min="500"
        max="5000"
        onChange={onChange}
      />
    )

    fireEvent.change(
      screen.getByLabelText('Minimum ticket price'),
      { target: { value: '6000' } }
    )

    expect(onChange).toHaveBeenCalledWith('4900', '5000')
  })

  it('prevents maximum price crossing minimum price', () => {
    const onChange = vi.fn()

    render(
      <PriceRange
        min="1000"
        max="5000"
        onChange={onChange}
      />
    )

    fireEvent.change(
      screen.getByLabelText('Maximum ticket price'),
      { target: { value: '500' } }
    )

    expect(onChange).toHaveBeenCalledWith('1000', '1100')
  })

  it('removes the upper restriction at the maximum limit', () => {
    const onChange = vi.fn()

    render(
      <PriceRange
        min="500"
        max="5000"
        onChange={onChange}
      />
    )

    fireEvent.change(
      screen.getByLabelText('Maximum ticket price'),
      { target: { value: '10000' } }
    )

    expect(onChange).toHaveBeenCalledWith('500', '')
  })
})
