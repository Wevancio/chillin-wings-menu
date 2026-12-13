import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { comoLlegar, conTel, floating, fmtKm, fmtTel, fotoDe, km, local, logo, logotipo, masCercana, personas, sucursales, views, WHATSAPP, type Item } from '@/menu'
import { AddButton, CartProvider, PedirButton, conSalsa, opciones, useCart } from '@/pedido'
import { useMenu, type Menu } from '@/sheet'
import { donde, useUbicacion, type UbicacionApi } from '@/ubicacion'
import { FOCUS, ICON, PRESS, Price, Svg, money, reduced, stagger } from '@/ui'
import { VerButton, VistaProvider } from '@/vista'

const NAV = [
  ['paquetes', 'Paquetes'],
  ['wings', 'Wings'],
  ['salsas', 'Salsas'],
  ['sides', 'Sides'],
  ['postres', 'Postres'],
  ['bebidas', 'Bebidas'],
  ['sucursales', 'Sucursales'],
] as const

const IG = 'https://www.instagram.com/chillinwingsnogales/'
const FB = 'https://www.facebook.com/chillinwingsnogales'
const YEAR = new Date().getFullYear()


// Foto del producto; si aún no hay, un recuadro que lo dice. alt vacío: el nombre ya va junto a ella.
function Thumb({ name, className = '' }: { name: string; className?: string }) {
  const src = fotoDe(name)
  if (src) return <img src={src} alt="" loading="lazy" decoding="async" className={`shrink-0 object-contain ${className}`} />
  return (
    <span className={`flex shrink-0 flex-col items-center justify-center gap-1 border-2 border-dashed border-cocoa/15 bg-paper text-center text-cocoa/70 ${className}`}>
      <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 7h3l2-2h6l2 2h3v12H4z" /><circle cx="12" cy="13" r="3.5" /></svg>
      <span className="px-0.5 text-[0.6rem] font-bold uppercase leading-tight tracking-tight">Foto pendiente</span>
    </span>
  )
}

// Para cuántas personas alcanza un paquete: sale de su descripción (personas() en menu.ts).
function Personas({ desc }: { desc?: string }) {
  const label = personas(desc)
  if (!label) return null
  return (
    <p className="mt-2 inline-flex w-fit items-center gap-1.5 rounded-full bg-paper px-2.5 py-1 text-xs font-extrabold uppercase text-cocoa">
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
      <h2 className={`font-display text-5xl font-black uppercase leading-none tracking-tight sm:text-6xl ${light ? 'text-white' : 'text-cocoa'}`}>
        {title}
      </h2>
    </header>
  )
}

// Ver qué lleva (si tiene vista) + un botón de agregar por cada tamaño.
function Acciones({ item, className = 'mt-3' }: { item: Item; className?: string }) {
  const salsa = conSalsa(`${item.name} ${item.desc ?? ''}`)
  if (!views[item.name] && !opciones(item).length) return null
  return (
    <div className={`flex flex-wrap gap-2 ${className}`}>
      <VerButton name={item.name} />
      {opciones(item).map((o) => <AddButton key={o.label} name={item.name} opcion={o} salsa={salsa} />)}
    </div>
  )
}

// Botón(es) + de las listas cortas (bebidas, extras): nada si está "En sucursal"; con etiqueta si hay dos tamaños.
// salsa: en el pedido se elige el sabor (la salsa extra).
function Agregar({ item, salsa }: { item: Item; salsa?: boolean }) {
  return opciones(item).map((o) => <AddButton key={o.label} name={item.name} opcion={o} compact={!o.label} salsa={salsa} />)
}

function Row({ item, i }: { item: Item; i: number }) {
  // Un solo botón cabe junto al texto; dos o más bajan a todo lo ancho en filas angostas.
  const uno = (views[item.name] ? 1 : 0) + opciones(item).length <= 1
  return (
    // @container: los botones se acomodan según el ancho de la fila, no de la pantalla (Sides va en 2 columnas).
    <li className="reveal @container border-b border-dashed border-cocoa/15 py-5 last:border-0" style={stagger(i)}>
      <div className="grid grid-cols-[4.5rem_1fr] items-start gap-x-4 gap-y-3 @md:grid-cols-[6rem_1fr]">
        <Thumb name={item.name} className={`size-[4.5rem] rounded-2xl @md:size-24 ${uno ? 'row-span-2' : '@md:row-span-2'}`} />
        <div className="min-w-0">
          <div className="flex items-start justify-between gap-3">
            <h3 className="min-w-0 font-display text-lg font-extrabold uppercase leading-tight text-cocoa">{item.name}</h3>
            <Price value={item.price} />
          </div>
          {item.tag && <span className="mt-1.5 inline-block whitespace-nowrap rounded-full bg-gold px-2 py-0.5 text-[0.65rem] font-bold uppercase text-cocoa">{item.tag}</span>}
          {item.desc && <p className="mt-1 text-sm font-medium text-cocoa/70">{item.desc}</p>}
        </div>
        <Acciones item={item} className={uno ? 'col-start-2' : 'col-span-2 @md:col-span-1 @md:col-start-2'} />
      </div>
    </li>
  )
}

// Todo lo que se puede buscar, con la sección a la que lleva.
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
          placeholder="Busca: boneless, queso, mango…"
          className="min-h-12 w-full rounded-full bg-white pl-12 pr-5 text-base font-semibold text-cocoa shadow-sm ring-1 ring-cocoa/10 placeholder:text-cocoa/45 outline-none focus-visible:ring-4 focus-visible:ring-gold"
        />
      </label>
      <p aria-live="polite" className="sr-only">{terms.length ? `${hits.length} resultados` : ''}</p>
      {terms.length > 0 && (
        <div className="mt-3 rounded-3xl bg-white p-2 shadow-sm ring-1 ring-cocoa/5">
          {hits.length ? (
            <ul>
              {hits.map((h) => (
                <li key={`${h.sec}-${h.name}`}>
                  <a href={`#${h.sec}`} onClick={() => setQ('')} className={`flex items-center gap-3 rounded-2xl px-3 py-3 hover:bg-cocoa/5 ${FOCUS}`}>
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
  const cerca = punto ? masCercana(punto) : -1
  const sel = elegida ?? Math.max(cerca, 0)
  const s = sucursales[sel]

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
              title={`Mapa de la sucursal ${s.name}`}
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
    <section id={id} className={`px-5 py-16 sm:py-20 ${className}`}>
      <div className={`mx-auto max-w-5xl ${inner}`}>{children}</div>
    </section>
  )
}

// Marca la sección visible y mantiene su chip a la vista en la barra.
function useActiveSection(nav: React.RefObject<HTMLUListElement | null>) {
  const [active, setActive] = useState('paquetes')
  useEffect(() => {
    const io = new IntersectionObserver(
      // Postres y Bebidas comparten fila en escritorio: si entran juntas, gana la primera.
      (entries) => { const hit = entries.find((e) => e.isIntersecting); if (hit) setActive(hit.target.id) },
      { rootMargin: '-45% 0px -50% 0px' },
    )
    NAV.forEach(([id]) => { const el = document.getElementById(id); if (el) io.observe(el) })
    return () => io.disconnect()
  }, [])
  useEffect(() => {
    const list = nav.current
    const chip = list?.querySelector<HTMLElement>(`[data-id="${active}"]`)
    if (!list || !chip) return
    const left = chip.offsetLeft - (list.clientWidth - chip.offsetWidth) / 2
    list.scrollTo({ left, behavior: reduced() ? 'auto' : 'smooth' })
  }, [active, nav])
  return active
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

function Vasito({ name, color, small }: { name: string; color?: string; small?: boolean }) {
  const src = vaso(name)
  const size = small ? 'size-10' : 'size-[4.5rem] sm:size-20'
  if (src) return <img src={src} alt="" width={320} height={320} loading="lazy" className={`${size} shrink-0 drop-shadow-[0_6px_8px_rgb(61_11_11/0.22)]`} />
  if (!color) return null
  return (
    <span aria-hidden="true" className={`${size} block shrink-0 rounded-full bg-white p-[7%] shadow-[0_6px_14px_rgb(61_11_11/0.18)]`}>
      <span className="block size-full rounded-full shadow-[inset_0_3px_6px_rgb(0_0_0/0.3)]" style={{ backgroundColor: color }} />
    </span>
  )
}

// Cada vasito agrega una salsa extra de ese sabor (en el pedido se puede cambiar). Con el cursor encima se levanta
// y aparece el + (index.css); al tocarlo brinca y el + cambia a palomita. Sin precio de salsa extra, solo se muestra.
function Salsa({ name, color, extra }: { name: string; color?: string; extra?: Item }) {
  const { agregar } = useCart()
  const [ok, setOk] = useState(false)
  useEffect(() => { if (!ok) return; const t = setTimeout(() => setOk(false), 1200); return () => clearTimeout(t) }, [ok])
  const op = extra && opciones(extra)[0]
  const cls = 'flex w-20 flex-col items-center gap-2 text-center sm:w-24'
  const nombre = <span className="text-xs font-extrabold uppercase leading-tight transition-colors group-hover/salsa:text-ember">{name}</span>
  if (!extra || !op) return <div className={cls}><Vasito name={name} color={color} />{nombre}</div>
  return (
    <button
      type="button"
      data-ok={ok || undefined}
      onClick={(e) => {
        agregar({ name: extra.name, opcion: op.label, price: op.price, salsa: name, conSalsa: true })
        setOk(true)
        // transform y no scale/rotate: así no choca con el hover, que usa esas propiedades
        if (!reduced()) e.currentTarget.querySelector('.vaso')?.animate(
          [{ transform: 'none' }, { transform: 'scale(1.18) rotate(12deg)' }, { transform: 'scale(0.96) rotate(-4deg)' }, { transform: 'none' }],
          { duration: 550, easing: 'ease-out' },
        )
      }}
      aria-label={`Agregar salsa extra ${name} al pedido, ${money(op.price)}`}
      className={`salsa-btn group/salsa rounded-2xl pb-1 ${cls} ${FOCUS}`}
    >
      <span className="vaso relative block">
        <Vasito name={name} color={color} />
        <span aria-hidden="true" className={`vaso-badge absolute -right-1 -top-1 grid size-7 place-items-center rounded-full text-white shadow-md ${ok ? 'bg-cocoa' : 'bg-ember'}`}>
          <Svg d={ok ? ICON.check : ICON.plus} className="size-4" />
        </span>
      </span>
      {nombre}
    </button>
  )
}

export default function App() {
  const menu = useMenu()
  const { paquetes, wings, boneless, salsas, extras, sides, postres, bebidas } = menu
  // La "Salsa extra" de la hoja (la que empieza con "Salsa"): los vasitos de Salsas la agregan con su sabor.
  const salsaExtra = extras.find((e) => /^salsa/i.test(e.name))
  const precioExtra = salsaExtra && opciones(salsaExtra)[0]?.price
  const navRef = useRef<HTMLUListElement>(null)
  const sentinelRef = useRef<HTMLDivElement>(null)
  const active = useActiveSection(navRef)
  const stuck = useStuck(sentinelRef)
  const ubicacion = useUbicacion()
  const punto = donde(ubicacion.yo)
  // Las llamadas van a la sucursal más cercana; mientras no sepamos dónde está el cliente, a la lista de sucursales.
  const tuya = punto ? conTel[masCercana(punto, conTel)] : undefined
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
            <div className="hero-in mt-7 flex flex-wrap gap-3" style={stagger(2)}>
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
        <ul ref={navRef} className="mx-auto flex max-w-5xl snap-x gap-2 overflow-x-auto px-5 py-2.5 [scrollbar-width:none]">
          {NAV.map(([id, label], i) => (
            <li key={id} className="snap-start" style={stagger(i)}>
              <a
                href={`#${id}`}
                data-id={id}
                aria-current={active === id ? 'true' : undefined}
                className={`flex min-h-11 items-center whitespace-nowrap rounded-full px-4 text-sm font-extrabold uppercase ${PRESS} ${FOCUS} ${
                  active === id ? 'bg-ember text-white shadow-md shadow-flame/30' : 'text-cocoa/75 hover:bg-cocoa/5'
                }`}
              >
                {label}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <MenuSearch menu={menu} />

      {/* PAQUETES */}
      <Section id="paquetes">
        <Heading kicker="pa' compartir" title="Paquetes" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {paquetes.map((p, i) => (
            <article
              key={p.name}
              style={stagger(i % 3)}
              className="reveal flex flex-col overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-cocoa/5 transition-[translate,box-shadow] duration-200 ease-snap hover:-translate-y-1 hover:shadow-lg motion-reduce:hover:translate-y-0"
            >
              {/* Foto de estudio sin fondo: completa, sobre un fondo claro, con su sombra */}
              <div className="bg-radial from-white from-40% to-paper [&>img]:drop-shadow-[0_12px_12px_rgb(61_11_11/0.22)]">
                <Thumb name={p.name} className="aspect-[16/9] w-full p-3 sm:aspect-[4/3]" />
              </div>
              <div className="flex flex-1 flex-col p-5">
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-xl font-black uppercase leading-tight">{p.name}</h3>
                <Price value={p.price} />
              </div>
              <Personas desc={p.desc} />
              <p className="mt-2 flex-1 text-sm font-medium text-cocoa/70">{p.desc}</p>
              <Acciones item={p} />
              {p.tag && <span className="mt-4 w-fit rounded-full bg-gold/25 px-3 py-1 text-xs font-bold uppercase text-cocoa">{p.tag}</span>}
              </div>
            </article>
          ))}
        </div>
      </Section>

      {/* WINGS & BONELESS: cada uno con su canasta al lado (en celular, debajo) */}
      <Section id="wings" className="bg-ember text-white">
        <div className="grid items-center gap-10 md:grid-cols-[1.1fr_1fr]">
          <div>
            <Heading kicker="las de siempre" title="Wings" light />
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-2">
              {wings.map((w, i) => (
                <div key={w.size} style={stagger(i)} className="reveal rounded-2xl bg-white/12 p-4 ring-1 ring-white/25">
                  <p className="text-4xl font-black leading-none tabular-nums">{w.size}<span className="ml-1 text-base font-bold uppercase text-white">{w.unit}</span></p>
                  <div className="mt-3 flex items-center justify-between gap-2">
                    <Price value={w.price} invert />
                    <AddButton name="Wings" opcion={{ label: `${w.size} ${w.unit}`, price: w.price }} salsa light compact />
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-4"><VerButton name="Wings" light /></div>
          </div>
          <Flotando foto={floating.wings} />
          <div>
            <h3 className="reveal text-3xl font-black uppercase">Boneless</h3>
            <div className="mt-4 grid grid-cols-2 gap-3">
              {boneless.map((b, i) => (
                <div key={b.size} style={stagger(i)} className="reveal rounded-2xl bg-white/12 p-4 ring-1 ring-white/25">
                  <p className="text-4xl font-black leading-none tabular-nums">{b.size}<span className="ml-1 text-base font-bold uppercase text-white">{b.unit}</span></p>
                  <div className="mt-3 flex items-center justify-between gap-2">
                    <Price value={b.price} invert />
                    <AddButton name="Boneless" opcion={{ label: `${b.size} ${b.unit}`, price: b.price }} salsa light compact />
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-4"><VerButton name="Boneless" light /></div>
          </div>
          {/* Medio ciclo desfasada: las dos canastas no suben y bajan al mismo tiempo */}
          <Flotando foto={floating.boneless} className="[animation-delay:-3s]" />
        </div>
      </Section>

      {/* SALSAS */}
      <Section id="salsas">
        <Heading kicker="elige tu nivel" title="Salsas" />
        <div className="reveal rounded-3xl bg-white p-5 shadow-sm ring-1 ring-cocoa/5 sm:p-8">
          <div className="mb-2 flex justify-between text-xs font-bold uppercase tracking-widest text-cocoa/70">
            <span>Más picante</span><span>Más suave</span>
          </div>
          <div className="heat-bar h-3 rounded-full bg-gradient-to-r from-ember via-flame to-gold" />
          {/* Filas centradas: cuadra con las salsas que traiga la hoja (9 caben en una fila en escritorio, 3×3 en celular) */}
          <ul className="mt-8 flex flex-wrap justify-center gap-x-4 gap-y-6 lg:gap-x-2">
            {salsas.map((s, i) => (
              <li key={s.name} className="reveal" style={stagger(i)}>
                <Salsa name={s.name} color={s.color} extra={salsaExtra} />
              </li>
            ))}
          </ul>
          {precioExtra ? (
            <p className="mt-6 text-center text-sm font-bold text-cocoa/70">¿Quieres salsa extra? Toca la que quieras: {money(precioExtra)} cada una.</p>
          ) : null}
          <ul className="mt-8 grid gap-3 sm:grid-cols-3">
            {extras.map((e) => (
              <li key={e.name} className="flex items-center justify-between rounded-2xl bg-paper px-4 py-3">
                <span className="flex items-center gap-3 font-extrabold uppercase"><Vasito name={e.name} small /><span>{e.name}{e.desc && <span className="block text-xs font-bold text-ember">{e.desc}</span>}</span></span>
                <span className="flex items-center gap-2"><Price value={e.price} /><Agregar item={e} salsa={e === salsaExtra} /></span>
              </li>
            ))}
          </ul>
        </div>
      </Section>

      {/* SIDES */}
      <Section id="sides" className="bg-white">
        <Heading kicker="pa' acompañar" title="Sides" />
        <ul className="grid gap-x-10 md:grid-cols-2">{sides.map((s, i) => <Row key={s.name} item={s} i={i % 4} />)}</ul>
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
                <li key={b.name} style={stagger(i % 5)} className="reveal flex items-center justify-between gap-2 border-b border-dashed border-cocoa/15 py-2.5 last:border-0">
                  <span className="flex min-w-0 items-center gap-3">
                    <Thumb name={b.name} className="size-[4.5rem] rounded-2xl" />
                    <span className="text-sm font-extrabold uppercase">{b.name}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-2">
                    <Price value={b.price} />
                    <Agregar item={b} />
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
          © {YEAR} Chillin Wings · Nogales, Sonora
        </p>
      </footer>
    </VistaProvider>
    </CartProvider>
  )
}
