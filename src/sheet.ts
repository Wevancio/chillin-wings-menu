// El menú se edita en una hoja de Google publicada como CSV. Si la hoja no responde o
// viene mal, la página usa el menú guardado en menu.ts.
import { useEffect, useState } from 'react'
import * as saved from '@/menu'
import type { Item } from '@/menu'

// Archivo → Compartir → Publicar en la web → CSV. gid = la pestaña "Menú": así una pestaña nueva puesta antes
// no la reemplaza. Vacío = solo el menú guardado.
export const SHEET_CSV =
  'https://docs.google.com/spreadsheets/d/e/2PACX-1vTY9dYL0A96VR44AwcTQbmhuHMZCEjXJhrKNuSsF8UVIqN_ZSciDVFST5nue7DAMPLr-l-D4SfA8Spd/pub?gid=392974480&single=true&output=csv'

export type Menu = {
  paquetes: Item[]; wings: typeof saved.wings; boneless: typeof saved.boneless
  salsas: typeof saved.salsas; extras: Item[]; sides: Item[]; postres: Item[]; bebidas: Item[]
}

export const FALLBACK: Menu = {
  paquetes: saved.paquetes, wings: saved.wings, boneless: saved.boneless, salsas: saved.salsas,
  extras: saved.extras, sides: saved.sides, postres: saved.postres, bebidas: saved.bebidas,
}

// CSV con comillas, comas y saltos de línea dentro de una celda.
export function parseCSV(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = [], cell = '', quoted = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++ }
      else if (c === '"') quoted = false
      else cell += c
    } else if (c === '"') quoted = true
    else if (c === ',') { row.push(cell); cell = '' }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++
      row.push(cell); rows.push(row); row = []; cell = ''
    } else cell += c
  }
  if (cell || row.length) { row.push(cell); rows.push(row) }
  return rows
}

const fold = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').trim().toLowerCase()
// 90, "90 / 180" o con formato de moneda ("$1,050.00"), ya sin espacios ni comas.
const PRICE = /^\$?(\d+(?:\.\d+)?)(?:\/\$?(\d+(?:\.\d+)?))?$/

// Link de "Copiar vínculo" de una foto en Drive → la imagen a 800 px. Las insertadas en la hoja no sirven: Google no
// deja mostrarlas en otra página. Otro texto se ignora.
const fotoDrive = (s = '') => {
  const id = s.trim().match(/^https:\/\/drive\.google\.com\/file\/d\/([\w-]+)/)?.[1]
  return id && `https://lh3.googleusercontent.com/d/${id}=w800`
}

// Convierte las filas de la hoja en el menú. Las filas con datos inválidos se saltan;
// si no queda nada útil devuelve null y la página se queda con el menú guardado.
export function toMenu(rows: string[][]): Menu | null {
  const [head, ...body] = rows
  if (!head) return null
  const col = (name: string) => head.findIndex((h) => fold(h) === name)
  const [S, N, P, D, T, V, F] = ['seccion', 'nombre', 'precio', 'descripcion', 'etiqueta', 'visible', 'foto'].map(col)
  if (S < 0 || N < 0 || P < 0) return null

  const m: Menu = { paquetes: [], wings: [], boneless: [], salsas: [], extras: [], sides: [], postres: [], bebidas: [] }
  for (const r of body) {
    const sec = fold(r[S] ?? '') as keyof Menu
    const name = (r[N] ?? '').trim()
    const raw = (r[P] ?? '').trim()
    if (!name || !(sec in m) || (V >= 0 && fold(r[V] ?? '') === 'no')) continue

    if (sec === 'salsas') {
      const palette = saved.salsas.map((s) => s.color) // de más a menos picante, por posición
      m.salsas.push({ name, color: palette[Math.min(m.salsas.length, palette.length - 1)] })
      continue
    }
    const p = raw.replace(/[\s,]/g, '').match(PRICE)
    if (!p && raw) continue // precio vacío = "En sucursal"
    const price = !p ? '' : p[2] ? `${Number(p[1])} / ${Number(p[2])}` : Number(p[1])
    if (sec === 'wings' || sec === 'boneless') {
      const [size, unit = ''] = name.split(/\s+/)
      if (typeof price === 'number') m[sec].push({ size, unit, price })
      continue
    }
    const desc = D >= 0 ? r[D]?.trim() : ''
    const tag = T >= 0 ? r[T]?.trim() : ''
    const foto = fotoDrive(r[F])
    m[sec].push({ name, price, ...(desc && { desc }), ...(tag && { tag }), ...(foto && { foto }) })
  }
  if (!m.paquetes.length && !m.sides.length) return null
  // Sin salsas nadie podría pedir alitas (el pedido exige elegir una): se usan las guardadas.
  return m.salsas.length ? m : { ...m, salsas: saved.salsas }
}

// La última hoja buena se guarda en el teléfono: la siguiente visita abre con esos precios sin esperar la red.
const CACHE = 'chillin-menu-csv'
// Pone las jarras provisionales de menu.ts en las bebidas sin descripción: en cuanto la hoja diga su precio, manda la hoja.
const leer = (csv: string) => {
  const m = toMenu(parseCSV(csv))
  return m && { ...m, bebidas: m.bebidas.map((b) => ({ ...saved.bebidas.find((s) => s.name === b.name), ...b })) }
}
const guardada = () => {
  try { return leer(localStorage.getItem(CACHE) ?? '') } catch { return null }
}

export function useMenu(): Menu {
  const [menu, setMenu] = useState(() => guardada() ?? FALLBACK)
  useEffect(() => {
    if (!SHEET_CSV) return
    const ctrl = new AbortController()
    fetch(SHEET_CSV, { signal: ctrl.signal })
      .then((r) => (r.ok ? r.text() : Promise.reject(r.status)))
      .then((t) => { const m = leer(t); if (m) { setMenu(m); localStorage.setItem(CACHE, t) } })
      .catch(() => {}) // sin red o hoja caída: se queda el menú guardado
    return () => ctrl.abort()
  }, [])
  return menu
}
