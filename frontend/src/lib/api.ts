import type {
  User,
  LoginResponse,
  Event,
  EventInput,
  Booking,
  EventFilters,
} from '../types'

export class ApiError extends Error {
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token = sessionStorage.getItem('inline_token')
  const headers = new Headers(options.headers)

  if (options.body) {
    headers.set('Content-Type', 'application/json')
  }

  if (token) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  const response = await fetch(`/api${path}`, {
    ...options,
    headers,
  })

  if (!response.ok) {
    const body = await response.json().catch(() => null)

    const message =
      typeof body?.detail === 'string'
        ? body.detail
        : response.status === 422
          ? 'Please check your input.'
          : 'Something went wrong. Please try again.'

    throw new ApiError(message, response.status)
  }

  if (response.status === 204) {
    return undefined as T
  }

  return response.json() as Promise<T>
}

export const api = {
  me: () => request<User>('/auth/me'),

  register: (email: string, password: string) =>
    request<User>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  login: (email: string, password: string) =>
    request<LoginResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  events: () => request<Event[]>('/events'),

  searchEvents: (filters: EventFilters) => {
    const params = new URLSearchParams()

    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== '') {
        params.set(key, value)
      }
    })

    return request<Event[]>(`/events/search?${params}`)
  },

  createEvent: (data: EventInput) =>
    request<Event>('/events', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  updateEvent: (id: number, data: EventInput) =>
    request<Event>(`/events/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  deleteEvent: (id: number) =>
    request<void>(`/events/${id}`, {
      method: 'DELETE',
    }),

  addSeats: (id: number, seats: number) =>
    request<Event>(`/events/${id}/add-seats`, {
      method: 'POST',
      body: JSON.stringify({ seats }),
    }),

  book: (id: number, tickets: number) =>
    request<Booking>(`/events/${id}/book`, {
      method: 'POST',
      body: JSON.stringify({ tickets }),
    }),

  myBookings: () =>
    request<Booking[]>('/bookings/me'),

  cancelBooking: (id: number) =>
    request<Booking>(`/bookings/${id}/cancel`, {
      method: 'POST',
    }),
}

