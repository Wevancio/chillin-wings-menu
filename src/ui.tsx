// Piezas de interfaz que comparten el menú, la vista de producto y el pedido.
import { useState, type CSSProperties, type ReactNode } from 'react'
import { fotoDe, type Item } from '@/menu'

const MXN = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 2 })
// $1,050 en vez de $1050: los totales del pedido pasan de mil fácilmente.
export const money = (p: Item['price']) => (p === '' ? 'En sucursal' : typeof p === 'number' ? `$${MXN.format(p)}` : `$${p}`)

// Retraso escalonado para la aparición de cada elemento (ver .reveal en index.css).
export const stagger = (i: number) => ({ '--i': i }) as CSSProperties

export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches

// La alarma de "te falta algo": cada parte marcada con data-falta se sacude y destella en rojo, el teléfono vibra y la
// primera queda a la vista con el cursor. Se repite en cada toque. Destella 2 veces por segundo: más de 3 puede provocar
// crisis a personas con epilepsia. Con movimiento reducido solo destella.
export function alarma(raiz: HTMLElement | null) {
  const huecos = [...(raiz?.querySelectorAll<HTMLElement>('[data-falta]') ?? [])]
  huecos[0]?.scrollIntoView({ block: 'center', behavior: reduced() ? 'auto' : 'smooth' })
  huecos[0]?.querySelector<HTMLElement>('input, select, textarea, button')?.focus({ preventScroll: true })
  if (huecos.length) navigator.vibrate?.([150, 80, 150, 80, 250])
  const apagado = { backgroundColor: 'rgb(215 20 26 / 0)', boxShadow: '0 0 0 0 rgb(215 20 26 / 0)' }
  for (const h of huecos) {
    h.animate([apagado, { backgroundColor: 'rgb(215 20 26 / 0.35)', boxShadow: '0 0 0 8px rgb(215 20 26 / 0.45)' }, apagado], { duration: 500, iterations: 3 })
    if (!reduced()) h.animate({ translate: ['0', '-10px', '10px', '-8px', '8px', '-4px', '0'] }, { duration: 500, iterations: 2, easing: 'ease-in-out' })
  }
}

export const PRESS = 'transition-[scale,background-color,color,box-shadow] duration-[120ms] ease-snap active:scale-[0.97] motion-reduce:active:scale-100'
export const FOCUS = 'outline-none focus-visible:ring-4 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-cocoa'

export const ICON = {
  eye: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6ZM2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z',
  close: 'M6 6l12 12M18 6 6 18',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  check: 'm5 12 5 5 9-10',
  alerta: 'M12 3 2 20h20L12 3ZM12 10v4M12 17h.01',
  prev: 'm15 6-6 6 6 6',
  next: 'm9 6 6 6-6 6',
  replay: 'M4 12a8 8 0 1 0 2.4-5.7M4 4v4h4',
  bag: 'M6 8h12l-1 12H7L6 8ZM9 8V6a3 3 0 0 1 6 0v2',
  home: 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1Z',
  ubicar: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6ZM12 2v3M12 19v3M2 12h3M19 12h3',
  phone: 'M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.4 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2Z',
  user: 'M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2M12 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z',
  users: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75',
  chat: 'M7.9 20A9 9 0 1 0 4 16.1L2 22Z',
  instagram: 'M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5ZM16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37ZM17.5 6.5h.01',
  facebook: 'M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3Z',
}

export function Svg({ d, className = 'size-4' }: { d: string; className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  )
}

// Abierto o cerrado, con un punto de color; el texto lo dice completo.
export function EstadoPill({ abierta, texto, className = 'bg-cocoa/[0.06]' }: { abierta: boolean; texto: string; className?: string }) {
  return (
    <span className={`inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-extrabold ${className}`}>
      <span aria-hidden="true" className={`size-2 rounded-full ${abierta ? 'bg-[#22c55e]' : 'bg-gold'}`} />
      {texto}
    </span>
  )
}

export function Price({ value, invert }: { value: Item['price']; invert?: boolean }) {
  return (
    <span className={`shrink-0 rounded-lg px-2.5 py-1 font-display text-lg font-extrabold leading-none tabular-nums ${invert ? 'bg-white text-ember' : 'bg-ember text-white'}`}>
      {money(value)}
    </span>
  )
}

// Foto de un producto: la de la hoja, completa y sin recortar; si no hay o no carga (en Drive es privada o se borró), src, la
// del sitio. falta: lo que va si no hay ninguna. alt vacío: el nombre ya va junto a ella.
export function Foto({ item, src = fotoDe(item.name), className = '', falta }: { item: Item; src?: string; className?: string; falta?: ReactNode }) {
  const [rota, setRota] = useState<string>()
  const hoja = item.foto !== rota && item.foto
  const url = hoja || src
  if (!url) return falta
  return <img src={url} alt="" loading="lazy" decoding="async" onError={() => hoja && setRota(hoja)} className={`object-contain ${className}`} />
}
