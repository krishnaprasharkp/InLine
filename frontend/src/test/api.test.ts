import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest'
import { api } from '../lib/api'

describe('API client', () => {
  beforeEach(() => {
    sessionStorage.clear()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('includes authentication token in protected requests', async () => {
    sessionStorage.setItem('inline_token', 'test-token')

    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify([]), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    )

    vi.stubGlobal('fetch', fetchMock)

    await api.events()

    expect(fetchMock).toHaveBeenCalledOnce()

    const [url, options] = fetchMock.mock.calls[0]

    expect(url).toContain('/api/events')

    const headers = new Headers(options.headers)

    expect(headers.get('Authorization'))
      .toBe('Bearer test-token')
  })

  it('sends login credentials to the authentication API', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({
        access_token: 'test-token',
        token_type: 'bearer',
      }), { status: 200 })
    )

    vi.stubGlobal('fetch', fetchMock)

    const result = await api.login(
      'customer@example.com',
      'TestPassword123!'
    )

    const [url, options] = fetchMock.mock.calls[0]

    expect(url).toContain('/api/auth/login')
    expect(options.method).toBe('POST')

    expect(JSON.parse(options.body)).toEqual({
      email: 'customer@example.com',
      password: 'TestPassword123!',
    })

    expect(result.access_token).toBe('test-token')
  })

  it('sends the selected ticket quantity when booking', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({
        id: 1,
        tickets: 3,
        total_price: '4500.00',
        status: 'confirmed',
      }), { status: 201 })
    )

    vi.stubGlobal('fetch', fetchMock)

    await api.book(7, 3)

    const [url, options] = fetchMock.mock.calls[0]

    expect(url).toContain('/api/events/7/book')
    expect(options.method).toBe('POST')
    expect(JSON.parse(options.body)).toEqual({ tickets: 3 })
  })

  it('surfaces booking errors returned by the backend', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(
      new Response(JSON.stringify({
        detail: 'Insufficient available seats',
      }), { status: 409 })
    ))

    await expect(api.book(7, 3))
      .rejects.toThrow('Insufficient available seats')
  })

  it('requests cancellation for the selected booking', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({
        id: 12,
        status: 'cancelled',
      }), { status: 200 })
    )

    vi.stubGlobal('fetch', fetchMock)

    const result = await api.cancelBooking(12)

    const [url, options] = fetchMock.mock.calls[0]

    expect(url).toContain('/api/bookings/12/cancel')
    expect(options.method).toBe('POST')
    expect(result.status).toBe('cancelled')
  })

  it('handles successful responses without a body', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(
      new Response(null, { status: 204 })
    ))

    await expect(api.deleteEvent(7)).resolves.toBeUndefined()
  })
})
