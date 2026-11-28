import type { Location } from '@/features/blocks/values'

/**
 * Links de mapas sem chave de API. Com coordenadas usa-as; senão, pesquisa pela morada.
 */
function query(location: Location) {
  return [location.name, location.address].filter(Boolean).join(', ')
}

export function googleMapsUrl(location: Location) {
  if (location.map_url) return location.map_url
  const q =
    location.lat !== undefined && location.lng !== undefined
      ? `${location.lat},${location.lng}`
      : query(location)
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`
}

export function wazeUrl(location: Location) {
  if (location.lat !== undefined && location.lng !== undefined) {
    return `https://waze.com/ul?ll=${location.lat},${location.lng}&navigate=yes`
  }
  return `https://waze.com/ul?q=${encodeURIComponent(query(location))}&navigate=yes`
}

/** Mapa embebido do OpenStreetMap (sem chave). Só com coordenadas. */
export function osmEmbedUrl(location: Location, delta = 0.006) {
  if (location.lat === undefined || location.lng === undefined) return null
  const { lat, lng } = location
  const bbox = [lng - delta, lat - delta / 2, lng + delta, lat + delta / 2].map((n) => n.toFixed(5))
  return `https://www.openstreetmap.org/export/embed.html?bbox=${bbox.join('%2C')}&layer=mapnik&marker=${lat}%2C${lng}`
}
