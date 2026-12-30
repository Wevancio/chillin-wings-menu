// Dónde está el cliente, para saber su sucursal más cercana: los pedidos para recoger y las llamadas van a esa, y el
// WhatsApp de los pedidos a domicilio la dice. Sale del GPS del teléfono o, si no lo da, de la dirección que escribe.
import { useCallback, useEffect, useState } from 'react'
import type { Punto } from '@/menu'

// lugar: lo que encontró el mapa para la dirección escrita; se le muestra al cliente para que vea si atinó.
type Lugar = Punto & { de: 'gps' | 'direccion'; lugar?: string }
export type Ubicacion = Lugar | 'buscando' | 'negada' | 'no-encontrada' | null
export const donde = (u: Ubicacion) => (u && typeof u === 'object' ? u : null)

// "Calle Sonora 120, Col. Kennedy" → "Sonora, Kennedy": sin números ni "calle", "col."… así el buscador atina más.
// Un número seguido de "de" se queda: es parte del nombre ("5 de Mayo").
export const limpiar = (t: string) =>
  t
    .replace(/\b(c|col(onia)?|fracc?(ionamiento)?|calle|av(enida)?|blvd|bulevar|n[uú]m(ero)?|no|int(erior)?)\b\.?/gi, ' ')
    .replace(/#?\s*\b\d+[a-z]?\b(?!\s+de\s)/gi, ' ')
    .replace(/\s+/g, ' ')
    .replace(/\s*,\s*/g, ', ')
    .replace(/^[\s,]+|[\s,]+$/g, '')

// shortcut: Photon (komoot, datos de OpenStreetMap) es gratis "con uso justo" y sin garantía; se consulta una vez por
// dirección. Siempre devuelve algo dentro de Nogales, por eso se muestra qué encontró. Si falla seguido o el negocio
// crece, cambiar a un buscador con cuenta (Google, Mapbox).
export async function buscarDireccion(texto: string): Promise<(Punto & { lugar: string }) | null> {
  const q = limpiar(texto)
  if (q.length < 3) return null
  const params = new URLSearchParams({ q: `${q}, Nogales`, limit: '1', lat: '31.30', lon: '-110.945', bbox: '-111.05,31.2,-110.85,31.37' })
  const r = await fetch(`https://photon.komoot.io/api/?${params}`, { signal: AbortSignal.timeout(8000) })
  if (!r.ok) return null
  const f = (await r.json()).features?.[0]
  if (!f) return null
  const { name, street } = f.properties as { name?: string; street?: string }
  return { lat: f.geometry.coordinates[1], lng: f.geometry.coordinates[0], lugar: [...new Set([name, street].filter(Boolean))].join(', ') }
}

// La calle donde está el GPS, para empezar la dirección de entrega (el mismo Photon, una consulta por toque). Solo la
// calle: el número sería el del edificio más cercano que conoce el mapa, quizá el del vecino, y en Nogales el mapa casi
// nunca trae la colonia.
export async function calleDe({ lat, lng }: Punto): Promise<string> {
  const r = await fetch(`https://photon.komoot.io/reverse?${new URLSearchParams({ lat: String(lat), lon: String(lng), limit: '5' })}`)
  if (!r.ok) return ''
  const cerca: { type?: string; name?: string; street?: string }[] = ((await r.json()).features ?? []).map((f: { properties: object }) => f.properties)
  const f = cerca.find((x) => x.street || x.type === 'street')
  return f?.street ?? f?.name ?? ''
}

export function useUbicacion() {
  const [yo, setYo] = useState<Ubicacion>(null)
  // Además de guardarlo, devuelve el punto (null si no se pudo) para quien lo use enseguida, como el pedido.
  const ubicar = useCallback(
    () =>
      new Promise<Punto | null>((listo) => {
        const no = () => { setYo('negada'); listo(null) }
        if (!navigator.geolocation) return no()
        setYo('buscando')
        navigator.geolocation.getCurrentPosition(
          ({ coords }) => {
            const punto = { lat: coords.latitude, lng: coords.longitude }
            setYo({ ...punto, de: 'gps' })
            listo(punto)
          },
          no,
          { timeout: 10000, maximumAge: 300000 },
        )
      }),
    [],
  )
  // Si ya la había permitido antes, se toma sola; si no, solo con el botón (nunca se pregunta de sorpresa).
  useEffect(() => {
    navigator.permissions?.query({ name: 'geolocation' }).then((p) => { if (p.state === 'granted') ubicar() }, () => {})
  }, [ubicar])
  // El GPS manda para la sucursal más cercana: es más exacto que la dirección escrita. Lo que encontró se devuelve
  // siempre, porque la entrega puede ser en otra parte.
  const porDireccion = useCallback(async (texto: string) => {
    const gps = (y: Ubicacion) => donde(y)?.de === 'gps'
    setYo((y) => (gps(y) ? y : 'buscando'))
    const hit = await buscarDireccion(texto).catch(() => null)
    setYo((y) => (gps(y) ? y : hit ? { ...hit, de: 'direccion' } : 'no-encontrada'))
    return hit
  }, [])
  return { yo, ubicar, porDireccion }
}
export type UbicacionApi = ReturnType<typeof useUbicacion>
