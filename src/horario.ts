// Si una sucursal está abierta ahora, leído de su horario escrito en menu.ts ("Lunes a jueves: 1:00 PM a 9:00 PM",
// "Viernes y sábado: …", "Lunes: cerrado"). La prueba revisa que todos los horarios tengan esa forma.
import { useEffect, useState } from 'react'
import { sucursales } from '@/menu'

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

// El negocio completo: abierto si lo está alguna sucursal; si no, cuándo abre la primera.
export function general(ahora = new Date()): Estado | undefined {
  const [primera] = sucursales.flatMap((s) => estado(s.hours, ahora) ?? []).sort((a, b) => a.en - b.en)
  return primera?.abierta ? { ...primera, texto: 'Abierto ahora' } : primera
}

// La hora, al día aunque la página se quede abierta.
export function useAhora() {
  const [ahora, setAhora] = useState(() => new Date())
  useEffect(() => { const t = setInterval(() => setAhora(new Date()), 60_000); return () => clearInterval(t) }, [])
  return ahora
}
