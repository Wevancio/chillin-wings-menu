// Pedido: carrito guardado en el teléfono. A domicilio se manda por WhatsApp al número principal, con la sucursal más
// cercana al cliente; para recoger, el cliente llama a su sucursal más cercana y dicta lo que armó aquí.
import { createContext, useContext, useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react'
import { HORARIO_DOMICILIO, comoLlegar, conTel, fmtKm, fmtTel, km, sucursales, views, WHATSAPP, type Item, type Punto, type Sucursal } from '@/menu'
import { cerrada, estado as horarioDe, estadoDe, revisaHora, useAhora } from '@/horario'
import { AvisoCorto } from '@/privacidad'
import type { Menu } from '@/sheet'
import { calleDe, donde, type UbicacionApi } from '@/ubicacion'
import { FOCUS, Foto, ICON, PRESS, Svg, alarma, money } from '@/ui'

export type Opcion = { label: string; price: number }
// tipo: natural o mineral, en las bebidas que se preparan con agua (conTipo).
// nota: lo que se pide distinto ("sin tocino, ranch aparte"); '' = así como viene; sin nota = no se le ha preguntado.
export type Linea = { id: string; name: string; opcion: string; price: number; qty: number; salsa: string; conSalsa: boolean; tipo?: string; nota?: string }
type Nueva = Omit<Linea, 'id' | 'qty'>

// "90 / 180" con desc "6 o 12 piezas" → dos opciones; un número → una sola,
// más la que anuncie la descripción ("½ orden $55", "3 × $70") y la jarra.
export function opciones(item: Item): Opcion[] {
  if (typeof item.price === 'number') {
    const media = item.desc?.match(/½\s*orden\s*\$(\d+)/i)
    const varias = item.desc?.match(/(\d+)\s*[×x]\s*\$(\d+)/i)
    return [
      { label: '', price: item.price },
      ...(media ? [{ label: '½ orden', price: Number(media[1]) }] : []),
      ...(varias ? [{ label: `${varias[1]} pzas`, price: Number(varias[2]) }] : []),
      ...(item.jarra ? [{ label: 'Jarra', price: item.jarra }] : []),
    ]
  }
  const precios = item.price.split('/').map((p) => Number(p.replace(/[^\d.]/g, ''))).filter((p) => p > 0)
  const piezas = item.desc?.match(/(\d+)\s*o\s*(\d+)/)
  return precios.map((price, i) => ({ label: piezas?.[i + 1] ? `${piezas[i + 1]} pzas` : `Opción ${i + 1}`, price }))
}

// Lleva salsa todo lo que tenga alitas o boneless, o lo diga en su descripción.
export const conSalsa = (texto: string) => /salsa|alitas|wings|boneless|panchas/i.test(texto)

// Se piden con agua natural o mineral, al mismo precio: las limonadas y el agua sola (no "Agua de…").
export const conTipo = (name: string) => /^(limonada|agua$)/i.test(name)
const TIPOS = ['Natural', 'Mineral']

// Lo que se baña en salsa se prepara al momento: hay que decir si va así como viene o con cambios. La salsa extra no.
export const pideCambios = (l: Pick<Linea, 'name' | 'conSalsa'>) => l.conSalsa && !/^salsa/i.test(l.name)

// Lo que falta indicar de un producto, en el orden en que se pregunta. Vale para agregarlo y para revisar el pedido:
// una salsa que ya no está en la hoja cuenta como no elegida.
export type Falta = 'tamano' | 'salsa' | 'tipo' | 'cambios'
export const faltan = (l: Pick<Linea, 'name' | 'conSalsa' | 'salsa' | 'tipo' | 'nota'>, salsas: Menu['salsas']): Falta[] => [
  ...(l.conSalsa && !salsas.some((x) => x.name === l.salsa) ? ['salsa' as const] : []),
  ...(conTipo(l.name) && !TIPOS.includes(l.tipo ?? '') ? ['tipo' as const] : []),
  ...(pideCambios(l) && l.nota === undefined ? ['cambios' as const] : []),
]
const ASI = 'así como viene'
const OTRO = 'otro cambio'
// Lo elegido en "¿Algún cambio?" como nota del pedido; undefined si no se ha contestado o falta escribir el otro cambio.
export function notaDe(cambios: string[], otro: string): string | undefined {
  if (!cambios.length || (cambios.includes(OTRO) && !otro.trim())) return
  return cambios.filter((c) => c !== ASI).map((c) => (c === OTRO ? otro.trim() : c)).join(', ')
}

// Tope por producto: un pedido más grande se arregla por teléfono.
export const MAX = 50
export const cantidad = (n: number) => (Number.isInteger(n) ? Math.min(MAX, Math.max(0, n)) : 0)

export const total = (lineas: Linea[]) => lineas.reduce((t, l) => t + l.price * l.qty, 0)
// Envío a domicilio: $20 fijos, a cualquier dirección (dic 2026). Para recoger no se cobra.
export const ENVIO = 20

// Pedido mínimo para llevarlo lejos (lo pidió el restaurante, dic 2026); se cuenta sin el envío, que se cobra siempre.
// LEJOS: km en línea recta desde la sucursal más cercana que hace envíos. Son unos 4 km y 7 minutos de ida por calle, y
// adentro queda cerca del 70% de las calles de Nogales (medido en dic 2026 con OpenStreetMap).
export const MINIMO = 250
export const LEJOS = 3
// Lo que le falta al pedido para llegar al mínimo; 0 si alcanza, queda cerca o no se sabe a qué distancia está.
export const faltaMinimo = (subtotal: number, distancia?: number) =>
  distancia !== undefined && distancia > LEJOS ? Math.max(0, MINIMO - subtotal) : 0

// Una dirección sin número de casa no se encuentra. "5 de Mayo" es una calle, no un número; "s/n" sí vale.
export const conNumero = (t: string) => /\d|\bs\/n\b|sin n[uú]mero/i.test(t.replace(/\b\d+\s+de\s/gi, ''))

// Precio actual en el menú de una línea del pedido; undefined si ya no se vende o quedó "En sucursal".
export function precioDe(menu: Menu, l: Pick<Linea, 'name' | 'opcion'>): number | undefined {
  const tamanos = l.name === 'Wings' ? menu.wings : l.name === 'Boneless' ? menu.boneless : null
  if (tamanos) return tamanos.find((t) => `${t.size} ${t.unit}` === l.opcion)?.price
  const it = [...menu.paquetes, ...menu.extras, ...menu.sides, ...menu.postres, ...menu.bebidas].find((x) => x.name === l.name)
  return it && opciones(it).find((o) => o.label === l.opcion)?.price
}

// Lo que cuestan n piezas sueltas con los tamaños que se venden, lo más barato que se pueda; Infinity si no salen justas.
function suelto(n: number, tamanos: [number, number][]) {
  const c = [0]
  for (let i = 1; i <= n; i++) c[i] = Math.min(Infinity, ...tamanos.map(([t, precio]) => (c[i - t] ?? Infinity) + precio))
  return c[n]
}

// Cuánto se ahorra con un paquete contra pedir lo mismo suelto, con los precios de la hoja. 0 si algo de su
// descripción no se vende suelto en esa cantidad (4 aros, papas sazonadas): solo se anuncia un ahorro exacto.
export function ahorro(menu: Menu, p: Item): number {
  if (typeof p.price !== 'number') return 0
  const side = (name: string) => {
    const it = menu.sides.find((x) => x.name === name)
    return it ? opciones(it).map((o): [number, number] => [parseInt(o.label) || 1, o.price]) : []
  }
  const partes: [RegExp, [number, number][]][] = [
    [/(\d+)\s*alitas/i, menu.wings.map((w) => [Number(w.size), w.price])],
    [/(\d+)\s*gr?\.?\s*(?:de\s+)?boneless/i, menu.boneless.map((b) => [Number(b.size), b.price])],
    [/(\d+)\s*aros(?: de cebolla)?/i, side('Aros de cebolla')],
    [/(\d+)\s*dedos(?: de queso)?/i, side('Dedos de queso')],
    [/orden de papas/i, side('Orden de papas').slice(0, 1)],
  ]
  let resto = p.desc ?? ''
  let costo = 0
  for (const [re, tamanos] of partes) {
    const m = resto.match(re)
    if (!m) continue
    costo += suelto(Number(m[1] ?? 1), tamanos)
    resto = resto.replace(m[0], '')
  }
  if (!Number.isFinite(costo) || resto.replace(/[\s,.]|\by\b/g, '')) return 0
  return Math.max(0, costo - p.price)
}

// "1 × Wings 6 pzas (salsa BBQ, sin apio): $115"
const linea = (l: Linea) => {
  const extra = [l.salsa && `salsa ${l.salsa}`, l.tipo?.toLowerCase(), l.nota?.trim()].filter(Boolean).join(', ')
  return `${l.qty} × ${l.name}${l.opcion ? ` ${l.opcion}` : ''}${extra ? ` (${extra})` : ''}: ${money(l.price * l.qty)}`
}

// Mensaje de WhatsApp de un pedido a domicilio (los de recoger se piden por teléfono a la sucursal).
// ubicacion: el GPS del cliente, para que el repartidor abra Google Maps y llegue directo.
// sucursal: la más cercana, si se sabe; no hace falta para pedir. distancia: en km, para que el restaurante la confirme.
export type Datos = { direccion: string; sucursal?: string; distancia?: number; nombre: string; hora: string; notas: string; ubicacion?: Punto }
export function mensaje(lineas: Linea[], d: Datos) {
  return [
    '¡Hola, Chillin Wings! Quiero pedir a domicilio:',
    '',
    ...lineas.map((l) => `• ${linea(l)}`),
    '',
    `Envío a domicilio: ${money(ENVIO)}`,
    `Total: ${money(total(lineas) + ENVIO)}`,
    `Entregar en: ${d.direccion}`,
    ...(d.ubicacion ? [`Ubicación: ${comoLlegar(d.ubicacion)}`] : []),
    ...(d.sucursal ? [`Sucursal más cercana: ${d.sucursal}`] : []),
    ...(d.distancia !== undefined ? [`Distancia: ${fmtKm(d.distancia)} en línea recta`]
      : total(lineas) < MINIMO ? [`Distancia: sin confirmar (a más de ${LEJOS} km el mínimo es de ${money(MINIMO)})`] : []),
    `Nombre: ${d.nombre}`,
    `Hora: ${d.hora || 'Lo antes posible'}`,
    ...(d.notas.trim() ? [`Notas: ${d.notas.trim()}`] : []),
  ].join('\n')
}

const GUARDADO = 'chillin-pedido'
function cargar(): Linea[] {
  try {
    const v = JSON.parse(localStorage.getItem(GUARDADO) ?? '[]')
    return Array.isArray(v) ? v.filter((l) => l && typeof l.id === 'string' && typeof l.name === 'string' && l.price >= 0 && typeof l.price === 'number' && cantidad(l.qty) > 0).map((l) => ({ ...l, qty: cantidad(l.qty) })) : []
  } catch {
    return [] // dato dañado: se empieza un pedido nuevo
  }
}

// Nombre y dirección del último pedido a domicilio: se quedan en este teléfono para no volver a escribirlos.
const CLIENTE = 'chillin-cliente'
function cliente(): { nombre: string; direccion: string } {
  try {
    const v = JSON.parse(localStorage.getItem(CLIENTE) ?? '{}')
    return { nombre: typeof v?.nombre === 'string' ? v.nombre : '', direccion: typeof v?.direccion === 'string' ? v.direccion : '' }
  } catch {
    return { nombre: '', direccion: '' }
  }
}

type Cart = {
  lineas: Linea[]
  salsas: Menu['salsas']
  agregar: (l: Nueva, qty?: number) => void
  pedir: (l: Nueva, hecho?: () => void) => void // si hay algo que elegir (salsa, natural o mineral, cambios), lo pregunta antes de agregar
  cambiar: (id: string, c: Partial<Pick<Linea, 'qty' | 'salsa' | 'tipo' | 'nota'>>) => void
  vaciar: () => void
  abrir: () => void
}
const CartCtx = createContext<Cart | null>(null)
export function useCart() {
  const c = useContext(CartCtx)
  if (!c) throw new Error('useCart fuera de CartProvider')
  return c
}

const mismo = (n: Nueva) => (l: Linea) => l.name === n.name && l.opcion === n.opcion && l.salsa === n.salsa && l.tipo === n.tipo && (l.nota ?? '') === (n.nota ?? '')

export function CartProvider({ menu, ubicacion, children }: { menu: Menu; ubicacion: UbicacionApi; children: ReactNode }) {
  const [guardadas, setLineas] = useState(cargar)
  const [aviso, setAviso] = useState('')
  const [pide, setPide] = useState<{ nueva: Nueva; hecho?: () => void } | null>(null)
  const sheet = useRef<HTMLDialogElement>(null)
  const elegir = useRef<HTMLDialogElement>(null)
  useEffect(() => { localStorage.setItem(GUARDADO, JSON.stringify(guardadas)) }, [guardadas])
  // El precio sale del menú de hoy: un pedido guardado antes de un cambio en la hoja no se queda con el viejo.
  const lineas = useMemo(
    () => guardadas.map((l) => { const p = precioDe(menu, l); return p === undefined || p === l.price ? l : { ...l, price: p } }),
    [guardadas, menu],
  )

  const cart: Cart = {
    lineas,
    salsas: menu.salsas,
    agregar: (n, qty = 1) => {
      setLineas((ls) => {
        const igual = ls.find(mismo(n))
        return igual ? ls.map((l) => (l === igual ? { ...l, qty: cantidad(l.qty + qty) } : l)) : [...ls, { ...n, qty: cantidad(qty), id: crypto.randomUUID() }]
      })
      // Lleva la cantidad para que el lector de pantalla lo anuncie también al agregar otro igual.
      const ya = lineas.find(mismo(n))?.qty ?? 0
      setAviso(`Agregaste ${n.name}${n.opcion ? ` ${n.opcion}` : ''}${n.salsa ? ` (salsa ${n.salsa})` : ''}${n.tipo ? ` ${n.tipo}` : ''}${n.nota ? `, ${n.nota}` : ''}. Llevas ${cantidad(ya + qty)} en tu pedido.`)
    },
    pedir: (nueva, hecho) => {
      if (faltan(nueva, menu.salsas).length) { setPide({ nueva, hecho }); elegir.current?.showModal() } else { cart.agregar(nueva); hecho?.() }
    },
    cambiar: (id, c) => setLineas((ls) => ls.map((l) => (l.id === id ? { ...l, ...c, qty: cantidad(c.qty ?? l.qty) } : l)).filter((l) => l.qty > 0)),
    vaciar: () => setLineas([]),
    abrir: () => sheet.current?.showModal(),
  }

  return (
    <CartCtx.Provider value={cart}>
      {children}
      <p aria-live="polite" className="sr-only">{aviso}</p>
      <CartBar />
      <CartSheet ref={sheet} menu={menu} ubicacion={ubicacion} />
      <dialog
        ref={elegir}
        aria-labelledby="elige"
        onClose={() => setPide(null)}
        onClick={(e) => e.target === e.currentTarget && elegir.current?.close()}
        className="product-view m-0 mt-auto w-full max-w-none rounded-t-[2rem] bg-white p-0 font-display text-cocoa shadow-2xl sm:m-auto sm:max-w-md sm:rounded-[2rem]"
      >
        {pide && <Completar nueva={pide.nueva} hecho={pide.hecho} cerrar={() => elegir.current?.close()} />}
      </dialog>
    </CartCtx.Provider>
  )
}

// Una pregunta del producto: círculo vacío, palomita al contestarla y, si se intentó agregar sin ella, en rojo con lo que
// falta. data-falta es lo que busca la alarma.
export function Pregunta({ titulo, error, falta, intento, children }: { titulo: string; error: string; falta: boolean; intento: boolean; children: ReactNode }) {
  const id = useId()
  const mal = falta && intento
  return (
    <div role="group" aria-labelledby={id} data-falta={falta || undefined} className={`-mx-3 rounded-2xl p-3 ring-2 ring-inset ${mal ? 'bg-ember/[0.07] ring-ember' : 'ring-transparent'}`}>
      <p id={id} className={`mb-2 flex items-center gap-2 text-sm font-extrabold uppercase ${mal ? 'text-ember' : ''}`}>
        <span aria-hidden="true" className={`grid size-6 shrink-0 place-items-center rounded-full ${mal ? 'bg-ember text-white' : falta ? 'ring-2 ring-inset ring-cocoa/25' : 'bg-[#15803d] text-white'}`}>
          {(mal || !falta) && <Svg d={mal ? ICON.alerta : ICON.check} className="size-3.5" />}
        </span>
        {mal ? error : titulo}
      </p>
      {children}
    </div>
  )
}

const CHIP = `min-h-11 rounded-full px-3 text-xs font-extrabold uppercase ${PRESS} ${FOCUS}`
const chip = (puesto: boolean) => `${CHIP} ${puesto ? 'bg-cocoa text-white' : 'bg-paper hover:bg-cocoa/[0.06]'}`

// Lo que el cliente va eligiendo de un producto antes de agregarlo. validar suena la alarma si falta algo y dice si ya se
// puede agregar. raiz: donde están las preguntas. sinTamano: hay varios tamaños y no ha elegido.
export function useEleccion(producto: Pick<Linea, 'name' | 'conSalsa'>, sinTamano = false) {
  const { salsas } = useCart()
  const [salsa, setSalsa] = useState('')
  const [tipo, setTipo] = useState('')
  const [cambios, setCambios] = useState<string[]>([])
  const [otro, setOtro] = useState('')
  const [intento, setIntento] = useState(false)
  const raiz = useRef<HTMLDivElement>(null)
  const eleccion = { salsa, tipo: tipo || undefined, nota: notaDe(cambios, otro) }
  const falta: Falta[] = [...(sinTamano ? ['tamano' as const] : []), ...faltan({ ...producto, ...eleccion }, salsas)]
  const validar = () => {
    setIntento(falta.length > 0)
    if (falta.length) alarma(raiz.current)
    return !falta.length
  }
  return { producto, eleccion, falta, intento, raiz, validar, salsa, setSalsa, tipo, setTipo, cambios, setCambios, otro, setOtro }
}
type Eleccion = ReturnType<typeof useEleccion>

export function Preguntas({ e }: { e: Eleccion }) {
  const { name } = e.producto
  // "Así como viene" y los cambios se excluyen; los cambios se pueden juntar.
  const alternar = (x: string) => e.setCambios((c) => (c.includes(x) ? c.filter((y) => y !== x) : x === ASI ? [ASI] : [...c.filter((y) => y !== ASI), x]))
  const conOtro = e.cambios.includes(OTRO)
  return (
    <>
      {e.producto.conSalsa && (
        <Pregunta titulo="Elige tu salsa" error="¡Falta tu salsa!" falta={e.falta.includes('salsa')} intento={e.intento}>
          <SalsaChips value={e.salsa} onPick={e.setSalsa} />
        </Pregunta>
      )}
      {conTipo(name) && (
        <Pregunta titulo="¿Natural o mineral?" error="¡Falta elegir natural o mineral!" falta={e.falta.includes('tipo')} intento={e.intento}>
          <div className="grid grid-cols-2 gap-2">
            {TIPOS.map((x) => <button key={x} type="button" aria-pressed={e.tipo === x} onClick={() => e.setTipo(x)} className={`${chip(e.tipo === x)} min-h-14 text-base`}>{x}</button>)}
          </div>
        </Pregunta>
      )}
      {pideCambios(e.producto) && (
        <Pregunta titulo="¿Le cambiamos algo?" error={conOtro ? '¡Falta escribir tu cambio!' : '¡Falta decir si lleva cambios!'} falta={e.falta.includes('cambios')} intento={e.intento}>
          <div className="flex flex-wrap gap-1.5">
            {[ASI, ...(views[name]?.cambios ?? []), OTRO].map((x) => (
              <button key={x} type="button" aria-pressed={e.cambios.includes(x)} onClick={() => alternar(x)} className={chip(e.cambios.includes(x))}>{x}</button>
            ))}
          </div>
          {conOtro && (
            <input value={e.otro} onChange={(ev) => e.setOtro(ev.target.value)} maxLength={80} aria-label="¿Qué cambio quieres?" className={`${CAMPO} mt-2`} placeholder="Ej. sin apio, mitad BBQ y mitad mango" />
          )}
        </Pregunta>
      )}
    </>
  )
}

const FALTA: Record<Falta, string> = { tamano: 'elegir el tamaño', salsa: 'elegir tu salsa', tipo: 'elegir natural o mineral', cambios: 'decir si lleva cambios' }
const LISTA = new Intl.ListFormat('es', { type: 'conjunction' })
// Junto al botón de agregar, por si lo que falta quedó arriba y no se ve.
export function AvisoFalta({ e }: { e: Eleccion }) {
  const mal = e.intento && e.falta.length > 0
  return (
    <p role="alert" className={mal ? 'mb-2 flex items-center justify-center gap-2 text-center text-sm font-extrabold text-ember' : 'sr-only'}>
      {mal && <><Svg d={ICON.alerta} className="size-5 shrink-0" />Te falta {LISTA.format(e.falta.map((f) => FALTA[f]))}.</>}
    </p>
  )
}

// La ventana que completa un producto agregado desde la lista: no entra al pedido hasta contestar todo.
function Completar({ nueva, hecho, cerrar }: { nueva: Nueva; hecho?: () => void; cerrar: () => void }) {
  const { agregar } = useCart()
  const e = useEleccion(nueva)
  return (
    <div className="flex max-h-[85dvh] flex-col">
      <header className="flex items-start gap-3 p-5 pb-3">
        <div className="flex-1">
          <h2 id="elige" className="text-2xl font-black uppercase leading-tight">{nueva.name}{nueva.opcion && ` ${nueva.opcion}`}</h2>
          <p className="mt-1 text-sm font-semibold text-cocoa/70">Dinos cómo lo quieres</p>
        </div>
        <button type="button" onClick={cerrar} aria-label="Cerrar sin agregar" className={`grid size-11 shrink-0 place-items-center rounded-full bg-cocoa/[0.06] hover:bg-cocoa/10 ${PRESS} ${FOCUS}`}>
          <Svg d={ICON.close} className="size-5" />
        </button>
      </header>
      <div ref={e.raiz} className="grid flex-1 gap-2 overflow-y-auto px-5 pb-4 pt-1"><Preguntas e={e} /></div>
      <footer className="border-t border-cocoa/10 px-5 pb-6 pt-3">
        <AvisoFalta e={e} />
        <button type="button" onClick={() => { if (e.validar()) { agregar({ ...nueva, ...e.eleccion }); hecho?.(); cerrar() } }} className={`${BOTON} bg-ember hover:bg-flame`}>
          <Svg d={ICON.plus} />
          Agregar · {money(nueva.price)}
        </button>
      </footer>
    </div>
  )
}

// Las salsas de más a menos picante. value: la elegida ('' = ninguna).
function SalsaChips({ value, onPick }: { value: string; onPick: (salsa: string) => void }) {
  const { salsas } = useCart()
  return (
    <>
      <p className="mb-2 text-xs font-semibold text-cocoa/70">De la más picante a la más suave</p>
      <div className="flex flex-wrap gap-1.5">
        {/* El color va en un punto: el texto queda legible sobre cualquier salsa */}
        {salsas.map((x) => (
          <button key={x.name} type="button" aria-pressed={value === x.name} onClick={() => onPick(x.name)}
            className={`inline-flex min-h-11 items-center gap-2 rounded-full px-3 text-xs font-extrabold uppercase ${PRESS} ${FOCUS} ${value === x.name ? 'bg-cocoa text-white' : 'bg-paper hover:bg-cocoa/[0.06]'}`}>
            <span aria-hidden="true" className="size-3 shrink-0 rounded-full ring-1 ring-black/10" style={{ backgroundColor: x.color }} />
            {x.name}
          </button>
        ))}
      </div>
    </>
  )
}

// "+ Agregar": suma una pieza al pedido y confirma con una palomita. Si hay algo que elegir, primero lo pregunta.
export function AddButton({ name, opcion, salsa = false, light, compact }: { name: string; opcion: Opcion; salsa?: boolean; light?: boolean; compact?: boolean }) {
  const { pedir } = useCart()
  const [ok, setOk] = useState(false)
  useEffect(() => { if (!ok) return; const t = setTimeout(() => setOk(false), 1200); return () => clearTimeout(t) }, [ok])
  const nueva = { name, opcion: opcion.label, price: opcion.price, salsa: '', conSalsa: salsa }
  const label = opcion.label ? `${opcion.label} · ${money(opcion.price)}` : 'Agregar'
  return (
    <button
      type="button"
      onClick={() => pedir(nueva, () => setOk(true))}
      aria-label={`Agregar ${name}${opcion.label ? ` ${opcion.label}` : ''} al pedido`}
      className={`inline-flex min-h-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-full text-sm font-extrabold uppercase ${compact ? 'size-11 shrink-0' : 'px-4'} ${PRESS} ${FOCUS} ${
        ok ? 'bg-cocoa text-white' : light ? 'bg-white text-ember hover:bg-paper' : 'bg-ember text-white hover:bg-flame'
      }`}
    >
      <Svg d={ok ? ICON.check : ICON.plus} />
      {!compact && (ok ? 'Agregado' : label)}
    </button>
  )
}

const verPaquetes = () => document.getElementById('paquetes')?.scrollIntoView()

// Lleva a los paquetes; si ya hay algo en el pedido, lo abre.
export function PedirButton({ className }: { className: string }) {
  const { lineas, abrir } = useCart()
  return <button type="button" onClick={lineas.length ? abrir : verPaquetes} className={className}>Haz tu pedido</button>
}

function CartBar() {
  const { lineas, abrir } = useCart()
  const n = lineas.reduce((t, l) => t + l.qty, 0)
  if (!n) return null
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-30 flex justify-center px-4">
      <button
        type="button"
        onClick={abrir}
        className={`cart-bar pointer-events-auto flex min-h-14 w-full max-w-md items-center gap-3 rounded-full bg-cocoa py-2 pl-3 pr-6 text-white shadow-2xl shadow-cocoa/40 hover:bg-cocoa/95 ${PRESS} ${FOCUS}`}
      >
        <span key={n} className="bump grid size-10 place-items-center rounded-full bg-ember text-base font-black tabular-nums">{n}</span>
        <span className="flex-1 text-left font-extrabold uppercase">Ver mi pedido</span>
        <span className="font-black tabular-nums">{money(total(lineas))}</span>
      </button>
    </div>
  )
}

// Para completar el pedido con un toque: bebidas, postres y ranch o queso. Va fija arriba del total para que se vea
// aunque el pedido sea largo, y nada cambia de lugar al agregar: así se pueden tocar varias seguidas.
function Sugerencias({ menu }: { menu: Menu }) {
  const { lineas, pedir } = useCart()
  const items = [...menu.bebidas, ...menu.postres, ...menu.extras.filter((e) => !conSalsa(e.name))].filter((x) => opciones(x).length)
  if (!items.length) return null
  return (
    <div className="-mx-5 mb-3 border-b border-cocoa/10 pb-3 [@media(max-height:600px)]:hidden">
      <h3 id="sugerencias" className="px-5 text-sm font-extrabold uppercase">¿Algo de tomar o un postre?</h3>
      <ul aria-labelledby="sugerencias" className="mt-2 flex gap-2 overflow-x-auto px-5 py-1 [scrollbar-width:none]">
        {items.map((x) => {
          const [o] = opciones(x)
          const n = lineas.reduce((t, l) => t + (l.name === x.name && l.opcion === o.label ? l.qty : 0), 0)
          return (
            <li key={x.name} className="shrink-0">
              <button
                type="button"
                onClick={() => pedir({ name: x.name, opcion: o.label, price: o.price, salsa: '', conSalsa: false })}
                aria-label={`Agregar ${x.name}, ${money(o.price)}${n ? `. Llevas ${n}` : ''}`}
                className={`flex min-h-14 items-center gap-2 rounded-2xl bg-paper py-1 pl-1.5 pr-3 text-left hover:bg-cocoa/[0.08] ${PRESS} ${FOCUS}`}
              >
                <Foto item={x} className="size-11 rounded-xl" />
                <span className="text-xs font-extrabold leading-tight">{x.name}<span className="block text-sm tabular-nums text-ember">{money(o.price)}</span></span>
                <span className={`grid size-7 shrink-0 place-items-center rounded-full text-xs font-black tabular-nums text-white ${n ? 'bg-cocoa' : 'bg-ember'}`}>{n || <Svg d={ICON.plus} />}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

const CAMPO = 'min-h-12 w-full rounded-2xl bg-paper px-4 text-base font-semibold text-cocoa ring-1 ring-cocoa/10 placeholder:text-cocoa/70 outline-none focus-visible:ring-4 focus-visible:ring-gold'

const ETIQUETA = 'mb-1 block text-xs font-bold uppercase text-cocoa/60'
const BOTON = `flex min-h-14 w-full items-center justify-center gap-2 rounded-full px-4 text-center text-lg font-extrabold uppercase leading-tight text-white ${PRESS} ${FOCUS}`
const MODOS = [
  ['domicilio', 'A domicilio', ICON.home, 'Mandas tu pedido por WhatsApp y te lo llevamos.'],
  ['recoger', 'Para recoger', ICON.bag, 'Llamas a tu sucursal, dictas tu pedido y pasas por él.'],
] as const

function CartSheet({ ref, menu, ubicacion }: { ref: React.RefObject<HTMLDialogElement | null>; menu: Menu; ubicacion: UbicacionApi }) {
  const { lineas, salsas, cambiar, vaciar } = useCart()
  const { yo, ubicar, porDireccion } = ubicacion
  const [paso, setPaso] = useState<1 | 2 | 'enviado'>(1)
  const [modo, setModo] = useState<(typeof MODOS)[number][0]>('domicilio')
  const [direccion, setDireccion] = useState(() => cliente().direccion)
  const [calle, setCalle] = useState<string | null>(null) // la que se puso con el GPS; '' = el mapa no la encontró
  const [buscada, setBuscada] = useState('') // la última dirección que se buscó en el mapa
  const [elegida, setElegida] = useState('') // sucursal que el cliente eligió a mano; vacía = la más cercana
  const [nombre, setNombre] = useState(() => cliente().nombre)
  const [hora, setHora] = useState('')
  const [notas, setNotas] = useState('')
  const [intento, setIntento] = useState(false) // ya tocó enviar con algo pendiente: ahora sí se le dice qué falta
  const [destino, setDestino] = useState<{ t: string; punto: (Punto & { lugar: string }) | null } | null>(null) // dónde quedó en el mapa la dirección t
  const [aqui, setAqui] = useState('') // la dirección en la que el cliente dijo estar parado
  const ultima = useRef('')
  // Al agregar ya se pregunta todo: esto solo pasa con pedidos guardados antes, o si la hoja quitó el producto o la salsa.
  const agotado = (l: Linea) => precioDe(menu, l) === undefined
  const incompletas = lineas.filter((l) => agotado(l) || faltan(l, salsas).length).length
  const close = () => ref.current?.close()
  const irMenu = () => { close(); verPaquetes() }

  const domicilio = modo === 'domicilio'
  const envio = paso === 2 && domicilio ? ENVIO : 0 // en el paso 1 aún no se elige cómo, así que ahí va el subtotal
  const ahora = useAhora()
  const dir = direccion.trim()
  const gps = donde(yo)
  // El GPS vale como lugar de entrega solo si el cliente lo usó para la dirección y no la cambió por otra: si no, llevaría
  // al repartidor a donde estaba el cliente al pedir. calle '' = no se halló la calle, pero el GPS sí sirve.
  const pin = gps?.de === 'gps' && ((aqui && aqui === dir) || (calle !== null && dir.startsWith(calle))) ? gps : undefined
  const hallada = destino?.t === dir ? destino.punto : null
  const entrega = pin ?? (hallada && { ...hallada, de: 'direccion' as const })
  const p = domicilio ? entrega ?? gps : gps
  // Para recoger se llama a la sucursal, así que solo cuentan las que tienen teléfono; a domicilio, las que hacen envíos.
  // De la más cercana a la más lejana.
  const lista: Sucursal[] = (domicilio ? sucursales.filter((b) => !b.soloRecoger) : conTel).filter((b) => !cerrada(b, ahora))
  const orden = p ? [...lista].sort((a, b) => km(p, a) - km(p, b)) : lista
  const s = lista.find((b) => b.name === elegida) ?? (p ? orden[0] : undefined)

  // La distancia de la entrega decide si hay pedido mínimo. Si el mapa no halla la dirección no se detiene el pedido: el
  // mensaje avisa que la distancia está sin confirmar.
  const distancia = domicilio && entrega ? Math.min(...lista.map((b) => km(entrega, b))) : undefined
  const pesos = faltaMinimo(total(lineas), distancia)
  const midiendo = domicilio && total(lineas) < MINIMO && !pin && destino?.t !== dir

  // La dirección escrita se busca en el mapa al terminar de escribirla, y solo si el GPS no la da ya (es más exacto).
  const buscar = () => {
    if (dir.length < 4 || dir === buscada || (domicilio ? pin : gps?.de === 'gps')) return
    setBuscada(dir)
    ultima.current = dir
    porDireccion(dir).then((punto) => { if (ultima.current === dir) setDestino({ t: dir, punto }) })
  }
  // Al llegar a este paso, o al cambiar a domicilio, la dirección guardada también se busca.
  const alLlegar = useRef(buscar)
  useEffect(() => { alLlegar.current = buscar })
  useEffect(() => { if (paso === 2) alLlegar.current() }, [paso, domicilio])
  // A domicilio, "Usar mi ubicación" también escribe la calle donde estás; el número y la colonia los pone el cliente.
  const llenar = async () => {
    const punto = gps?.de === 'gps' ? gps : await ubicar()
    if (!punto) return
    const c = await calleDe(punto).catch(() => '')
    // Con la dirección guardada y sin calle que comparar no se sabe si está en su casa: null = sin link del mapa.
    setCalle(c || (direccion.trim() && direccion === cliente().direccion ? null : ''))
    if (c) setDireccion((d) => (d.trim() ? d : `${c} `))
  }
  const estado =
    yo === 'buscando' ? 'Buscando tu sucursal más cercana…'
    : yo === 'negada' ? domicilio ? 'No pudimos usar tu ubicación. Escribe tu dirección.' : 'No pudimos usar tu ubicación. Escribe tu colonia o elige tu sucursal.'
    : yo === 'no-encontrada' ? domicilio ? 'No encontramos esa dirección en el mapa, pero puedes enviar tu pedido así.' : 'No encontramos esa dirección en el mapa. Elige tu sucursal más cercana.'
    : domicilio && calle && direccion.trim() === calle ? 'Pusimos la calle donde estás (mapa © OpenStreetMap). Revisa que sea la tuya.'
    : domicilio && calle === '' && !direccion.trim() ? 'No encontramos tu calle en el mapa. Escríbela, por favor.'
    : p?.de === 'gps' ? 'Usamos tu ubicación actual para elegir tu sucursal más cercana.'
    : p ? `Encontramos tu dirección${p.lugar ? ` cerca de ${p.lugar}` : ''} (mapa © OpenStreetMap).`
    : domicilio ? 'Con tu ubicación llenamos tu calle y te decimos cuál es tu sucursal más cercana.'
    : 'Con tu ubicación o tu dirección te decimos cuál es tu sucursal más cercana.'
  // Lo primero que falta: el campo (su name) y cómo se le dice. A domicilio la sucursal no hace falta: todo llega al
  // mismo WhatsApp.
  const horaMal = domicilio ? revisaHora(hora, HORARIO_DOMICILIO, ahora) : undefined
  const falta =
    incompletas ? ['pedido', 'Falta completar un producto de tu pedido.']
    : domicilio && !dir ? ['direccion', 'Escribe la dirección de entrega.']
    : domicilio && (dir === calle || dir.length < 4 || !conNumero(dir)) ? ['direccion', 'Agrega tu número de casa y colonia (o s/n si no tiene).']
    : midiendo ? ['direccion', 'Estamos viendo a qué distancia queda tu dirección. Intenta en unos segundos.']
    : pesos ? ['minimo', `Te faltan ${money(pesos)} para el pedido mínimo a tu dirección.`]
    : domicilio && !/\p{L}{2}/u.test(nombre) ? ['nombre', 'Escribe tu nombre para enviar el pedido.']
    : horaMal ? ['hora', horaMal]
    : !domicilio && !s ? ['sucursal', yo === 'buscando' ? 'Buscando tu sucursal más cercana…' : 'Elige la sucursal donde recoges.']
    : null
  // A domicilio cuenta el horario de envíos; para recoger, el de la sucursal que contesta el teléfono.
  const horario = domicilio ? horarioDe(HORARIO_DOMICILIO, ahora) : s && estadoDe(s, ahora)
  // Para la alarma: el campo que falta lleva data-falta y, después del primer intento, se queda en rojo.
  const hueco = (campo: string) => (falta?.[0] === campo ? { 'data-falta': true } : {})
  const rojo = (campo: string) => (intento && falta?.[0] === campo ? 'ring-2 ring-ember' : '')
  const href = falta ? ''
    : domicilio ? `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(mensaje(lineas, { direccion: dir, sucursal: s?.name, distancia, nombre: nombre.trim(), hora, notas, ubicacion: pin }))}`
    : `tel:+${s?.tel}`

  const enviado = () => {
    setIntento(false)
    setPaso('enviado')
    if (domicilio) localStorage.setItem(CLIENTE, JSON.stringify({ nombre: nombre.trim(), direccion: dir }))
  }
  const boton = `${BOTON} ${domicilio ? 'bg-[#15803d] hover:bg-[#166534]' : 'bg-ember hover:bg-flame'}`
  const accion = domicilio ? 'Enviar por WhatsApp' : (
    <>
      <Svg d={ICON.phone} className="size-6 shrink-0" />
      <span className="text-left leading-none"><span className="block text-xs font-bold text-white/80">Llamar para pedir a</span>{s?.name ?? 'tu sucursal'}</span>
    </>
  )

  return (
    <dialog
      ref={ref}
      aria-label="Tu pedido"
      onClick={(e) => e.target === e.currentTarget && close()}
      onClose={() => paso === 'enviado' && setPaso(1)}
      className="product-view m-0 ml-auto h-dvh max-h-none w-full max-w-md bg-paper p-0 font-display text-cocoa shadow-2xl sm:rounded-l-[2rem]"
    >
      <div className="flex h-full flex-col">
        <header className="flex items-center gap-3 border-b border-cocoa/10 px-5 py-4">
          {paso === 2 && (
            <button type="button" onClick={() => setPaso(1)} aria-label="Volver a tu pedido" className={`grid size-11 place-items-center rounded-full hover:bg-cocoa/[0.06] ${PRESS} ${FOCUS}`}>
              <Svg d={ICON.prev} className="size-5" />
            </button>
          )}
          <div className="flex-1">
            <p className="font-script text-2xl leading-none text-ember">{paso === 1 ? 'tu antojo' : domicilio ? 'te lo llevamos' : 'pasa por él'}</p>
            <h2 className="text-2xl font-black uppercase leading-tight">{paso === 2 ? '¿Cómo lo quieres?' : 'Tu pedido'}</h2>
          </div>
          <button type="button" onClick={close} aria-label="Cerrar" className={`grid size-11 place-items-center rounded-full bg-cocoa/[0.06] hover:bg-cocoa/10 ${PRESS} ${FOCUS}`}>
            <Svg d={ICON.close} className="size-5" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {paso === 'enviado' ? (
            <div className="grid place-items-center gap-3 py-12 text-center">
              <span className="grid size-16 place-items-center rounded-full bg-ember text-white"><Svg d={domicilio ? ICON.check : ICON.phone} className="size-8" /></span>
              {domicilio ? (
                <>
                  <h3 className="text-2xl font-black uppercase">Abrimos WhatsApp</h3>
                  <p className="max-w-xs text-sm font-semibold text-cocoa/70">Envía el mensaje que preparamos para confirmar tu pedido a domicilio.</p>
                </>
              ) : s?.tel ? (
                <>
                  {/* Si el teléfono no marcó solo (en compu, por ejemplo), aquí está el número y lo que hay que dictar */}
                  <h3 className="text-2xl font-black uppercase">Llama a {s.name}</h3>
                  <a href={`tel:+${s.tel}`} className={`rounded-full px-3 text-2xl font-black tabular-nums text-ember underline decoration-2 underline-offset-4 ${FOCUS}`}>{fmtTel(s.tel)}</a>
                  <p className="max-w-xs text-sm font-semibold text-cocoa/70">Dicta tu pedido y pasa por él a {s.address}</p>
                  <ul className="mt-2 grid w-full gap-1 rounded-3xl bg-white p-4 text-left text-sm font-semibold shadow-sm ring-1 ring-cocoa/5">
                    {lineas.map((l) => <li key={l.id}>{linea(l)}</li>)}
                    <li className="mt-1 border-t border-cocoa/10 pt-2 font-black">Total: {money(total(lineas))}</li>
                  </ul>
                </>
              ) : null}
              <button type="button" onClick={() => { vaciar(); setPaso(1); close() }} className={`mt-2 inline-flex min-h-12 items-center rounded-full bg-cocoa px-6 font-extrabold uppercase text-white ${PRESS} ${FOCUS}`}>
                Listo, vaciar pedido
              </button>
            </div>
          ) : !lineas.length ? (
            <div className="grid place-items-center gap-3 py-16 text-center">
              <span className="grid size-16 place-items-center rounded-full bg-cocoa/[0.06] text-ember"><Svg d={ICON.bag} className="size-8" /></span>
              <h3 className="text-2xl font-black uppercase">Tu pedido está vacío</h3>
              <p className="max-w-xs text-sm font-semibold text-cocoa/70">Toca <strong>+</strong> en cualquier producto del menú para agregarlo.</p>
              <button type="button" onClick={irMenu} className={`mt-2 inline-flex min-h-12 items-center rounded-full bg-ember px-6 font-extrabold uppercase text-white hover:bg-flame ${PRESS} ${FOCUS}`}>
                Ver el menú
              </button>
            </div>
          ) : paso === 1 ? (
            <ul className="grid gap-3">
              {lineas.map((l) => (
                <li key={l.id} className="rounded-3xl bg-white p-4 shadow-sm ring-1 ring-cocoa/5">
                  <div className="flex items-start justify-between gap-3">
                    <p className="font-extrabold uppercase leading-tight">{l.name}{l.opcion && <span className="block text-sm text-cocoa/60">{l.opcion}</span>}</p>
                    <span className="font-black tabular-nums text-ember">{money(l.price * l.qty)}</span>
                  </div>
                  {agotado(l) && (
                    <div data-falta className="mt-3 flex items-center gap-2 rounded-2xl p-3 text-sm font-bold text-ember ring-2 ring-inset ring-ember/60">
                      <span className="flex-1">Ya no está en el menú. Quítalo para continuar.</span>
                      <button type="button" onClick={() => cambiar(l.id, { qty: 0 })} className={`min-h-11 rounded-full bg-ember px-4 font-extrabold uppercase text-white ${PRESS} ${FOCUS}`}>Quitar</button>
                    </div>
                  )}
                  {l.conSalsa && (
                    <label data-falta={faltan(l, salsas).includes('salsa') || undefined} className="mt-3 block rounded-2xl">
                      <span className={`mb-1 block text-xs font-bold uppercase ${faltan(l, salsas).includes('salsa') ? 'text-ember' : 'text-cocoa/60'}`}>{faltan(l, salsas).includes('salsa') ? 'Elige tu salsa' : 'Salsa'}</span>
                      <select value={faltan(l, salsas).includes('salsa') ? '' : l.salsa} onChange={(e) => cambiar(l.id, { salsa: e.target.value })} className={`${CAMPO} ${faltan(l, salsas).includes('salsa') ? 'ring-2 ring-ember/60' : ''}`}>
                        <option value="" disabled>Elige una salsa…</option>
                        {salsas.map((x) => <option key={x.name}>{x.name}</option>)}
                      </select>
                    </label>
                  )}
                  {conTipo(l.name) && (
                    <label data-falta={!l.tipo || undefined} className="mt-3 block rounded-2xl">
                      <span className={`mb-1 block text-xs font-bold uppercase ${l.tipo ? 'text-cocoa/60' : 'text-ember'}`}>¿Natural o mineral?</span>
                      <select value={l.tipo ?? ''} onChange={(e) => cambiar(l.id, { tipo: e.target.value })} className={`${CAMPO} ${l.tipo ? '' : 'ring-2 ring-ember/60'}`}>
                        <option value="" disabled>Elige una…</option>
                        {TIPOS.map((x) => <option key={x}>{x}</option>)}
                      </select>
                    </label>
                  )}
                  <div data-falta={faltan(l, salsas).includes('cambios') || undefined} className="mt-3 rounded-2xl">
                    <label className="block">
                      <span className={`mb-1 block text-xs font-bold uppercase ${faltan(l, salsas).includes('cambios') ? 'text-ember' : 'text-cocoa/60'}`}>{!pideCambios(l) ? 'Nota (opcional)' : l.nota === undefined ? '¿Le cambiamos algo?' : 'Cambios'}</span>
                      <input value={l.nota ?? ''} onChange={(e) => cambiar(l.id, { nota: e.target.value })} maxLength={80} className={CAMPO} placeholder={pideCambios(l) && l.nota === '' ? 'Así como viene' : 'Ej. sin tocino, ranch aparte'} />
                    </label>
                    {faltan(l, salsas).includes('cambios') && <button type="button" onClick={() => cambiar(l.id, { nota: '' })} className={`${chip(false)} mt-2`}>Así como viene</button>}
                  </div>
                  <div className="mt-3 flex items-center gap-2">
                    <button type="button" onClick={() => cambiar(l.id, { qty: l.qty - 1 })} aria-label={`Quitar uno de ${l.name}`} className={`grid size-11 place-items-center rounded-full bg-cocoa/[0.06] hover:bg-cocoa/10 ${PRESS} ${FOCUS}`}>
                      <Svg d={ICON.minus} />
                    </button>
                    <span className="w-8 text-center text-lg font-black tabular-nums" aria-label={`${l.qty} en el pedido`}>{l.qty}</span>
                    <button type="button" onClick={() => cambiar(l.id, { qty: l.qty + 1 })} aria-label={`Agregar otro ${l.name}`} className={`grid size-11 place-items-center rounded-full bg-cocoa/[0.06] hover:bg-cocoa/10 ${PRESS} ${FOCUS}`}>
                      <Svg d={ICON.plus} />
                    </button>
                    <button type="button" onClick={() => cambiar(l.id, { qty: 0 })} className={`ml-auto min-h-11 rounded-full px-3 text-sm font-bold text-cocoa/60 hover:text-ember ${FOCUS}`}>Quitar</button>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="grid gap-5">
              <fieldset>
                <legend className="sr-only">¿A domicilio o para recoger?</legend>
                <div className="grid grid-cols-2 gap-1 rounded-full bg-cocoa/[0.06] p-1">
                  {MODOS.map(([id, label, icon]) => (
                    <label
                      key={id}
                      className={`flex min-h-12 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-2 text-[0.8125rem] font-extrabold uppercase has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-gold sm:text-sm ${PRESS} ${modo === id ? 'bg-cocoa text-white shadow-md' : 'text-cocoa/70 hover:text-cocoa'}`}
                    >
                      <input type="radio" name="modo" checked={modo === id} onChange={() => setModo(id)} className="sr-only" />
                      <Svg d={icon} className="size-5 shrink-0" />
                      {label}
                    </label>
                  ))}
                </div>
                <p className="mt-2 text-center text-sm font-semibold text-cocoa/70">{MODOS.find(([id]) => id === modo)?.[3]}</p>
                {horario && !horario.abierta && (
                  <p className="mt-3 rounded-2xl bg-gold/30 px-4 py-3 text-sm font-bold">
                    {domicilio ? 'Envío a domicilio' : s?.name}: {horario.texto}. {domicilio ? 'Puedes mandar tu pedido y poner abajo para qué hora lo quieres.' : 'Llama a partir de esa hora.'}
                  </p>
                )}
              </fieldset>

              <AvisoCorto />

              <div className="grid gap-2">
                {/* A domicilio la dirección es obligatoria; para recoger solo sirve para saber su sucursal más cercana */}
                {(domicilio || p?.de !== 'gps') && (
                  <label {...hueco('direccion')} className="block rounded-2xl">
                    <span className={ETIQUETA}>{domicilio ? 'Dirección de entrega' : '¿Por dónde estás? (opcional)'}</span>
                    <input
                      name="direccion"
                      value={direccion}
                      onChange={(e) => setDireccion(e.target.value)}
                      onBlur={buscar}
                      onKeyDown={(e) => e.key === 'Enter' && buscar()}
                      enterKeyHint="search"
                      autoComplete="street-address"
                      maxLength={120}
                      className={`${CAMPO} ${rojo('direccion')}`}
                      placeholder={domicilio ? 'Calle, número y colonia' : 'Tu colonia o calle'}
                    />
                  </label>
                )}
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                  {yo !== 'buscando' && (p?.de !== 'gps' || (domicilio && !direccion.trim())) && (
                    <button type="button" onClick={domicilio ? llenar : ubicar} className={`inline-flex min-h-11 items-center gap-2 rounded-full bg-cocoa/[0.06] px-4 text-sm font-extrabold uppercase hover:bg-cocoa/10 ${PRESS} ${FOCUS}`}>
                      <Svg d={ICON.ubicar} />
                      Usar mi ubicación
                    </button>
                  )}
                  <p aria-live="polite" className="min-w-0 flex-1 basis-48 text-xs font-semibold text-cocoa/60">{estado}</p>
                </div>
                {domicilio && (pesos ? (
                  <div {...hueco('minimo')} className="rounded-2xl bg-gold/30 px-4 py-3 text-sm font-semibold">
                    <p className="font-extrabold">Te faltan {money(pesos)} para poder llevártelo</p>
                    <p className="mt-1">Tu dirección queda a {fmtKm(distancia!)} de la sucursal. A más de {LEJOS} km el pedido mínimo es de {money(MINIMO)}, sin contar el envío.</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <button type="button" onClick={irMenu} className={`min-h-11 rounded-full bg-ember px-4 font-extrabold uppercase text-white hover:bg-flame ${PRESS} ${FOCUS}`}>Agregar algo más</button>
                      {/* El mapa puede equivocarse con una dirección escrita; el GPS no */}
                      {!pin && <button type="button" onClick={async () => { if (await ubicar()) setAqui(dir) }} className={`min-h-11 rounded-full bg-white px-4 text-left font-extrabold leading-tight ${PRESS} ${FOCUS}`}>¿No es esa distancia? Estoy ahí, usar mi ubicación</button>}
                    </div>
                  </div>
                ) : <p className="text-xs font-semibold text-cocoa/60">A más de {LEJOS} km de la sucursal, el pedido mínimo es de {money(MINIMO)} sin contar el envío.</p>)}
              </div>

              <div>
                <label {...hueco('sucursal')} className="block rounded-2xl">
                  <span className={ETIQUETA}>{domicilio ? 'Sucursal más cercana (opcional)' : 'Sucursal donde recoges'}</span>
                  <select name="sucursal" value={s?.name ?? ''} onChange={(e) => setElegida(e.target.value)} className={`${CAMPO} ${rojo('sucursal')}`}>
                    <option value="" disabled={!domicilio}>{domicilio ? 'No sé cuál es' : 'Elige una sucursal…'}</option>
                    {orden.map((b, i) => (
                      <option key={b.name} value={b.name}>{`${b.name}${p ? ` · ${fmtKm(km(p, b))}${i === 0 ? ' · la más cercana' : ''}` : ''}`}</option>
                    ))}
                  </select>
                </label>
                {!domicilio && s && (
                  <div className="mt-2 rounded-3xl bg-white p-4 text-sm shadow-sm ring-1 ring-cocoa/5">
                    <p className="font-semibold text-cocoa/80">{s.address}</p>
                    <ul className="mt-1 font-medium text-cocoa/60">{s.hours.map((h) => <li key={h}>{h}</li>)}</ul>
                    <a href={comoLlegar(s)} target="_blank" rel="noreferrer" className={`mt-3 inline-flex min-h-11 items-center rounded-full bg-cocoa/[0.06] px-4 text-sm font-extrabold uppercase hover:bg-cocoa/10 ${PRESS} ${FOCUS}`}>
                      Cómo llegar
                    </a>
                  </div>
                )}
              </div>

              {domicilio && (
                <>
                  <label {...hueco('nombre')} className="block rounded-2xl">
                    <span className={ETIQUETA}>Tu nombre</span>
                    <input name="nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} autoComplete="given-name" maxLength={40} className={`${CAMPO} ${rojo('nombre')}`} placeholder="¿A nombre de quién?" />
                    <span className="mt-1 block text-xs font-semibold text-cocoa/60">Tu nombre y dirección se guardan en este teléfono para tu próximo pedido.</span>
                  </label>
                  <label {...hueco('hora')} className="block rounded-2xl">
                    <span className={ETIQUETA}>¿Para qué hora?</span>
                    <input type="time" value={hora} onChange={(e) => setHora(e.target.value)} className={`${CAMPO} ${rojo('hora')}`} />
                    <span className="mt-1 block text-xs font-semibold text-cocoa/60">Déjala vacía si es lo antes posible.</span>
                  </label>
                  <label className="block">
                    <span className={ETIQUETA}>Notas (opcional)</span>
                    <textarea value={notas} onChange={(e) => setNotas(e.target.value)} rows={3} maxLength={200} className={`${CAMPO} py-3`} placeholder="Ej. casa blanca de dos pisos; mitad mango habanero y mitad BBQ" />
                  </label>
                </>
              )}
            </div>
          )}
        </div>

        {lineas.length > 0 && paso !== 'enviado' && (
          <footer className="border-t border-cocoa/10 bg-white px-5 py-4">
            {paso === 1 && <Sugerencias menu={menu} />}
            {envio > 0 && (
              <div className="flex items-baseline justify-between text-sm font-bold text-cocoa/60">
                <span className="uppercase">Envío a domicilio</span>
                <span className="tabular-nums">{money(envio)}</span>
              </div>
            )}
            <div className="mb-3 flex items-baseline justify-between">
              <span className="text-sm font-bold uppercase text-cocoa/60">{paso === 1 ? 'Subtotal' : 'Total'}</span>
              <span className="text-2xl font-black tabular-nums">{money(total(lineas) + envio)}</span>
            </div>
            {paso === 1 ? (
              <>
                {incompletas > 0 && <p className="mb-2 text-center text-sm font-bold text-ember">Falta completar {incompletas === 1 ? '1 producto' : `${incompletas} productos`}.</p>}
                <button type="button" onClick={() => { if (incompletas) alarma(ref.current); else { setIntento(false); setPaso(2) } }} className={`${BOTON} bg-ember hover:bg-flame`}>
                  Continuar
                </button>
              </>
            ) : (
              <>
                <p role="alert" className={intento && falta ? 'mb-2 text-center text-sm font-bold text-ember' : 'sr-only'}>{intento && falta?.[1]}</p>
                {falta ? (
                  <button type="button" onClick={() => { if (falta[0] === 'pedido') return setPaso(1); setIntento(true); buscar(); alarma(ref.current) }} className={boton}>{accion}</button>
                ) : (
                  <a href={href} target={domicilio ? '_blank' : undefined} rel={domicilio ? 'noreferrer' : undefined} onClick={enviado} className={boton}>{accion}</a>
                )}
              </>
            )}
          </footer>
        )}
      </div>
    </dialog>
  )
}
