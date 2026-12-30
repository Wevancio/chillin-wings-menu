// Lo que leen los buscadores: el menú escrito en el HTML y los datos de cada sucursal. Lo usa vite.config.ts al construir;
// no llega al teléfono. Los precios son los de la hoja en ese momento; en la página, React pone los actuales.
import { renderToStaticMarkup } from 'react-dom/server'
import App from '@/App'
import { semana } from '@/horario'
import { FB, IG, sucursales } from '@/menu'
import { SHEET_CSV } from '@/sheet'

export const SITIO = 'https://chillin-wings-menu.vercel.app/'

export const restaurantes = () => sucursales.map((s) => ({
  '@type': 'Restaurant',
  name: 'Chillin Wings',
  description: s.name.startsWith('Sucursal') ? s.name : `Sucursal ${s.name}`,
  address: {
    '@type': 'PostalAddress',
    streetAddress: s.address.split(/, (?:\d{5} )?(?:Heroica )?Nogales/)[0],
    addressLocality: 'Nogales', addressRegion: 'Sonora', postalCode: s.address.match(/\b\d{5}\b/)?.[0], addressCountry: 'MX',
  },
  geo: { '@type': 'GeoCoordinates', latitude: s.lat, longitude: s.lng },
  telephone: s.tel && `+${s.tel}`,
  openingHoursSpecification: s.hours.length ? semana(s.hours) : undefined,
  servesCuisine: ['Alitas', 'Boneless'],
  url: SITIO, menu: SITIO, image: `${SITIO}og.jpg`, sameAs: [IG, FB],
}))

export async function previo() {
  // Sin la hoja, el menú guardado. useMenu la toma de localStorage, como en la segunda visita de un cliente.
  const csv = await fetch(SHEET_CSV, { signal: AbortSignal.timeout(10_000) }).then((r) => (r.ok ? r.text() : ''), () => '')
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: (k: string) => (k === 'chillin-menu-csv' ? csv : null) } })
  return {
    menu: renderToStaticMarkup(<App />),
    datos: JSON.stringify({ '@context': 'https://schema.org', '@graph': restaurantes() }).replaceAll('<', '\\u003c'),
  }
}
