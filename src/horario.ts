// Si una sucursal está abierta ahora, leído de su horario escrito en menu.ts ("Lunes a jueves: 1:00 PM a 9:00 PM",
// "Viernes y sábado: …", "Lunes: cerrado"). La prueba revisa que todos los horarios tengan esa forma.
import { useEffect, useState } from 'react'
import { sucursales, type Sucursal } from '@/menu'

const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']
const LINEA = /^(\S+)(?: [ay] (\S+))?: (?:cerrado|(\d+:\d+ [AP]M) a (\d+:\d+ [AP]M))$/i

const minutos = (t: string) => {
  const [h, m] = t.split(/[: ]/).map(Number)
  return (h % 12) * 60 + m + (/PM/i.test(t) ? 720 : 0)
}

// shortcut: el cierre es el mismo día; si alguna sucursal cierra después de medianoche hay que contar el día siguiente.
function turno(hours: string[], dia: number) {
  for (const l of hours) {
    const [, de, a, abre, cierra] = l.match(LINEA) ?? []
    if (!de) continue
    const i = DIAS.indexOf(de.toLowerCase())
    const f = a ? DIAS.indexOf(a.toLowerCase()) : i
    if ((dia - i + 7) % 7 <= (f - i + 7) % 7) return abre ? { abre, cierra } : undefined
  }
}

// El horario de la semana como lo lee Google (schema.org): "Friday", "13:00", "22:00".
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const h24 = (t: string) => `${String(Math.floor(minutos(t) / 60)).padStart(2, '0')}:${String(minutos(t) % 60).padStart(2, '0')}`
export const semana = (hours: string[]) =>
  DAYS.flatMap((dayOfWeek, d) => { const t = turno(hours, d); return t ? [{ '@type': 'OpeningHoursSpecification', dayOfWeek, opens: h24(t.abre), closes: h24(t.cierra) }] : [] })

// en: minutos que faltan para abrir (0 si está abierta), para saber cuál abre primero.
export type Estado = { abierta: boolean; texto: string; en: number }

// undefined = no sabemos su horario.
export function estado(hours: string[], ahora = new Date()): Estado | undefined {
  // Hora de Sonora (UTC-7 todo el año, sin horario de verano), no la del teléfono.
  const aqui = new Date(ahora.getTime() - 7 * 3600_000)
  const min = aqui.getUTCHours() * 60 + aqui.getUTCMinutes()
  for (let d = 0; d <= 7; d++) {
    const dia = (aqui.getUTCDay() + d) % 7
    const t = turno(hours, dia)
    if (!t || (d === 0 && min >= minutos(t.cierra))) continue
    const en = d * 1440 + minutos(t.abre) - min
    if (en <= 0) return { abierta: true, texto: `Abierto · cierra ${t.cierra}`, en: 0 }
    return { abierta: false, texto: `Cerrado · abre ${d === 0 ? 'hoy' : d === 1 ? 'mañana' : `el ${DIAS[dia]}`} ${t.abre}`, en }
  }
}

// Cerrada por temporada: todavía no llega su día de reabrir (a las 0:00 de Sonora).
const reabre = (s: Sucursal) => Date.parse(`${s.reabre}T00:00:00-07:00`)
export const cerrada = (s: Sucursal, ahora: Date) => ahora.getTime() < reabre(s)
const DIA = new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'long', timeZone: 'America/Hermosillo' })
export const estadoDe = (s: Sucursal, ahora = new Date()): Estado | undefined =>
  cerrada(s, ahora) ? { abierta: false, texto: `Cerrado · reabre el ${DIA.format(reabre(s))}`, en: (reabre(s) - ahora.getTime()) / 60_000 } : estado(s.hours, ahora)

// Si un pedido a domicilio se puede entregar a esa hora ("15:30"; vacía = lo antes posible). Devuelve qué corregir.
export function revisaHora(hora: string, hours: string[], ahora: Date): string | undefined {
  const hoy = estado(hours, ahora)
  if (!hora) return hoy && !hoy.abierta ? 'Ahora no hay envíos: elige para qué hora lo quieres.' : undefined
  const pedida = new Date(`${new Date(ahora.getTime() - 7 * 3600_000).toISOString().slice(0, 10)}T${hora}:00-07:00`)
  if (!estado(hours, pedida)?.abierta) return `A esa hora no hay envíos. ${hours.join('. ')}.`
  if (hoy?.abierta && pedida.getTime() < ahora.getTime() - 60_000) return 'Esa hora ya pasó. Elige otra o déjala vacía.'
}

// El negocio completo: abierto si lo está alguna sucursal; si no, cuándo abre la primera.
export function general(ahora = new Date()): Estado | undefined {
  const [primera] = sucursales.flatMap((s) => estadoDe(s, ahora) ?? []).sort((a, b) => a.en - b.en)
  return primera?.abierta ? { ...primera, texto: 'Abierto ahora' } : primera
}

// La hora, al día aunque la página se quede abierta.
export function useAhora() {
  // Al escribir el HTML (previo.tsx) no hay "ahora": con una fecha inválida no se dice ni abierto ni cerrado.
  const [ahora, setAhora] = useState(() => new Date(typeof window === 'undefined' ? NaN : Date.now()))
  useEffect(() => { const t = setInterval(() => setAhora(new Date()), 60_000); return () => clearInterval(t) }, [])
  return ahora
}
