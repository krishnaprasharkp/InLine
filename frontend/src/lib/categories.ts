export const categories = [
  { label: 'Discover', value: '' },
  { label: 'Music', value: 'concert' },
  { label: 'Movies', value: 'movie' },
  { label: 'Comedy', value: 'comedy' },
  { label: 'Sports', value: 'sports' },
  { label: 'Theatre', value: 'theatre' },
  { label: 'Conferences', value: 'conference' },
  { label: 'Festivals', value: 'festival' },
  { label: 'Workshops', value: 'workshop' },
]

export function categoryLabel(category: string) {
  return categories.find(item =>
    item.value === category
  )?.label ?? category
}

export function eventImage(category: string, id: number) {
  const images: Record<string, string> = {
    concert: id % 2 === 0 ? 'concert' : 'music_alt',
    movie: 'movie',
    theatre: 'theatre',
    conference: 'conference',
    festival: 'festival',
    workshop: 'workshop',
    sports: 'sports',
    comedy: 'theatre',
  }

  return `/images/${images[category] ?? 'festival'}.jpg`
}
