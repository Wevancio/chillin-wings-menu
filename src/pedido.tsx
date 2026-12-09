// Pedido para llevar: carrito guardado en el teléfono y envío por WhatsApp a la sucursal elegida.
import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { sucursales, WHATSAPP_GENERAL, type Item } from '@/menu'
import type { Menu } from '@/sheet'
import { FOCUS, ICON, PRESS, Svg, money } from '@/ui'

export type Opcion = { label: string; price: number }
export type Linea = { id: string; name: string; opcion: string; price: number; qty: number; salsa: string; conSalsa: boolean }
type Nueva = Omit<Linea, 'id' | 'qty'>

// "90 / 180" con desc "6 o 12 piezas" → dos opciones; un número → una sola.
export function opciones(item: Item): Opcion[] {
  if (typeof item.price === 'number') return [{ label: '', price: item.price }]
  const precios = item.price.split('/').map((p) => Number(p.replace(/[^\d.]/g, ''))).filter((p) => p > 0)
  const piezas = item.desc?.match(/(\d+)\s*o\s*(\d+)/)
  return precios.map((price, i) => ({ label: piezas?.[i + 1] ? `${piezas[i + 1]} pzas` : `Opción ${i + 1}`, price }))
}

// Lleva salsa todo lo que tenga alitas o boneless, o lo diga en su descripción.
export const conSalsa = (texto: string) => /salsa|alitas|wings|boneless/i.test(texto)

export const total = (lineas: Linea[]) => lineas.reduce((t, l) => t + l.price * l.qty, 0)

// Precio actual en el menú de una línea del pedido; undefined si ya no se vende o quedó "En sucursal".
export function precioDe(menu: Menu, l: Pick<Linea, 'name' | 'opcion'>): number | undefined {
  const tamanos = l.name === 'Wings' ? menu.wings : l.name === 'Boneless' ? menu.boneless : null
  if (tamanos) return tamanos.find((t) => `${t.size} ${t.unit}` === l.opcion)?.price
  const it = [...menu.paquetes, ...menu.extras, ...menu.sides, ...menu.postres, ...menu.bebidas].find((x) => x.name === l.name)
  return it && opciones(it).find((o) => o.label === l.opcion)?.price
}

export type Datos = { sucursal: string; nombre: string; hora: string; notas: string }
export function mensaje(lineas: Linea[], d: Datos) {
  return [
    '¡Hola, Chillin Wings! Quiero pedir para llevar:',
    '',
    ...lineas.map((l) => `• ${l.qty} × ${l.name}${l.opcion ? ` ${l.opcion}` : ''}${l.salsa ? ` (salsa ${l.salsa})` : ''}: ${money(l.price * l.qty)}`),
    '',
    `Total: ${money(total(lineas))}`,
    `Sucursal: ${d.sucursal}`,
    `Nombre: ${d.nombre}`,
    `Recoger: ${d.hora || 'Lo antes posible'}`,
    ...(d.notas.trim() ? [`Notas: ${d.notas.trim()}`] : []),
  ].join('\n')
}

const GUARDADO = 'chillin-pedido'
function cargar(): Linea[] {
  try {
    const v = JSON.parse(localStorage.getItem(GUARDADO) ?? '[]')
    return Array.isArray(v) ? v.filter((l) => l && typeof l.id === 'string' && typeof l.name === 'string' && typeof l.price === 'number' && l.qty > 0) : []
  } catch {
    return [] // dato dañado: se empieza un pedido nuevo
  }
}

type Cart = {
  lineas: Linea[]
  salsas: Menu['salsas']
  agregar: (l: Nueva, qty?: number) => void
  cambiar: (id: string, c: Partial<Pick<Linea, 'qty' | 'salsa'>>) => void
  vaciar: () => void
  abrir: () => void
}
const CartCtx = createContext<Cart | null>(null)
export function useCart() {
  const c = useContext(CartCtx)
  if (!c) throw new Error('useCart fuera de CartProvider')
  return c
}

const mismo = (n: Nueva) => (l: Linea) => l.name === n.name && l.opcion === n.opcion && l.salsa === n.salsa

export function CartProvider({ menu, cercana, children }: { menu: Menu; cercana: number | null; children: ReactNode }) {
  const [guardadas, setLineas] = useState(cargar)
  const [aviso, setAviso] = useState('')
  const sheet = useRef<HTMLDialogElement>(null)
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
        return igual ? ls.map((l) => (l === igual ? { ...l, qty: l.qty + qty } : l)) : [...ls, { ...n, qty, id: crypto.randomUUID() }]
      })
      // Lleva la cantidad para que el lector de pantalla lo anuncie también al agregar otro igual.
      const ya = lineas.find(mismo(n))?.qty ?? 0
      setAviso(`Agregaste ${n.name}${n.opcion ? ` ${n.opcion}` : ''}${n.salsa ? ` (salsa ${n.salsa})` : ''}. Llevas ${ya + qty} en tu pedido.`)
    },
    cambiar: (id, c) => setLineas((ls) => ls.map((l) => (l.id === id ? { ...l, ...c } : l)).filter((l) => l.qty > 0)),
    vaciar: () => setLineas([]),
    abrir: () => sheet.current?.showModal(),
  }

  return (
    <CartCtx.Provider value={cart}>
      {children}
      <p aria-live="polite" className="sr-only">{aviso}</p>
      <CartBar />
      <CartSheet ref={sheet} cercana={cercana} />
    </CartCtx.Provider>
  )
}

// "+ Agregar": suma una pieza al pedido y confirma con una palomita.
export function AddButton({ name, opcion, salsa = false, light, compact }: { name: string; opcion: Opcion; salsa?: boolean; light?: boolean; compact?: boolean }) {
  const { agregar } = useCart()
  const [ok, setOk] = useState(false)
  useEffect(() => { if (!ok) return; const t = setTimeout(() => setOk(false), 1200); return () => clearTimeout(t) }, [ok])
  const label = opcion.label ? `${opcion.label} · ${money(opcion.price)}` : 'Agregar'
  return (
    <button
      type="button"
      onClick={() => { agregar({ name, opcion: opcion.label, price: opcion.price, salsa: '', conSalsa: salsa }); setOk(true) }}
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

// Abre el pedido desde cualquier parte (portada, barra flotante).
export function PedirButton({ className }: { className: string }) {
  const { abrir } = useCart()
  return <button type="button" onClick={abrir} className={className}>Pedir para llevar</button>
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

const CAMPO = 'min-h-12 w-full rounded-2xl bg-paper px-4 text-base font-semibold text-cocoa ring-1 ring-cocoa/10 outline-none focus-visible:ring-4 focus-visible:ring-gold'

function CartSheet({ ref, cercana }: { ref: React.RefObject<HTMLDialogElement | null>; cercana: number | null }) {
  const { lineas, salsas, cambiar, vaciar } = useCart()
  const [paso, setPaso] = useState<1 | 2 | 'enviado'>(1)
  const [suc, setSuc] = useState<number | null>(null)
  const [nombre, setNombre] = useState('')
  const [hora, setHora] = useState('')
  const [notas, setNotas] = useState('')
  const elegida = suc ?? cercana
  const sinSalsa = lineas.filter((l) => l.conSalsa && !l.salsa).length
  const close = () => ref.current?.close()
  const irMenu = () => { close(); document.getElementById('paquetes')?.scrollIntoView() }

  const s = elegida === null ? null : sucursales[elegida]
  const listo = s && nombre.trim()
  const wa = s ? `https://wa.me/${s.whatsapp || WHATSAPP_GENERAL}?text=${encodeURIComponent(mensaje(lineas, { sucursal: s.name, nombre: nombre.trim(), hora, notas }))}` : ''

  return (
    <dialog
      ref={ref}
      aria-label="Tu pedido para llevar"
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
            <p className="font-script text-2xl leading-none text-ember">pa' llevar</p>
            <h2 className="text-2xl font-black uppercase leading-tight">{paso === 2 ? '¿Dónde y a nombre de quién?' : 'Tu pedido'}</h2>
          </div>
          <button type="button" onClick={close} aria-label="Cerrar" className={`grid size-11 place-items-center rounded-full bg-cocoa/[0.06] hover:bg-cocoa/10 ${PRESS} ${FOCUS}`}>
            <Svg d={ICON.close} className="size-5" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {paso === 'enviado' ? (
            <div className="grid place-items-center gap-3 py-16 text-center">
              <span className="grid size-16 place-items-center rounded-full bg-ember text-white"><Svg d={ICON.check} className="size-8" /></span>
              <h3 className="text-2xl font-black uppercase">Abrimos WhatsApp</h3>
              <p className="max-w-xs text-sm font-semibold text-cocoa/70">Envía el mensaje que preparamos para confirmar tu pedido con la sucursal {s?.name}.</p>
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
                  {l.conSalsa && (
                    <label className="mt-3 block">
                      <span className={`mb-1 block text-xs font-bold uppercase ${l.salsa ? 'text-cocoa/60' : 'text-ember'}`}>{l.salsa ? 'Salsa' : 'Elige tu salsa'}</span>
                      <select value={l.salsa} onChange={(e) => cambiar(l.id, { salsa: e.target.value })} className={`${CAMPO} ${l.salsa ? '' : 'ring-2 ring-ember/60'}`}>
                        <option value="" disabled>Elige una salsa…</option>
                        {salsas.map((x) => <option key={x.name}>{x.name}</option>)}
                      </select>
                    </label>
                  )}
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
                <legend className="mb-2 text-xs font-bold uppercase text-cocoa/60">Sucursal donde recoges</legend>
                <div className="grid gap-2">
                  {sucursales.map((b, i) => (
                    <label key={b.name} className={`flex cursor-pointer items-start gap-3 rounded-2xl bg-white p-4 ring-1 ${elegida === i ? 'ring-2 ring-ember' : 'ring-cocoa/10'}`}>
                      <input type="radio" name="sucursal" checked={elegida === i} onChange={() => setSuc(i)} className="mt-1 size-5 accent-[var(--color-ember)]" />
                      <span className="text-sm">
                        <span className="font-extrabold uppercase">{b.name}</span>
                        {i === cercana && <span className="ml-2 rounded-full bg-gold px-2 py-0.5 text-[0.65rem] font-bold uppercase">La más cercana</span>}
                        <span className="block font-medium text-cocoa/70">{b.address}</span>
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <label className="block">
                <span className="mb-1 block text-xs font-bold uppercase text-cocoa/60">Tu nombre</span>
                <input value={nombre} onChange={(e) => setNombre(e.target.value)} autoComplete="given-name" maxLength={40} className={CAMPO} placeholder="¿A nombre de quién?" />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-bold uppercase text-cocoa/60">Hora para recoger</span>
                <input type="time" value={hora} onChange={(e) => setHora(e.target.value)} className={CAMPO} />
                <span className="mt-1 block text-xs font-semibold text-cocoa/60">Déjala vacía si es lo antes posible.</span>
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-bold uppercase text-cocoa/60">Notas (opcional)</span>
                <textarea value={notas} onChange={(e) => setNotas(e.target.value)} rows={3} maxLength={200} className={`${CAMPO} py-3`} placeholder="Ej. mitad mango habanero y mitad BBQ" />
              </label>
            </div>
          )}
        </div>

        {lineas.length > 0 && paso !== 'enviado' && (
          <footer className="border-t border-cocoa/10 bg-white px-5 py-4">
            <div className="mb-3 flex items-baseline justify-between">
              <span className="text-sm font-bold uppercase text-cocoa/60">Total</span>
              <span className="text-2xl font-black tabular-nums">{money(total(lineas))}</span>
            </div>
            {paso === 1 ? (
              <>
                {sinSalsa > 0 && <p className="mb-2 text-center text-sm font-bold text-ember">Falta elegir salsa en {sinSalsa === 1 ? '1 producto' : `${sinSalsa} productos`}.</p>}
                <button
                  type="button"
                  disabled={sinSalsa > 0}
                  onClick={() => setPaso(2)}
                  className={`flex min-h-14 w-full items-center justify-center rounded-full bg-ember text-lg font-extrabold uppercase text-white hover:bg-flame disabled:cursor-not-allowed disabled:opacity-50 ${PRESS} ${FOCUS}`}
                >
                  Continuar
                </button>
              </>
            ) : listo ? (
              <a
                href={wa}
                target="_blank"
                rel="noreferrer"
                onClick={() => setPaso('enviado')}
                className={`flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-[#15803d] text-lg font-extrabold uppercase text-white hover:bg-[#166534] ${PRESS} ${FOCUS}`}
              >
                Enviar por WhatsApp
              </a>
            ) : (
              <p className="text-center text-sm font-bold text-ember">{s ? 'Escribe tu nombre para enviar el pedido.' : 'Elige la sucursal donde recoges.'}</p>
            )}
          </footer>
        )}
      </div>
    </dialog>
  )
}
