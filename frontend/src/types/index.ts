export interface User {
  id: number
  email: string
  role: 'admin' | 'customer'
}

export interface LoginResponse {
  access_token: string
  token_type: string
}

export interface Event {
  id: number
  event_code: string
  name: string
  venue: string
  category: string
  event_datetime: string
  ticket_price: string
  seats_available: number
}

export type EventInput = Omit<Event, 'id'>

export interface Booking {
  id: number
  user_id: number
  event_id: number
  tickets: number
  total_price: string
  status: 'confirmed' | 'cancelled'
  booked_at: string
  cancelled_at: string | null
}

export interface EventFilters {
  name?: string
  venue?: string
  category?: string
  date_from?: string
  date_to?: string
  min_price?: string
  max_price?: string
}
