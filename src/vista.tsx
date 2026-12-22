// "Ver qué lleva": el plato entra y se arma, los ingredientes aparecen uno a uno y se recorren solos;
// con flechas (o deslizando) pasas al siguiente producto y lo agregas al pedido desde ahí.
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { views, type Ingrediente, type View } from '@/menu'
import type { Menu } from '@/sheet'
import { MAX, SalsaChips, ahorro, conSalsa, opciones, useCart, type Opcion } from '@/pedido'
import { FOCUS, ICON, PRESS, Svg, money, reduced, stagger } from '@/ui'

const NOMBRES = Object.keys(views)
// Los ingredientes marcados en la foto van primero en lleva: su número es su lugar en la lista.
const puntos = (v: View) => v.lleva.filter((g) => g.x !== undefined) as Required<Ingrediente>[]
const VistaCtx = createContext<(name: string) => void>(() => {})

export function VistaProvider({ menu, children }: { menu: Menu; children: ReactNode }) {
  const [i, setI] = useState<number | null>(null)
  // Con qué flecha se llegó: ese botón recibe el foco en el producto nuevo y el teclado no se pierde.
  const [dir, setDir] = useState(0)
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { if (i !== null && !ref.current?.open) ref.current?.showModal() }, [i])
  const ir = (d: number) => { setDir(d); setI((x) => (x === null ? x : (x + d + NOMBRES.length) % NOMBRES.length)) }
  return (
    <VistaCtx.Provider value={(name) => { setDir(0); setI(NOMBRES.indexOf(name)) }}>
      {children}
      <dialog
        ref={ref}
        aria-label={i === null ? 'Producto' : NOMBRES[i]}
        onClose={() => setI(null)}
        onClick={(e) => e.target === e.currentTarget && ref.current?.close()}
        onKeyDown={(e) => {
          if ((e.target as HTMLElement).closest('input, select, textarea')) return
          if (e.key === 'ArrowLeft') ir(-1)
          if (e.key === 'ArrowRight') ir(1)
        }}
        className="product-view m-0 h-dvh max-h-none w-full max-w-none bg-white p-0 font-display text-cocoa shadow-2xl sm:m-auto sm:h-auto sm:max-h-[calc(100dvh-2rem)] sm:w-[min(64rem,calc(100%-2rem))] sm:rounded-[2rem]"
      >
        {i !== null && <Escena key={i} name={NOMBRES[i]} pos={i} dir={dir} menu={menu} ir={ir} cerrar={() => ref.current?.close()} />}
      </dialog>
    </VistaCtx.Provider>
  )
}

export function VerButton({ name, light }: { name: string; light?: boolean }) {
  const ver = useContext(VistaCtx)
  if (!views[name]) return null
  return (
    <button
      type="button"
      onClick={() => ver(name)}
      className={`inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-full px-4 text-sm font-extrabold uppercase ${PRESS} ${FOCUS} ${light ? 'bg-white text-ember hover:bg-paper' : 'text-ember ring-1 ring-ember/35 hover:ring-2 hover:ring-ember'}`}
    >
      <Svg d={ICON.eye} />
      Ver qué lleva
    </button>
  )
}

// La foto del producto abre su vista; el ojito avisa que se puede tocar. Sin vista, es solo la foto.
export function VerFoto({ name, className = '', children }: { name: string; className?: string; children: ReactNode }) {
  const ver = useContext(VistaCtx)
  if (!views[name]) return <div className={className}>{children}</div>
  return (
    <button type="button" onClick={() => ver(name)} aria-label={`Ver qué lleva ${name}`} className={`relative ${PRESS} ${FOCUS} ${className}`}>
      {children}
      <span aria-hidden="true" className="absolute bottom-0 right-0 grid size-6 place-items-center rounded-full bg-white text-ember shadow-md ring-1 ring-cocoa/10">
        <Svg d={ICON.eye} className="size-3.5" />
      </span>
    </button>
  )
}

// Qué se puede pedir de cada vista: tamaños de Wings/Boneless o el producto con su precio.
function pedirDe(name: string, menu: Menu): { kicker: string; desc?: string; ahorra?: number; ops: Opcion[] } {
  if (name === 'Wings') return { kicker: 'las de siempre', ops: menu.wings.map((w) => ({ label: `${w.size} ${w.unit}`, price: w.price })) }
  if (name === 'Boneless') return { kicker: 'sin hueso', ops: menu.boneless.map((b) => ({ label: `${b.size} ${b.unit}`, price: b.price })) }
  const paq = menu.paquetes.find((x) => x.name === name)
  const it = paq ?? menu.sides.find((x) => x.name === name)
  return it ? { kicker: paq ? "pa' compartir" : "pa' acompañar", desc: it.desc, ahorra: paq && ahorro(menu, paq), ops: opciones(it) } : { kicker: '', ops: [] }
}

const BTN_ICON = `grid size-11 place-items-center rounded-full bg-cocoa/[0.06] hover:bg-cocoa/10 ${PRESS} ${FOCUS}`

function Escena({ name, pos, dir, menu, ir, cerrar }: { name: string; pos: number; dir: number; menu: Menu; ir: (d: number) => void; cerrar: () => void }) {
  const v = views[name]
  const spots = puntos(v)
  const { kicker, desc, ahorra, ops } = pedirDe(name, menu)
  const pideSalsa = conSalsa(`${name} ${desc ?? ''}`)
  const { agregar, abrir } = useCart()
  const [run, setRun] = useState(0) // cambia para volver a armar el plato
  const [on, setOn] = useState<number | null>(null)
  const [op, setOp] = useState(0)
  const [salsa, setSalsa] = useState('')
  const [falta, setFalta] = useState(false) // tocó Agregar sin elegir salsa
  const salsas = useRef<HTMLFieldSetElement>(null)
  const [cambios, setCambios] = useState<string[]>([])
  const [qty, setQty] = useState(1)
  const [ok, setOk] = useState(false)
  const tour = useRef<number[]>([])
  const toque = useRef<number | null>(null)

  // Recorrido automático: cuando el plato termina de armarse, marca cada ingrediente uno por uno.
  useEffect(() => {
    if (reduced()) return
    const n = puntos(v).length
    tour.current = [...Array.from({ length: n }, (_, k) => window.setTimeout(() => setOn(k), 1200 + k * 1300)), window.setTimeout(() => setOn(null), 1200 + n * 1300)]
    return () => tour.current.forEach(clearTimeout)
  }, [run, v])
  const tocar = (k: number | null) => { tour.current.forEach(clearTimeout); setOn(k) }
  const opcion = ops[op]
  const sinSalsa = pideSalsa && !salsa

  return (
    <div className="grid h-full grid-rows-[auto_1fr] sm:block">
      <header className="flex items-center gap-2 px-4 py-3 sm:absolute sm:inset-x-0 sm:top-0 sm:z-20 sm:rounded-t-[2rem] sm:bg-white">
        <button type="button" onClick={() => ir(-1)} autoFocus={dir < 0} aria-label="Producto anterior" className={BTN_ICON}><Svg d={ICON.prev} className="size-5" /></button>
        <span className="w-12 text-center text-sm font-bold tabular-nums text-cocoa/60">{pos + 1} / {NOMBRES.length}</span>
        <button type="button" onClick={() => ir(1)} autoFocus={dir > 0} aria-label="Producto siguiente" className={BTN_ICON}><Svg d={ICON.next} className="size-5" /></button>
        <button type="button" onClick={() => { setOn(null); setRun((r) => r + 1) }} aria-label="Volver a armar el plato" className={`${BTN_ICON} ml-auto`}><Svg d={ICON.replay} className="size-5" /></button>
        <button type="button" onClick={cerrar} aria-label="Cerrar" className={BTN_ICON}><Svg d={ICON.close} className="size-5" /></button>
      </header>

      <div className="overflow-y-auto pb-24 sm:grid sm:pb-0 sm:max-h-[calc(100dvh-2rem)] sm:grid-cols-[1.15fr_1fr]">
        {/* Escenario: se desliza a los lados para cambiar de producto. En compu se queda a la vista mientras bajas por la lista */}
        <div
          className="relative grid touch-pan-y place-items-center bg-white px-4 pb-6 sm:sticky sm:top-0 sm:self-start sm:pt-16"
          onPointerDown={(e) => { toque.current = e.clientX }}
          onPointerUp={(e) => {
            const dx = toque.current === null ? 0 : e.clientX - toque.current
            toque.current = null
            if (Math.abs(dx) > 60) ir(dx < 0 ? 1 : -1)
          }}
        >
          <div key={run} className="plato-in relative w-full max-w-lg">
            <img src={v.src} alt={v.alt} draggable={false} className="block w-full" />
            {spots.map((s, k) => (
              <button
                key={s.label}
                type="button"
                aria-label={s.label}
                aria-pressed={on === k}
                onClick={() => tocar(on === k ? null : k)}
                className={`spot absolute isolate grid size-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full ${FOCUS}`}
                style={{ left: `${s.x}%`, top: `${s.y}%`, ...stagger(k) }}
              >
                <span className={`grid size-7 place-items-center rounded-full text-xs font-black text-white shadow-lg ring-[3px] ring-white transition-[scale,background-color] duration-200 ease-snap ${on === k ? 'scale-125 bg-cocoa' : 'bg-ember'}`}>{k + 1}</span>
              </button>
            ))}
            {on !== null && (
              <p
                key={on}
                className={`spot-tip pointer-events-none absolute z-10 hidden max-w-[14rem] rounded-2xl bg-cocoa px-3 py-2 text-sm font-extrabold text-white shadow-xl sm:block ${spots[on].x > 55 ? '-translate-x-full' : ''}`}
                style={{ left: `calc(${spots[on].x}% ${spots[on].x > 55 ? '- 1.75rem' : '+ 1.75rem'})`, top: `calc(${spots[on].y}% - 1.1rem)` }}
              >
                {spots[on].label}
              </p>
            )}
          </div>
          {/* En celular la etiqueta va abajo del plato para no taparlo */}
          <p aria-live="polite" className="min-h-6 text-center text-sm font-extrabold text-cocoa sm:hidden">
            {on !== null && <><span className="text-ember">{on + 1}.</span> {spots[on].label}</>}
          </p>
        </div>

        <div className="flex flex-col gap-5 p-5 sm:p-8 sm:pt-20">
          <div>
            {kicker && <p className="font-script text-2xl leading-none text-ember">{kicker}</p>}
            <h2 className="text-4xl font-black uppercase leading-none">{name}</h2>
            {desc && <p className="mt-2 text-sm font-medium text-cocoa/70">{desc}</p>}
            {!!ahorra && <p className="mt-2 text-sm font-extrabold">Ahorras {money(ahorra)} contra pedirlo por separado.</p>}
          </div>

          {opcion && (
            <div className="grid gap-4">
              {ops.length > 1 && (
                <fieldset>
                  <legend className="mb-2 text-xs font-bold uppercase tracking-widest text-cocoa/60">Tamaño</legend>
                  <div className="flex flex-wrap gap-2">
                    {ops.map((o, k) => (
                      <button key={o.label} type="button" aria-pressed={op === k} onClick={() => setOp(k)}
                        className={`min-h-11 rounded-full px-4 text-sm font-extrabold tabular-nums ${PRESS} ${FOCUS} ${op === k ? 'bg-cocoa text-white' : 'bg-paper hover:bg-cocoa/[0.06]'}`}>
                        {o.label} · {money(o.price)}
                      </button>
                    ))}
                  </div>
                </fieldset>
              )}
              {pideSalsa && (
                <fieldset ref={salsas}>
                  <legend role={falta ? 'alert' : undefined} className={`mb-1 text-xs font-bold uppercase tracking-widest ${falta ? 'text-ember' : 'text-cocoa/60'}`}>Elige tu salsa</legend>
                  <SalsaChips value={salsa} onPick={(x) => { setSalsa(salsa === x ? '' : x); setFalta(false) }} />
                </fieldset>
              )}
              {v.cambios && (
                <fieldset>
                  <legend className="mb-2 text-xs font-bold uppercase tracking-widest text-cocoa/60">¿Algún cambio?</legend>
                  <div className="flex flex-wrap gap-1.5">
                    {v.cambios.map((x) => (
                      <button key={x} type="button" aria-pressed={cambios.includes(x)} onClick={() => setCambios((c) => (c.includes(x) ? c.filter((y) => y !== x) : [...c, x]))}
                        className={`min-h-11 rounded-full px-3 text-xs font-extrabold uppercase ${PRESS} ${FOCUS} ${cambios.includes(x) ? 'bg-cocoa text-white' : 'bg-paper hover:bg-cocoa/[0.06]'}`}>
                        {x}
                      </button>
                    ))}
                  </div>
                </fieldset>
              )}
              {/* En celular el botón de agregar queda fijo abajo mientras recorres el producto */}
              <div className="fixed inset-x-0 bottom-0 z-10 flex items-center gap-3 border-t border-cocoa/10 bg-white px-5 py-3 sm:static sm:border-0 sm:p-0">
                <div className="flex items-center rounded-full bg-paper">
                  <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Uno menos" className={`grid size-11 place-items-center rounded-full ${PRESS} ${FOCUS}`}><Svg d={ICON.minus} /></button>
                  <span className="w-6 text-center font-black tabular-nums" aria-live="polite">{qty}</span>
                  <button type="button" onClick={() => setQty((q) => Math.min(MAX, q + 1))} aria-label="Uno más" className={`grid size-11 place-items-center rounded-full ${PRESS} ${FOCUS}`}><Svg d={ICON.plus} /></button>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (sinSalsa) {
                      setFalta(true)
                      salsas.current?.scrollIntoView({ block: 'center', behavior: reduced() ? 'auto' : 'smooth' })
                      salsas.current?.querySelector('button')?.focus({ preventScroll: true })
                      return
                    }
                    agregar({ name, opcion: opcion.label, price: opcion.price, salsa, conSalsa: pideSalsa, nota: v.cambios?.filter((x) => cambios.includes(x)).join(', ') }, qty)
                    setOk(true)
                  }}
                  className={`flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full text-base font-extrabold uppercase text-white shadow-lg shadow-ember/30 ${PRESS} ${FOCUS} ${ok ? 'bg-cocoa' : 'bg-ember hover:bg-flame'}`}
                >
                  <Svg d={ok ? ICON.check : ICON.plus} />
                  {ok ? 'Agregado' : `${sinSalsa ? 'Elige salsa' : 'Agregar'} · ${money(opcion.price * qty)}`}
                </button>
              </div>
              {ok && (
                <button type="button" onClick={() => { cerrar(); abrir() }} className={`min-h-11 text-sm font-extrabold uppercase text-ember underline underline-offset-4 ${FOCUS}`}>
                  Ver mi pedido
                </button>
              )}
            </div>
          )}

          <div className="border-t border-cocoa/10 pt-5">
            <p className="mb-2 text-xs font-bold uppercase tracking-widest text-cocoa/60">Lo que lleva</p>
            {/* Sin recuadros: la foto recortada sobre el blanco; el que está marcado crece y se pone rojo */}
            <ul className="grid grid-cols-2 gap-x-4 gap-y-1">
              {v.lleva.map((g, k) => {
                const punto = k < spots.length
                const fila = 'flex min-h-16 w-full items-center gap-3 text-left text-sm font-bold leading-tight'
                const cara = (
                  <>
                    <span className="relative shrink-0">
                      <img src={g.img} alt="" width={160} height={160} draggable={false} className={`size-14 object-contain transition-[scale] duration-200 ease-snap ${on === k ? 'scale-110' : ''}`} />
                      {punto && (
                        <span className={`absolute -left-1 -top-1 grid size-5 place-items-center rounded-full text-[0.65rem] font-black text-white ring-2 ring-white ${on === k ? 'bg-cocoa' : 'bg-ember'}`}>{k + 1}</span>
                      )}
                    </span>
                    {g.label}
                  </>
                )
                return (
                  <li key={g.label} className="lleva-in" style={stagger(k)}>
                    {punto ? (
                      <button type="button" onClick={() => tocar(k)} className={`${fila} rounded-2xl ${PRESS} ${FOCUS} ${on === k ? 'text-ember' : 'hover:text-ember'}`}>{cara}</button>
                    ) : (
                      <div className={fila}>{cara}</div>
                    )}
                  </li>
                )
              })}
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}
