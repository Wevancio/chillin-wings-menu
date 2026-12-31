import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { FB, IG, comoLlegar, conTel, floating, fmtKm, fmtTel, km, local, logo, logotipo, masCercana, personas, sucursales, WHATSAPP, type Item } from '@/menu'
import { cerrada, estadoDe, general, useAhora } from '@/horario'
import { AddButton, CartProvider, ENVIO, PedirButton, ahorro, conSalsa, conTipo, opciones } from '@/pedido'
import { AvisoCorto, EnlaceAviso } from '@/privacidad'
import { useMenu, type Menu } from '@/sheet'
import { donde, useUbicacion, type UbicacionApi } from '@/ubicacion'
import { EstadoPill, FOCUS, Foto, ICON, PRESS, Price, Svg, money, reduced, stagger } from '@/ui'
import { VerButton, VerFoto, VistaProvider } from '@/vista'

const NAV = [
  ['paquetes', 'Paquetes'],
  ['wings', 'Wings'],
  ['salsas', 'Salsas'],
  ['sides', 'Sides'],
  ['postres', 'Postres'],
  ['bebidas', 'Bebidas'],
  ['sucursales', 'Sucursales'],
] as const

const YEAR = new Date().getFullYear()


// Foto del producto; si aún no hay, un recuadro que lo dice. alt vacío: el nombre ya va junto a ella.
function Thumb({ item, className = '' }: { item: Item; className?: string }) {
  return <Foto item={item} className={`shrink-0 ${className}`} falta={
    <span className={`flex shrink-0 flex-col items-center justify-center gap-1 border-2 border-dashed border-cocoa/15 bg-paper text-center text-cocoa/70 ${className}`}>
      <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 7h3l2-2h6l2 2h3v12H4z" /><circle cx="12" cy="13" r="3.5" /></svg>
      <span className="px-0.5 text-[0.6rem] font-bold uppercase leading-tight tracking-tight">Foto pendiente</span>
    </span>
  } />
}

// "$12.60": lo que sale cada alita; vacío si el tamaño de la hoja no es un número.
const porAlita = ({ size, price }: Menu['wings'][number]) => (Number(size) > 0 ? `$${(price / Number(size)).toFixed(2).replace('.00', '')}` : '')

// Para cuántas personas alcanza un paquete: sale de su descripción (personas() en menu.ts).
function Personas({ desc }: { desc?: string }) {
  const label = personas(desc)
  if (!label) return null
  return (
    <p className="inline-flex w-fit items-center gap-1.5 rounded-full bg-paper px-2.5 py-1 text-xs font-extrabold uppercase text-cocoa">
      <Svg d={label.endsWith('personas') ? ICON.users : ICON.user} className="size-4 text-ember" />
      Para {label}
    </p>
  )
}

// Recorte sin fondo: flota con su propia sombra, sin marco. En celular se queda en 24rem para no llenar la pantalla.
function Flotando({ foto, className = '' }: { foto: typeof floating.wings; className?: string }) {
  return (
    <div className="reveal">
      <img
        {...foto}
        loading="lazy"
        decoding="async"
        className={`mx-auto w-full max-w-sm animate-float drop-shadow-[0_28px_28px_rgb(61_11_11/0.55)] motion-reduce:animate-none md:max-w-none ${className}`}
      />
    </div>
  )
}

function Heading({ kicker, title, light }: { kicker: string; title: string; light?: boolean }) {
  return (
    <header className="reveal reveal-side mb-8">
      <p className={`font-script text-3xl ${light ? 'text-sun' : 'text-ember'}`}>{kicker}</p>
      {/* 12.7vw: "Sucursales" es el título más largo y a 3rem no cabe en celulares de menos de 378 px */}
      <h2 className={`font-display text-[min(3rem,12.7vw)] font-black uppercase leading-none tracking-tight sm:text-6xl ${light ? 'text-white' : 'text-cocoa'}`}>
        {title}
      </h2>
    </header>
  )
}

// Un botón de agregar por cada tamaño; qué lleva se ve al tocar la foto (VerFoto).
function Acciones({ item, className = 'mt-3' }: { item: Item; className?: string }) {
  const salsa = conSalsa(`${item.name} ${item.desc ?? ''}`)
  if (!opciones(item).length) return null
  return (
    <div className={`flex flex-wrap gap-2 ${className}`}>
      {opciones(item).map((o) => <AddButton key={o.label} name={item.name} opcion={o} salsa={salsa} />)}
    </div>
  )
}

// Lo que hay que saber de una bebida sin tocar nada: en el restaurante el menú se lee como carta y se le pide al mesero.
const detalle = (b: Item) => [conTipo(b.name) && 'Natural o mineral', b.desc].filter(Boolean).join('. ')

// Botón(es) + de las listas cortas (bebidas, extras): nada si está "En sucursal"; con etiqueta si hay dos tamaños.
// salsa: en el pedido se elige el sabor (la salsa extra). light: el segundo tamaño va en blanco.
function Agregar({ item, salsa, light }: { item: Item; salsa?: boolean; light?: boolean }) {
  return opciones(item).map((o) => <AddButton key={o.label} name={item.name} opcion={o} compact={!o.label} salsa={salsa} light={light && !!o.label} />)
}

// Los que más antojan: su foto va a todo lo ancho en celular y es la más grande en computadora.
const GRANDES = ['Panchas Especiales', 'Panchas Familiares', 'Sampler']

// paquete: foto más grande, y a todo lo ancho en celular si es para compartir. side: del mismo ancho que la de un paquete,
// pero cuadrada, como su recorte. children: lo que va antes de la descripción.
function Row({ item, i, paquete, side, children }: { item: Item; i: number; paquete?: boolean; side?: boolean; children?: ReactNode }) {
  const foto = GRANDES.includes(item.name)
  const grande = foto || (!!paquete && !!personas(item.desc)?.endsWith('personas'))
  // Un solo botón cabe junto al texto; dos o más bajan a todo lo ancho en filas angostas.
  const uno = opciones(item).length <= 1
  const marco = foto ? 'w-full @max-md:col-span-2 aspect-[4/3]'
    : paquete ? `w-full @md:aspect-[4/3] ${grande ? '@max-md:col-span-2 @max-md:aspect-[3/2]' : 'row-span-2 aspect-[4/3]'}`
    : `${side ? 'w-full aspect-square' : 'size-28'} ${uno ? 'row-span-2' : ''}`
  return (
    // @container: los botones se acomodan según el ancho de la fila, no de la pantalla (Sides va en 2 columnas).
    <li id={ancla(item.name)} className="reveal @container scroll-mt-4 rounded-xl border-b border-dashed border-cocoa/15 py-5 last:border-0" style={stagger(i)}>
      <div className={`grid grid-cols-[7rem_1fr] items-start gap-x-4 gap-y-3 ${paquete || side ? 'min-[360px]:grid-cols-[9rem_1fr]' : ''} ${foto ? '@md:grid-cols-[16rem_1fr]' : paquete || side ? '@md:grid-cols-[12rem_1fr]' : ''}`}>
        <VerFoto name={item.name} className={`rounded-2xl @md:row-span-2 ${marco}`}>
          <Thumb item={item} className="size-full rounded-2xl" />
        </VerFoto>
        <div className={`min-w-0 ${grande ? '@max-md:col-span-2' : ''}`}>
          {/* Junto a la foto no caben nombre y precio en una línea: el precio va abajo */}
          <div className={`flex items-start justify-between gap-x-3 gap-y-1.5 ${grande ? 'max-[359px]:flex-wrap' : '@max-md:flex-col'}`}>
            <h3 className="min-w-0 font-display text-lg font-extrabold uppercase leading-tight text-cocoa">{item.name}</h3>
            <Price value={item.price} />
          </div>
          {item.tag && <span className="mt-1.5 inline-block whitespace-nowrap rounded-full bg-gold px-2 py-0.5 text-[0.65rem] font-bold uppercase text-cocoa">{item.tag}</span>}
          {children}
          {item.desc && <p className="mt-1 text-sm font-medium text-cocoa/70">{item.desc}</p>}
        </div>
        <Acciones item={item} className={uno && !grande ? 'col-start-2' : 'col-span-2 @md:col-span-1 @md:col-start-2'} />
      </div>
    </li>
  )
}

// Todo lo que se puede buscar, con su sección. name da el id al que lleva (ancla).
type Hit = { name: string; desc?: string; price?: Item['price']; sec: (typeof NAV)[number][0] }
const buildIndex = ({ paquetes, wings, boneless, salsas, extras, sides, postres, bebidas }: Menu): Hit[] => [
  ...paquetes.map((i) => ({ ...i, sec: 'paquetes' as const })),
  ...wings.map((w) => ({ name: `Wings ${w.size} ${w.unit}`, price: w.price, sec: 'wings' as const })),
  ...boneless.map((b) => ({ name: `Boneless ${b.size} ${b.unit}`, price: b.price, sec: 'wings' as const })),
  ...salsas.map((s) => ({ name: `Salsa ${s.name}`, sec: 'salsas' as const })),
  ...extras.map((i) => ({ ...i, sec: 'salsas' as const })),
  ...sides.map((i) => ({ ...i, sec: 'sides' as const })),
  ...postres.map((i) => ({ ...i, sec: 'postres' as const })),
  ...bebidas.map((i) => ({ ...i, sec: 'bebidas' as const })),
]
// El id de cada producto en la página, para que el buscador llegue a él.
const ancla = (name: string) => `m-${fold(name).replace(/[^a-z0-9]+/g, '-')}`
const fold = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
const LABEL = Object.fromEntries(NAV) as Record<Hit['sec'], string>

function MenuSearch({ menu }: { menu: Menu }) {
  const [q, setQ] = useState('')
  const index = useMemo(() => buildIndex(menu), [menu])
  const terms = fold(q).split(/\s+/).filter(Boolean)
  const hits = terms.length ? index.filter((h) => terms.every((t) => fold(`${h.name} ${h.desc ?? ''}`).includes(t))) : []
  return (
    <div className="mx-auto max-w-5xl px-5 pt-6">
      <label className="relative block">
        <span className="sr-only">Buscar en el menú</span>
        <svg aria-hidden="true" viewBox="0 0 24 24" className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-cocoa/50" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Busca papas, queso, mango…"
          className="min-h-12 w-full rounded-full bg-white pl-12 pr-5 text-base font-semibold text-cocoa shadow-sm ring-1 ring-cocoa/10 placeholder:text-cocoa/70 outline-none focus-visible:ring-4 focus-visible:ring-gold"
        />
      </label>
      <p aria-live="polite" className="sr-only">{terms.length ? `${hits.length} resultados` : ''}</p>
      {terms.length > 0 && (
        <div className="mt-3 rounded-3xl bg-white p-2 shadow-sm ring-1 ring-cocoa/5">
          {hits.length ? (
            <ul>
              {hits.map((h) => (
                <li key={`${h.sec}-${h.name}`}>
                  <a
                    href={`#${ancla(h.name)}`}
                    onClick={() => {
                      setQ('')
                      document.getElementById(ancla(h.name))?.animate([{ backgroundColor: 'var(--color-gold)', offset: 0.5 }, {}], { duration: 2500, easing: 'ease-out' })
                    }}
                    className={`flex items-center gap-3 rounded-2xl px-3 py-3 hover:bg-cocoa/5 ${FOCUS}`}>
                    <span className="min-w-0 flex-1">
                      <span className="block font-display font-extrabold uppercase text-cocoa">{h.name}</span>
                      <span className="block text-xs font-semibold text-cocoa/60">{LABEL[h.sec]}</span>
                    </span>
                    {h.price !== undefined && <Price value={h.price} />}
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-3 py-3 text-sm font-semibold text-cocoa/70">Nada con «{q.trim()}». Prueba con alitas, boneless o papas.</p>
          )}
        </div>
      )}
    </div>
  )
}

// Marca la sucursal más cercana y la muestra en el mapa. La ubicación es la misma del pedido: el GPS o la
// dirección que el cliente escribió ahí.
function Sucursales({ ubicacion: { yo, ubicar } }: { ubicacion: UbicacionApi }) {
  const mapa = useRef<HTMLDivElement>(null)
  const [elegida, setElegida] = useState<number | null>(null) // la que tocó el cliente; si no, la más cercana
  const punto = donde(yo)
  const ahora = useAhora()
  const activas = sucursales.filter((b) => !cerrada(b, ahora))
  const cerca = punto ? sucursales.indexOf(activas[masCercana(punto, activas)]) : -1
  const sel = elegida ?? Math.max(cerca, 0)
  const s = sucursales[sel]
  const estados = sucursales.map((b) => estadoDe(b, ahora))

  return (
    <Section id="sucursales" className="bg-white">
      <div>
        <Heading kicker="ven a visitarnos" title="Sucursales" />
        <p aria-live="polite" className="reveal -mt-4 mb-6 flex flex-wrap items-center gap-3 text-sm font-semibold text-cocoa/70">
          {yo === 'buscando' && 'Buscando la sucursal más cercana a ti…'}
          {punto && (
            <span>
              Tu sucursal más cercana{punto.de === 'direccion' && ' a la dirección que escribiste'} es <strong className="text-cocoa">{sucursales[cerca].name}</strong>, a {fmtKm(km(punto, sucursales[cerca]))}.
            </span>
          )}
          {(yo === null || yo === 'negada' || yo === 'no-encontrada') && (
            <>
              Activa tu ubicación para ver cuál te queda más cerca.
              <button type="button" onClick={ubicar} className={`inline-flex min-h-11 items-center gap-2 rounded-full bg-ember px-4 font-extrabold uppercase text-white hover:bg-flame ${PRESS} ${FOCUS}`}>
                <Svg d={ICON.ubicar} />
                Usar mi ubicación
              </button>
            </>
          )}
        </p>
        {!punto && <AvisoCorto className="-mt-3 mb-6 max-w-2xl" />}
        <div className="grid gap-6 md:grid-cols-[1fr_1.2fr] md:items-start">
          <ul className="grid gap-3">
            {sucursales.map((b, i) => (
              <li key={b.name} className="reveal" style={stagger(i)}>
                <article
                  className={`rounded-3xl p-5 ring-1 transition-[box-shadow,background-color] duration-200 ease-snap ${sel === i ? 'bg-paper shadow-md ring-2 ring-ember' : 'bg-paper/60 ring-cocoa/10'}`}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-xl font-black uppercase leading-tight">{b.name}</h3>
                    {i === cerca && <span className="rounded-full bg-gold px-2.5 py-0.5 text-xs font-bold uppercase text-cocoa">La más cercana</span>}
                    {punto && <span className="ml-auto text-sm font-extrabold tabular-nums text-ember">{fmtKm(km(punto, b))}</span>}
                  </div>
                  <p className="mt-2 flex flex-wrap gap-2">
                    {estados[i] && <EstadoPill {...estados[i]} />}
                    {b.soloRecoger && <span className="rounded-full bg-cocoa/[0.06] px-2.5 py-1 text-xs font-extrabold">Solo para recoger</span>}
                  </p>
                  <p className="mt-2 text-sm font-semibold text-cocoa/80">{b.address}</p>
                  <ul className="mt-2 text-sm font-medium text-cocoa/70">{b.hours.map((h) => <li key={h}>{h}</li>)}</ul>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => { setElegida(i); mapa.current?.scrollIntoView({ block: 'nearest', behavior: reduced() ? 'auto' : 'smooth' }) }}
                      aria-pressed={sel === i}
                      className={`inline-flex min-h-11 items-center rounded-full px-4 text-sm font-extrabold uppercase ${PRESS} ${FOCUS} ${sel === i ? 'bg-cocoa text-white' : 'bg-cocoa/[0.06] text-cocoa hover:bg-cocoa/10'}`}
                    >
                      Ver en el mapa
                    </button>
                    {b.tel && (
                      <a href={`tel:+${b.tel}`} className={`inline-flex min-h-11 items-center rounded-full bg-cocoa/[0.06] px-4 text-sm font-extrabold uppercase text-cocoa hover:bg-cocoa/10 ${PRESS} ${FOCUS}`}>
                        Llamar
                      </a>
                    )}
                    <a
                      href={comoLlegar(b)}
                      target="_blank"
                      rel="noreferrer"
                      className={`inline-flex min-h-11 items-center rounded-full bg-ember px-4 text-sm font-extrabold uppercase text-white hover:bg-flame ${PRESS} ${FOCUS}`}
                    >
                      Cómo llegar
                    </a>
                  </div>
                </article>
              </li>
            ))}
          </ul>
          {/* En celular el mapa va arriba para que se vea la sucursal marcada */}
          <div ref={mapa} className="reveal order-first scroll-mt-20 overflow-hidden rounded-3xl shadow-lg ring-1 ring-cocoa/10 md:order-none md:sticky md:top-20">
            <iframe
              key={s.name}
              title={`Mapa de Chillin Wings, ${s.name}`}
              // Buscar por nombre + dirección hace que Google marque la ficha del local, no solo el punto.
              src={`https://maps.google.com/maps?q=${encodeURIComponent(s.mapa ?? `Chillin Wings, ${s.address}`)}&z=16&output=embed`}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="block aspect-[4/3] w-full border-0 md:aspect-square"
            />
          </div>
        </div>
      </div>
    </Section>
  )
}

// inner: para las secciones que van en media pantalla (Postres | Bebidas) y deben alinear con las demás.
function Section({ id, className = '', inner = '', children }: { id: string; className?: string; inner?: string; children: ReactNode }) {
  return (
    <section id={id} className={`px-5 py-12 sm:py-20 ${className}`}>
      <div className={`mx-auto max-w-5xl ${inner}`}>{children}</div>
    </section>
  )
}

// Marca la sección visible, desliza la píldora roja hasta su acceso y lo mantiene a la vista en la barra.
function useActiveSection(nav: React.RefObject<HTMLDivElement | null>) {
  const [active, setActive] = useState('paquetes')
  const visto = useRef(active)
  // Al tocar un acceso la píldora va directo a él: no brinca por las secciones que pasan mientras baja la página.
  const destino = useRef('')
  const espera = useRef(0)
  const soltar = () => {
    clearTimeout(espera.current)
    if (!destino.current) return
    const r = document.getElementById(destino.current)?.getBoundingClientRect()
    destino.current = ''
    // Si el cliente frenó antes de llegar, se marca la sección donde se quedó.
    if (!r || r.top > innerHeight / 2 || r.bottom < innerHeight * 0.45) setActive(visto.current)
  }
  // Respaldo de scrollend: si ya estaba ahí no hay scroll, y los Safari de antes no avisan que terminó.
  const alMover = () => {
    if (!destino.current) return
    clearTimeout(espera.current)
    espera.current = window.setTimeout(soltar, 500)
  }
  const ir = (id: string) => { destino.current = id; setActive(id); alMover() }
  useEffect(() => {
    addEventListener('scroll', alMover, { passive: true })
    addEventListener('scrollend', soltar)
    return () => { removeEventListener('scroll', alMover); removeEventListener('scrollend', soltar); clearTimeout(espera.current) }
    // Solo tocan refs y setActive: sirven los del primer render.
  }, [])
  useEffect(() => {
    const io = new IntersectionObserver(
      // Postres y Bebidas comparten fila en escritorio: si entran juntas, gana la primera.
      (entries) => {
        const hit = entries.find((e) => e.isIntersecting)
        if (!hit) return
        visto.current = hit.target.id
        if (!destino.current) setActive(hit.target.id)
      },
      { rootMargin: '-45% 0px -50% 0px' },
    )
    NAV.forEach(([id]) => { const el = document.getElementById(id); if (el) io.observe(el) })
    return () => io.disconnect()
  }, [])
  useEffect(() => {
    const list = nav.current
    // El <li>, no el enlace: el enlace se encoge al presionarlo y la medida saldría chica.
    const chip = list?.querySelector(`[data-id="${active}"]`)?.parentElement
    const pista = list?.querySelector('ul')
    const pildora = list?.querySelector<HTMLElement>('.nav-pill')
    if (!list || !chip || !pista || !pildora) return
    const medir = () => {
      const c = chip.getBoundingClientRect(), p = pista.getBoundingClientRect()
      pildora.style.clipPath = `inset(0 ${p.right - c.right}px 0 ${c.left - p.left}px round 9999px)`
    }
    medir()
    const { left, width } = chip.getBoundingClientRect()
    const centro = list.getBoundingClientRect().left + list.clientWidth / 2
    list.scrollBy({ left: left + width / 2 - centro, behavior: reduced() ? 'auto' : 'smooth' })
    // La letra llega después y cambia el ancho de los accesos.
    const ro = new ResizeObserver(medir)
    ro.observe(pista)
    return () => ro.disconnect()
  }, [active, nav])
  return [active, ir] as const
}

// Aparición al entrar en pantalla, una sola vez. Sin JS todo queda visible.
// Se vuelve a buscar cuando cambia el menú: un platillo nuevo en la hoja llega después y si no se quedaría invisible.
function useReveal(menu: Menu) {
  useEffect(() => {
    document.documentElement.classList.add('js-reveal')
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (!e.isIntersecting) return
        e.target.classList.add('is-in')
        io.unobserve(e.target)
      }),
      { rootMargin: '0px 0px -10% 0px' },
    )
    document.querySelectorAll('.reveal:not(.is-in)').forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [menu])
}

// La barra está pegada cuando el marcador justo encima de ella ya pasó arriba de la pantalla. Cuenta su posición,
// no solo si se ve: con la portada a pantalla completa empieza en el borde de abajo, también fuera de la vista.
// El margen de abajo hace que avise aunque se salte directo de la portada a una sección.
function useStuck(sentinel: React.RefObject<HTMLDivElement | null>) {
  const [stuck, setStuck] = useState(false)
  useEffect(() => {
    if (!sentinel.current) return
    const io = new IntersectionObserver(([e]) => setStuck(e.boundingClientRect.top < 0), { rootMargin: '0px 0px 100% 0px' })
    io.observe(sentinel.current)
    return () => io.disconnect()
  }, [sentinel])
  return stuck
}

// Vasitos recortados de la historia "Elige tu favorita" (public/img/salsas); Naranja y Lemon Pepper no salían
// ahí y se hicieron con Magnific tomando de referencia los demás. La primera palabra del nombre manda:
// "Mango Habanero" es mango. Una salsa nueva sin foto se dibuja como un vasito del color de picor.
const VASOS = ['salsa', 'chillin', 'habanero', 'mango', 'pina', 'tamarindo', 'chipotle', 'bbq', 'naranja', 'lemon', 'ranch', 'queso']
const ARCHIVO: Record<string, string> = { salsa: 'chillin', mango: 'mango-habanero', pina: 'pina-habanero', lemon: 'lemon-pepper' }
const vaso = (name: string) => {
  const k = fold(name).split(' ')[0]
  return VASOS.includes(k) ? `${import.meta.env.BASE_URL}img/salsas/${ARCHIVO[k] ?? k}.webp` : undefined
}

function Vasito({ name, color }: { name: string; color?: string }) {
  const src = vaso(name)
  const size = 'size-[4.5rem] sm:size-20'
  if (src) return <img src={src} alt="" width={320} height={320} loading="lazy" className={`${size} shrink-0 drop-shadow-[0_6px_8px_rgb(61_11_11/0.22)]`} />
  if (!color) return null
  return (
    <span aria-hidden="true" className={`${size} block shrink-0 rounded-full bg-white p-[7%] shadow-[0_6px_14px_rgb(61_11_11/0.18)]`}>
      <span className="block size-full rounded-full shadow-[inset_0_3px_6px_rgb(0_0_0/0.3)]" style={{ backgroundColor: color }} />
    </span>
  )
}

export default function App() {
  const menu = useMenu()
  const { paquetes, wings, boneless, salsas, extras, sides, postres, bebidas } = menu
  const mejorAlita = wings.length > 1 ? Math.min(...wings.map((w) => w.price / Number(w.size)).filter((x) => x > 0)) : undefined
  const navRef = useRef<HTMLDivElement>(null)
  const sentinelRef = useRef<HTMLDivElement>(null)
  const [active, irA] = useActiveSection(navRef)
  const stuck = useStuck(sentinelRef)
  const ubicacion = useUbicacion()
  const punto = donde(ubicacion.yo)
  // Las llamadas van a la sucursal más cercana; mientras no sepamos dónde está el cliente, a la lista de sucursales.
  const ahora = useAhora()
  const contestan = conTel.filter((b) => !cerrada(b, ahora))
  const tuya = punto ? contestan[masCercana(punto, contestan)] : undefined
  const horario = general(ahora)
  const llamar = tuya ? `tel:+${tuya.tel}` : '#sucursales'
  useReveal(menu)

  return (
    <CartProvider menu={menu} ubicacion={ubicacion}>
    <VistaProvider menu={menu}>
    <main className="bg-paper text-cocoa">
      {/* HERO: se queda fija mientras el menú sube por encima. Al bajar, la foto se acerca y se oscurece y el
          logo y el texto suben y se desvanecen (.hero-zoom, .hero-dim, .hero-out en index.css) */}
      <section className="sticky top-0 isolate overflow-hidden bg-cocoa text-white motion-reduce:relative">
        <div className="hero-zoom absolute inset-0 -z-20">
          <img src={local.src} alt={local.alt} fetchPriority="high" className="hero-photo absolute inset-0 size-full object-cover object-[28%_35%]" />
        </div>
        {/* Oscurece abajo (y a la derecha en escritorio) para que el texto se lea sobre el cielo */}
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-t from-cocoa via-cocoa/50 via-35% to-transparent md:bg-gradient-to-l md:from-cocoa/95 md:via-cocoa/45 md:via-45%" />
        <div aria-hidden="true" className="hero-dim absolute inset-0 -z-10 bg-cocoa opacity-0" />
        <h1 className="hero-in absolute left-5 top-5 sm:left-8 sm:top-8">
          <img src={logo} alt="Chillin Wings" width={320} height={320} className="hero-out size-20 drop-shadow-[0_8px_16px_rgb(0_0_0/0.45)] sm:size-28" />
        </h1>
        {/* Abajo deja lugar al indicador para bajar */}
        <div className="mx-auto flex min-h-svh max-w-5xl flex-col justify-end px-5 pb-24 md:items-end md:justify-center md:pb-16">
          <div className="hero-out md:max-w-sm">
            <p className="hero-in text-xs font-bold uppercase tracking-[0.3em] text-sun" style={stagger(0)}>Est. 2010 · Nogales, Sonora</p>
            <p className="hero-in mt-3 text-2xl font-bold text-white" style={stagger(1)}>
              Alitas, boneless y panchas bañadas en {salsas.length} salsas de la casa. Contigo desde 2010.
            </p>
            {/* En pantallas muy bajitas no cabe: la portada está fija y lo que no entra no se alcanza a ver */}
            <p className="hero-in mt-4 flex flex-wrap gap-2 [@media(max-height:600px)]:hidden" style={stagger(2)}>
              {horario && <EstadoPill {...horario} className="bg-black/45" />}
              <span className="rounded-full bg-black/45 px-2.5 py-1 text-xs font-extrabold">Envío a domicilio {money(ENVIO)}</span>
            </p>
            <div className="hero-in mt-5 flex flex-wrap gap-3" style={stagger(3)}>
              <PedirButton className={`inline-flex min-h-12 items-center rounded-full bg-white px-7 font-extrabold uppercase text-ember shadow-lg shadow-ember/30 hover:bg-paper ${PRESS} ${FOCUS}`} />
              <a href="#paquetes" className={`inline-flex min-h-12 items-center rounded-full border-2 border-white/80 px-7 font-extrabold uppercase hover:bg-white/10 ${PRESS} ${FOCUS}`}>
                Ver menú
              </a>
              <a href={llamar} className={`inline-flex min-h-12 items-center rounded-full border-2 border-white/80 px-7 font-extrabold uppercase hover:bg-white/10 ${PRESS} ${FOCUS}`}>
                Llamar
              </a>
            </div>
          </div>
        </div>
        {/* Indicador para bajar: el punto baja como la rueda de un mouse; se desvanece al empezar a bajar (.scroll-cue) */}
        <div aria-hidden="true" className="scroll-cue pointer-events-none absolute inset-x-0 bottom-5 flex justify-center">
          <div className="hero-in flex flex-col items-center gap-1.5 text-white/80" style={stagger(6)}>
            <span className="flex h-9 w-[1.375rem] justify-center rounded-full border-2 border-current pt-1.5">
              <span className="scroll-dot size-1.5 rounded-full bg-current" />
            </span>
            <span className="text-[0.625rem] font-bold uppercase tracking-[0.25em]">Desliza</span>
          </div>
        </div>
      </section>

      {/* El menú sube por encima de la portada como una hoja */}
      <div className="relative z-10 rounded-t-[2rem] bg-paper shadow-[0_-24px_48px_-12px_rgb(0_0_0/0.45)]">
      {/* NAV: escondida sobre la portada; baja con animación al pasarla (.cat-nav en index.css) */}
      <div ref={sentinelRef} aria-hidden="true" />
      <nav aria-label="Categorías del menú" data-stuck={stuck || undefined} className="cat-nav sticky top-0 z-20 border-b border-cocoa/10 bg-paper/95">
        <div aria-hidden="true" className="stuck-shadow pointer-events-none absolute inset-0 -z-10" />
        <div ref={navRef} className="mx-auto max-w-5xl snap-x overflow-x-auto px-5 py-2.5 [scrollbar-width:none]">
        <div className="relative w-max">
        <ul className="flex gap-2">
          {NAV.map(([id, label], i) => (
            <li key={id} className="snap-start" style={stagger(i)}>
              <a
                href={`#${id}`}
                data-id={id}
                onClick={() => irA(id)}
                aria-current={active === id ? 'true' : undefined}
                className={`flex min-h-11 items-center whitespace-nowrap rounded-full px-4 text-sm font-extrabold uppercase text-cocoa/75 hover:bg-cocoa/5 ${PRESS} ${FOCUS}`}
              >
                {label}
              </a>
            </li>
          ))}
        </ul>
        {/* La píldora: una copia en rojo de los accesos, recortada al activo. Al moverse el recorte, la letra cambia de color justo a su paso */}
        <div aria-hidden="true" className="nav-pill pointer-events-none absolute inset-0 flex gap-2 bg-ember text-sm font-extrabold uppercase text-white">
          {NAV.map(([id, label]) => <span key={id} className="flex items-center whitespace-nowrap px-4">{label}</span>)}
        </div>
        </div>
        </div>
      </nav>

      <MenuSearch menu={menu} />

      {/* PAQUETES */}
      <Section id="paquetes" className="bg-white">
        <Heading kicker="pa' compartir" title="Paquetes" />
        <p className="-mt-4 mb-5 text-sm font-semibold text-cocoa/70">Toca la foto para ver qué lleva.</p>
        <ul className="grid gap-x-10 lg:grid-cols-2">
          {paquetes.map((p, i) => (
            <Row key={p.name} item={p} i={i % 4} paquete>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <Personas desc={p.desc} />
                {ahorro(menu, p) > 0 && <p className="rounded-full bg-gold/30 px-2 py-1 text-xs font-extrabold uppercase">Ahorras {money(ahorro(menu, p))}</p>}
              </div>
            </Row>
          ))}
        </ul>
      </Section>

      {/* WINGS & BONELESS: cada uno con su canasta al lado (en celular, debajo) */}
      <Section id="wings" className="bg-ember text-white">
        <div className="grid items-center gap-10 md:grid-cols-[1.1fr_1fr]">
          <div>
            <Heading kicker="las de siempre" title="Wings" light />
            <ul>
              {wings.map((w, i) => (
                <li key={w.size} id={ancla(`Wings ${w.size} ${w.unit}`)} style={stagger(i)} className="reveal flex scroll-mt-4 items-center justify-between gap-3 rounded-xl border-b border-dashed border-white/35 py-3 last:border-0">
                  <div>
                    <p className="text-4xl font-black leading-none tabular-nums">{w.size}<span className="ml-1 text-base font-bold uppercase text-white">{w.unit}</span></p>
                    {porAlita(w) && (
                      <p className="mt-1.5 flex flex-wrap items-center gap-1.5 text-sm font-bold tabular-nums">
                        {porAlita(w)} c/u
                        {w.price / Number(w.size) === mejorAlita && <span className="rounded-full bg-gold px-2 py-0.5 text-[0.6875rem] font-extrabold uppercase text-cocoa">Rinde más</span>}
                      </p>
                    )}
                  </div>
                  <span className="flex shrink-0 items-center gap-2">
                    <Price value={w.price} invert />
                    <AddButton name="Wings" opcion={{ label: `${w.size} ${w.unit}`, price: w.price }} salsa light compact />
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-4"><VerButton name="Wings" light /></div>
          </div>
          <Flotando foto={floating.wings} />
          <div>
            <h3 className="reveal text-3xl font-black uppercase">Boneless</h3>
            <ul className="mt-2">
              {boneless.map((b, i) => (
                <li key={b.size} id={ancla(`Boneless ${b.size} ${b.unit}`)} style={stagger(i)} className="reveal flex scroll-mt-4 items-center justify-between gap-3 rounded-xl border-b border-dashed border-white/35 py-3 last:border-0">
                  <p className="text-4xl font-black leading-none tabular-nums">{b.size}<span className="ml-1 text-base font-bold uppercase text-white">{b.unit}</span></p>
                  <span className="flex shrink-0 items-center gap-2">
                    <Price value={b.price} invert />
                    <AddButton name="Boneless" opcion={{ label: `${b.size} ${b.unit}`, price: b.price }} salsa light compact />
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-4"><VerButton name="Boneless" light /></div>
          </div>
          {/* Medio ciclo desfasada: las dos canastas no suben y bajan al mismo tiempo */}
          <Flotando foto={floating.boneless} className="[animation-delay:-3s]" />
        </div>
      </Section>

      {/* SALSAS */}
      <Section id="salsas">
        <Heading kicker="elige tu nivel" title="Salsas" />
        <div className="reveal">
          <div className="mb-2 flex justify-between text-xs font-bold uppercase tracking-widest text-cocoa/70">
            <span>Más picante</span><span>Más suave</span>
          </div>
          <div className="heat-bar h-3 rounded-full bg-gradient-to-r from-ember via-flame to-gold" />
          {/* Filas centradas: cuadra con las salsas que traiga la hoja (10 caben en una fila en escritorio) */}
          <ul className="mt-8 flex flex-wrap justify-center gap-x-4 gap-y-6 lg:gap-x-0 xl:gap-x-1">
            {salsas.map((s, i) => (
              <li key={s.name} id={ancla(`Salsa ${s.name}`)} className="reveal scroll-mt-4 rounded-2xl" style={stagger(i)}>
                <div className="flex w-20 flex-col items-center gap-2 text-center sm:w-24">
                  <Vasito name={s.name} color={s.color} />
                  <span className="text-xs font-extrabold uppercase leading-tight">{s.name}</span>
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-center text-sm font-bold text-cocoa/70">Elige la tuya para tus alitas, boneless, paquetes o panchas.</p>
        </div>
        {/* Lo que sí se cobra va aparte, para que nadie agregue una salsa extra creyendo que elige la de sus alitas */}
        <div className="reveal mt-10">
          <h3 className="text-2xl font-black uppercase">¿Quieres extra?</h3>
          {/* En celular, filas como las de Bebidas; desde sm, centrados bajo su vasito como las salsas de arriba */}
          <ul className="mt-2 grid gap-x-3 sm:mt-6 sm:grid-cols-3">
            {extras.map((e) => (
              <li key={e.name} id={ancla(e.name)} className="flex scroll-mt-4 items-center justify-between gap-2 rounded-xl border-b border-dashed border-cocoa/15 py-3 last:border-0 max-[374px]:flex-wrap sm:flex-col sm:justify-start sm:gap-3 sm:border-0">
                <span className="flex min-w-0 items-center gap-3 font-extrabold uppercase sm:flex-col sm:gap-2 sm:text-center"><Vasito name={e.name} /><span>{e.name}{e.desc && opciones(e).length < 2 && <span className="block text-xs font-bold text-ember">{e.desc}</span>}</span></span>
                <span className="ml-auto flex max-w-40 flex-wrap items-center justify-end gap-2 max-[374px]:max-w-none min-[375px]:shrink-0 sm:ml-0 sm:max-w-none sm:shrink sm:justify-center"><Price value={e.price} /><Agregar item={e} salsa={/^salsa/i.test(e.name)} light /></span>
              </li>
            ))}
          </ul>
        </div>
      </Section>

      {/* SIDES */}
      <Section id="sides" className="bg-white">
        <Heading kicker="pa' acompañar" title="Sides" />
        <ul className="grid gap-x-10 lg:grid-cols-2">{sides.map((s, i) => <Row key={s.name} item={s} i={i % 4} side />)}</ul>
      </Section>

      {/* POSTRES + BEBIDAS: en escritorio cada una en media pantalla, alineadas con el resto */}
      <div className="grid md:grid-cols-2">
        <Section id="postres" inner="md:mr-0 md:max-w-[30.75rem]">
          <Heading kicker="el toque dulce" title="Postres" />
          <ul>{postres.map((p, i) => <Row key={p.name} item={p} i={i} />)}</ul>
        </Section>
        <Section id="bebidas" className="bg-cocoa/[0.04]" inner="md:ml-0 md:max-w-[30.75rem]">
          <Heading kicker="bien frías" title="Bebidas" />
          <ul>
              {bebidas.map((b, i) => (
                <li key={b.name} id={ancla(b.name)} style={stagger(i % 5)} className="reveal flex scroll-mt-4 rounded-xl items-center justify-between gap-2 max-[374px]:flex-wrap border-b border-dashed border-cocoa/15 py-2.5 last:border-0">
                  <span className="flex min-w-0 items-center gap-3">
                    <Thumb item={b} className="size-[4.5rem] rounded-2xl" />
                    <span className="text-sm font-extrabold uppercase">{b.name}{detalle(b) && <span className="mt-0.5 block text-xs font-semibold normal-case text-cocoa/70">{detalle(b)}</span>}{b.jarra && <span className="mt-0.5 block text-ember">Jarra {money(b.jarra)}</span>}</span>
                  </span>
                  <span className="ml-auto flex max-w-40 flex-wrap items-center justify-end gap-2 max-[374px]:max-w-none min-[375px]:shrink-0">
                    <Price value={b.price} />
                    <Agregar item={b} light />
                  </span>
                </li>
              ))}
          </ul>
        </Section>
      </div>

      <Sucursales ubicacion={ubicacion} />
      </div>
    </main>

      {/* FOOTER: cómo pedir. A domicilio, solo por WhatsApp al número principal; para recoger, se llama a la sucursal
          (marca la más cercana si ya sabemos dónde está el cliente). El espacio de abajo deja libre la barra del pedido. */}
      <footer className="bg-cocoa px-5 pb-28 pt-16 text-white">
        <div className="mx-auto grid max-w-5xl gap-12 md:grid-cols-2 lg:grid-cols-[0.9fr_1fr_1fr] lg:gap-10">
          <div className="md:col-span-2 lg:col-span-1">
            <img src={logotipo} alt="Chillin Wings" width={560} height={354} loading="lazy" className="h-auto w-60" />
            <p className="mt-4 max-w-xs text-sm font-medium text-white/75">
              Alitas, boneless y panchas bañadas en salsas de la casa. Nogales, Sonora, desde 2010.
            </p>
            <div className="mt-5 flex gap-2">
              {[[IG, 'Instagram', ICON.instagram], [FB, 'Facebook', ICON.facebook]].map(([href, label, d]) => (
                <a key={label} href={href} target="_blank" rel="noreferrer" aria-label={label} title={label} className={`grid size-12 place-items-center rounded-full bg-white/10 hover:bg-white/20 ${PRESS} ${FOCUS}`}>
                  <Svg d={d} className="size-5" />
                </a>
              ))}
            </div>
          </div>

          <section aria-labelledby="pie-domicilio">
            <p className="font-script text-2xl text-sun">te lo llevamos</p>
            <h2 id="pie-domicilio" className="font-display text-3xl font-black uppercase leading-none">A domicilio</h2>
            <p className="mt-3 max-w-xs text-sm font-medium text-white/75">Solo por WhatsApp, al número de nuestra sucursal principal.</p>
            <a href={`https://wa.me/${WHATSAPP}`} target="_blank" rel="noreferrer" className={`mt-4 flex w-fit items-center gap-3 rounded-full py-1 pr-3 font-display text-2xl font-black tabular-nums hover:text-sun ${FOCUS}`}>
              <span className="grid size-11 place-items-center rounded-full bg-[#15803d]"><Svg d={ICON.chat} className="size-5" /></span>
              <span><span className="sr-only">WhatsApp </span>{fmtTel(WHATSAPP)}</span>
            </a>
            <PedirButton className={`mt-4 inline-flex min-h-12 items-center rounded-full bg-white px-7 font-extrabold uppercase text-ember hover:bg-paper ${PRESS} ${FOCUS}`} />
          </section>

          <section aria-labelledby="pie-recoger">
            <p className="font-script text-2xl text-sun">pasa por él</p>
            <h2 id="pie-recoger" className="font-display text-3xl font-black uppercase leading-none">Para recoger</h2>
            <p className="mt-3 max-w-xs text-sm font-medium text-white/75">Llama a tu sucursal más cercana y pasa por tu pedido.</p>
            <ul className="mt-2 divide-y divide-white/10">
              {conTel.map((b) => (
                <li key={b.name}>
                  <a href={`tel:+${b.tel}`} className={`group flex items-center gap-3 rounded-xl py-2.5 ${FOCUS}`}>
                    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white/10 transition-colors group-hover:bg-ember"><Svg d={ICON.phone} /></span>
                    <span className="min-w-0">
                      <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm font-extrabold uppercase">
                        <span><span className="sr-only">Llamar a </span>{b.name}</span>
                        {b === tuya && <span className="rounded-full bg-gold px-2 py-0.5 text-[0.6875rem] text-cocoa">La más cercana</span>}
                      </span>
                      <span className="block text-sm font-semibold tabular-nums text-white/70 group-hover:text-sun">{fmtTel(b.tel)}</span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
            <a href="#sucursales" className={`mt-2 inline-flex min-h-11 items-center gap-1 rounded-full text-sm font-extrabold uppercase text-sun underline-offset-4 hover:underline ${FOCUS}`}>
              Horarios y cómo llegar <Svg d={ICON.next} />
            </a>
          </section>
        </div>
        <p className="mx-auto mt-14 max-w-5xl border-t border-white/10 pt-6 text-xs font-semibold text-white/60">
          © {YEAR} Chillin Wings · Nogales, Sonora · <EnlaceAviso className="inline-block py-3 text-white/80 hover:text-sun" />
        </p>
      </footer>
    </VistaProvider>
    </CartProvider>
  )
}
