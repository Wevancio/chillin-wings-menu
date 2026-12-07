// El menú se edita en una hoja de Google publicada como CSV. Si la hoja no responde o
// viene mal, la página usa el menú guardado en menu.ts.
import { useEffect, useState } from 'react'
import * as saved from '@/menu'
import type { Item } from '@/menu'

// Archivo → Compartir → Publicar en la web → CSV. Vacío = solo el menú guardado.
export const SHEET_CSV =
  'https://docs.google.com/spreadsheets/d/e/2PACX-1vTY9dYL0A96VR44AwcTQbmhuHMZCEjXJhrKNuSsF8UVIqN_ZSciDVFST5nue7DAMPLr-l-D4SfA8Spd/pub?output=csv'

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
const PRICE = /^\$?\s*(\d+)(\s*\/\s*\$?\s*\d+)?$/ // 90 o "90 / 180"

// Convierte las filas de la hoja en el menú. Las filas con datos inválidos se saltan;
// si no queda nada útil devuelve null y la página se queda con el menú guardado.
export function toMenu(rows: string[][]): Menu | null {
  const [head, ...body] = rows
  if (!head) return null
  const col = (name: string) => head.findIndex((h) => fold(h) === name)
  const [S, N, P, D, T, V] = ['seccion', 'nombre', 'precio', 'descripcion', 'etiqueta', 'visible'].map(col)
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
    const p = raw.match(PRICE)
    if (!p && raw) continue // precio vacío = "En sucursal"
    const price = !p ? '' : p[2] ? raw.replace(/\$/g, '').replace(/\s*\/\s*/, ' / ') : Number(p[1])
    if (sec === 'wings' || sec === 'boneless') {
      const [size, unit = ''] = name.split(/\s+/)
      if (typeof price === 'number') m[sec].push({ size, unit, price })
      continue
    }
    const desc = D >= 0 ? r[D]?.trim() : ''
    const tag = T >= 0 ? r[T]?.trim() : ''
    m[sec].push({ name, price, ...(desc && { desc }), ...(tag && { tag }) })
  }
  return m.paquetes.length || m.sides.length ? m : null
}

export function useMenu(): Menu {
  const [menu, setMenu] = useState(FALLBACK)
  useEffect(() => {
    if (!SHEET_CSV) return
    const ctrl = new AbortController()
    fetch(SHEET_CSV, { signal: ctrl.signal })
      .then((r) => (r.ok ? r.text() : Promise.reject(r.status)))
      .then((t) => { const m = toMenu(parseCSV(t)); if (m) setMenu(m) })
      .catch(() => {}) // sin red o hoja caída: se queda el menú guardado
    return () => ctrl.abort()
  }, [])
  return menu
}
