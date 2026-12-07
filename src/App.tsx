import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { floating, km, local, masCercana, photos, sucursales, views, type Crop, type Item } from '@/menu'
import { useMenu, type Menu } from '@/sheet'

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
// Número de la página oficial de Facebook (Información de contacto).
const TEL = 'tel:+526313145324'

const money = (p: Item['price']) => `$${p}`

// Retraso escalonado para la aparición de cada elemento (ver .reveal en index.css).
const stagger = (i: number) => ({ '--i': i }) as CSSProperties

const PRESS = 'transition-[scale,background-color,color,box-shadow] duration-[120ms] ease-snap active:scale-[0.97] motion-reduce:active:scale-100'
const FOCUS = 'outline-none focus-visible:ring-4 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-cocoa'

// Recorta una zona de la foto de la carta sin procesar imágenes.
function Photo({ crop, className = '', priority }: { crop: Crop; className?: string; priority?: boolean }) {
  const [x0, y0, x1, y1] = crop.box
  const w = x1 - x0
  const h = y1 - y0
  return (
    <div className={`relative overflow-hidden ${className}`} style={{ aspectRatio: `${w * 1545} / ${h * 2000}` }}>
      <img
        src={crop.src}
        alt={crop.alt}
        loading={priority ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : 'auto'}
        decoding="async"
        className="absolute max-w-none"
        style={{ width: `${100 / w}%`, left: `${(-x0 / w) * 100}%`, top: `${(-y0 / h) * 100}%` }}
      />
    </div>
  )
}

function Heading({ kicker, title, light }: { kicker: string; title: string; light?: boolean }) {
  return (
    <header className="reveal mb-8">
      <p className={`font-script text-3xl ${light ? 'text-sun' : 'text-flame'}`}>{kicker}</p>
      <h2 className={`font-display text-5xl font-black uppercase leading-none tracking-tight sm:text-6xl ${light ? 'text-white' : 'text-cocoa'}`}>
        {title}
      </h2>
    </header>
  )
}

function Price({ value, invert }: { value: Item['price']; invert?: boolean }) {
  return (
    <span className={`shrink-0 rounded-lg px-2.5 py-1 font-display text-lg font-extrabold leading-none tabular-nums ${invert ? 'bg-white text-ember' : 'bg-ember text-white'}`}>
      {money(value)}
    </span>
  )
}

// Botón "Ver qué lleva" + ventana con la foto del producto y puntos que se tocan para ver cada ingrediente.
function ProductView({ name, light }: { name: string; light?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null)
  const [on, setOn] = useState<number | null>(null)
  const v = views[name]
  if (!v) return null
  const close = () => ref.current?.close()
  return (
    <>
      <button
        type="button"
        onClick={() => { setOn(null); ref.current?.showModal() }}
        className={`mt-3 inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-extrabold uppercase ${PRESS} ${FOCUS} ${light ? 'bg-white text-ember hover:bg-paper' : 'bg-cocoa/[0.06] text-ember hover:bg-cocoa/10'}`}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><circle cx="12" cy="12" r="3" /><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" /></svg>
        Ver qué lleva
      </button>
      <dialog
        ref={ref}
        aria-label={name}
        onClick={(e) => e.target === e.currentTarget && close()}
        className="product-view m-auto w-[min(40rem,calc(100%-1.5rem))] max-h-[calc(100svh-1.5rem)] overflow-y-auto rounded-[2rem] bg-white p-0 font-display text-cocoa shadow-2xl"
      >
        <div className="relative bg-white">
          <img src={v.src} alt={v.alt} className="block w-full" />
          {v.spots.map((s, i) => (
            <button
              key={s.label}
              type="button"
              aria-label={s.label}
              aria-pressed={on === i}
              onClick={() => setOn(on === i ? null : i)}
              className={`spot absolute isolate grid size-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full ${FOCUS}`}
              style={{ left: `${s.x}%`, top: `${s.y}%`, ...stagger(i) }}
            >
              <span className={`grid size-7 place-items-center rounded-full text-xs font-black ring-[3px] ring-white shadow-lg transition-[scale,background-color] duration-200 ease-snap ${on === i ? 'scale-110 bg-cocoa text-white' : 'bg-ember text-white'}`}>{i + 1}</span>
            </button>
          ))}
          {on !== null && (
            <p
              key={on}
              role="status"
              className={`spot-tip pointer-events-none absolute z-10 hidden sm:block max-w-[14rem] rounded-2xl bg-cocoa px-3 py-2 text-sm font-extrabold text-white shadow-xl ${v.spots[on].x > 55 ? '-translate-x-full' : ''}`}
              style={{ left: `calc(${v.spots[on].x}% ${v.spots[on].x > 55 ? '- 1.75rem' : '+ 1.75rem'})`, top: `calc(${v.spots[on].y}% - 1.1rem)` }}
            >
              {v.spots[on].label}
            </p>
          )}
        </div>
        <div className="border-t border-cocoa/10 p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-2xl font-black uppercase leading-tight">{name}</h3>
              <p className="mt-1 text-sm font-semibold text-cocoa/70">Toca los números para ver lo que lleva.</p>
            </div>
            <button type="button" onClick={close} aria-label="Cerrar" className={`grid size-11 shrink-0 place-items-center rounded-full bg-cocoa/[0.06] hover:bg-cocoa/10 ${PRESS} ${FOCUS}`}>
              <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
            </button>
          </div>
          <ol className="mt-4 grid gap-2 sm:grid-cols-2">
            {v.spots.map((s, i) => (
              <li key={s.label}>
                <button
                  type="button"
                  onClick={() => setOn(i)}
                  className={`flex min-h-11 w-full items-center gap-3 rounded-2xl px-3 text-left text-sm font-bold ${PRESS} ${FOCUS} ${on === i ? 'bg-ember text-white' : 'bg-paper hover:bg-cocoa/[0.06]'}`}
                >
                  <span className={`grid size-6 shrink-0 place-items-center rounded-full text-xs font-black ${on === i ? 'bg-white text-ember' : 'bg-ember text-white'}`}>{i + 1}</span>
                  {s.label}
                </button>
              </li>
            ))}
          </ol>
        </div>
      </dialog>
    </>
  )
}

function Row({ item, i }: { item: Item; i: number }) {
  return (
    <li className="reveal flex items-start gap-3 border-b border-dashed border-cocoa/15 py-4 last:border-0" style={stagger(i)}>
      <div className="min-w-0 flex-1">
        <p className="font-display text-lg font-extrabold uppercase text-cocoa">
          {item.name}
          {item.tag && <span className="ml-2 rounded-full bg-gold px-2 py-0.5 align-middle text-[0.65rem] font-bold text-cocoa">{item.tag}</span>}
        </p>
        {item.desc && <p className="mt-1 text-sm font-medium text-cocoa/70">{item.desc}</p>}
        <ProductView name={item.name} />
      </div>
      <Price value={item.price} />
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
    <div className="mx-auto max-w-5xl px-5 pt-10">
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

type Ubicacion = { lat: number; lng: number } | 'buscando' | 'negada' | null
const fmtKm = (d: number) => (d < 1 ? `${Math.round(d * 1000)} m` : `${d.toFixed(1)} km`)

// Pide la ubicación cuando el cliente llega a la sección (no al abrir la página),
// marca la sucursal más cercana y la muestra en el mapa.
function Sucursales() {
  const ref = useRef<HTMLDivElement>(null)
  const mapa = useRef<HTMLDivElement>(null)
  const [yo, setYo] = useState<Ubicacion>(null)
  const [sel, setSel] = useState(0)

  const ubicar = () => {
    if (!navigator.geolocation) return setYo('negada')
    setYo('buscando')
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const p = { lat: coords.latitude, lng: coords.longitude }
        setYo(p)
        setSel(masCercana(p))
      },
      () => setYo('negada'),
      { timeout: 10000, maximumAge: 300000 },
    )
  }

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); ubicar() } }, { rootMargin: '200px' })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  const punto = yo && typeof yo === 'object' ? yo : null
  const cerca = punto ? masCercana(punto) : -1
  const s = sucursales[sel]

  return (
    <Section id="sucursales" className="bg-white">
      <div ref={ref}>
        <Heading kicker="ven a visitarnos" title="Sucursales" />
        <p aria-live="polite" className="reveal -mt-4 mb-6 flex flex-wrap items-center gap-3 text-sm font-semibold text-cocoa/70">
          {yo === 'buscando' && 'Buscando la sucursal más cercana a ti…'}
          {punto && <span>Tu sucursal más cercana es <strong className="text-cocoa">{sucursales[cerca].name}</strong>, a {fmtKm(km(punto, sucursales[cerca]))}.</span>}
          {(yo === 'negada' || yo === null) && (
            <>
              Activa tu ubicación para ver cuál te queda más cerca.
              <button type="button" onClick={ubicar} className={`inline-flex min-h-11 items-center gap-2 rounded-full bg-ember px-4 font-extrabold uppercase text-white hover:bg-flame ${PRESS} ${FOCUS}`}>
                <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3" /></svg>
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
                      onClick={() => { setSel(i); mapa.current?.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }) }}
                      aria-pressed={sel === i}
                      className={`inline-flex min-h-11 items-center rounded-full px-4 text-sm font-extrabold uppercase ${PRESS} ${FOCUS} ${sel === i ? 'bg-cocoa text-white' : 'bg-cocoa/[0.06] text-cocoa hover:bg-cocoa/10'}`}
                    >
                      Ver en el mapa
                    </button>
                    <a
                      href={`https://www.google.com/maps/dir/?api=1&destination=${b.lat},${b.lng}`}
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
              src={`https://maps.google.com/maps?q=${encodeURIComponent(`Chillin Wings, ${s.address}`)}&z=16&output=embed`}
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

function Section({ id, className = '', children }: { id: string; className?: string; children: ReactNode }) {
  return (
    <section id={id} className={`px-5 py-16 sm:py-20 ${className}`}>
      <div className="mx-auto max-w-5xl">{children}</div>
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
    list.scrollTo({ left, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }, [active, nav])
  return active
}

// Aparición al entrar en pantalla, una sola vez. Sin JS todo queda visible.
function useReveal() {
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
    document.querySelectorAll('.reveal').forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [])
}

// La barra está pegada cuando el marcador justo encima de ella sale de la pantalla.
function useStuck(sentinel: React.RefObject<HTMLDivElement | null>) {
  const [stuck, setStuck] = useState(false)
  useEffect(() => {
    if (!sentinel.current) return
    const io = new IntersectionObserver(([e]) => setStuck(!e.isIntersecting))
    io.observe(sentinel.current)
    return () => io.disconnect()
  }, [sentinel])
  return stuck
}

export default function App() {
  const menu = useMenu()
  const { paquetes, wings, boneless, salsas, extras, sides, postres, bebidas } = menu
  const navRef = useRef<HTMLUListElement>(null)
  const sentinelRef = useRef<HTMLDivElement>(null)
  const active = useActiveSection(navRef)
  const stuck = useStuck(sentinelRef)
  useReveal()

  return (
    <main className="bg-paper font-display text-cocoa antialiased">
      {/* HERO */}
      <section className="relative isolate overflow-hidden bg-cocoa text-white">
        <img src={local.src} alt={local.alt} fetchPriority="high" className="hero-photo absolute inset-0 -z-20 size-full object-cover object-[28%_35%]" />
        {/* Oscurece abajo (y a la derecha en escritorio) para que el texto se lea sobre el cielo */}
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-t from-cocoa via-cocoa/50 via-35% to-transparent md:bg-gradient-to-l md:from-cocoa/95 md:via-cocoa/45 md:via-45%" />
        <div className="mx-auto flex min-h-[85svh] max-w-5xl flex-col justify-end px-5 pb-12 md:min-h-[92svh] md:items-end md:justify-center md:pb-16">
          <div className="md:max-w-sm">
            <h1 className="sr-only">Chillin Wings</h1>
            <p className="hero-in text-xs font-bold uppercase tracking-[0.3em] text-sun" style={stagger(0)}>Est. 2010 · Nogales, Sonora</p>
            <p className="hero-in mt-3 text-2xl font-bold text-white" style={stagger(1)}>
              Alitas, boneless y panchas bañadas en {salsas.length} salsas de la casa. Contigo desde 2010.
            </p>
            <div className="hero-in mt-7 flex flex-wrap gap-3" style={stagger(2)}>
              <a href="#paquetes" className={`inline-flex min-h-12 items-center rounded-full bg-white px-7 font-extrabold uppercase text-ember shadow-lg shadow-ember/30 hover:bg-paper ${PRESS} ${FOCUS}`}>
                Ver menú
              </a>
              <a href={TEL} className={`inline-flex min-h-12 items-center rounded-full border-2 border-white/80 px-7 font-extrabold uppercase hover:bg-white/10 ${PRESS} ${FOCUS}`}>
                Llamar
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* NAV */}
      <div ref={sentinelRef} aria-hidden="true" />
      <nav aria-label="Categorías del menú" data-stuck={stuck || undefined} className="sticky top-0 z-20 border-b border-cocoa/10 bg-paper/95">
        <div aria-hidden="true" className="stuck-shadow pointer-events-none absolute inset-0 -z-10" />
        <ul ref={navRef} className="mx-auto flex max-w-5xl snap-x gap-2 overflow-x-auto px-5 py-2.5 [scrollbar-width:none]">
          {NAV.map(([id, label]) => (
            <li key={id} className="snap-start">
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
        {/* Foto fija a la izquierda y tarjetas en dos columnas: sin huecos en la cuadrícula */}
        <div className="grid gap-4 lg:grid-cols-3 lg:items-start">
          <div className="reveal lg:sticky lg:top-20">
            <Photo crop={photos.combo} className="rounded-3xl" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-2">
          {paquetes.map((p, i) => (
            <article
              key={p.name}
              style={stagger(i % 2)}
              className={`reveal flex flex-col ${i === paquetes.length - 1 && i % 2 === 0 ? 'sm:col-span-2' : ''} rounded-3xl bg-white p-5 shadow-sm ring-1 ring-cocoa/5 transition-[translate,box-shadow] duration-200 ease-snap hover:-translate-y-1 hover:shadow-lg motion-reduce:hover:translate-y-0`}
            >
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-xl font-black uppercase leading-tight">{p.name}</h3>
                <Price value={p.price} />
              </div>
              <p className="mt-2 flex-1 text-sm font-medium text-cocoa/70">{p.desc}</p>
              <div><ProductView name={p.name} /></div>
              {p.tag && <span className="mt-4 w-fit rounded-full bg-gold/25 px-3 py-1 text-xs font-bold uppercase text-cocoa">{p.tag}</span>}
            </article>
          ))}
          </div>
        </div>
      </Section>

      {/* WINGS & BONELESS */}
      <Section id="wings" className="bg-ember text-white">
        <div className="grid items-center gap-10 md:grid-cols-[1.1fr_1fr]">
          <div>
            <Heading kicker="las de siempre" title="Wings" light />
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-2">
              {wings.map((w, i) => (
                <div key={w.size} style={stagger(i)} className="reveal rounded-2xl bg-white/12 p-4 ring-1 ring-white/25">
                  <p className="text-4xl font-black leading-none tabular-nums">{w.size}<span className="ml-1 text-base font-bold uppercase text-white">{w.unit}</span></p>
                  <p className="mt-3"><Price value={w.price} invert /></p>
                </div>
              ))}
            </div>
            <ProductView name="Wings" light />
            <h3 className="reveal mt-10 text-3xl font-black uppercase">Boneless</h3>
            <div className="mt-4 grid grid-cols-2 gap-3">
              {boneless.map((b, i) => (
                <div key={b.size} style={stagger(i)} className="reveal rounded-2xl bg-white/12 p-4 ring-1 ring-white/25">
                  <p className="text-4xl font-black leading-none tabular-nums">{b.size}<span className="ml-1 text-base font-bold uppercase text-white">{b.unit}</span></p>
                  <p className="mt-3"><Price value={b.price} invert /></p>
                </div>
              ))}
            </div>
            <ProductView name="Boneless" light />
          </div>
          <div className="reveal">
            {/* Recorte sin fondo: flota con su propia sombra, sin marco */}
            <img
              src={floating.src}
              alt={floating.alt}
              loading="lazy"
              decoding="async"
              className="w-full animate-float drop-shadow-[0_28px_28px_rgb(61_11_11/0.55)] motion-reduce:animate-none"
            />
          </div>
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
          <ul className="mt-6 flex flex-wrap gap-2">
            {salsas.map((s, i) => (
              <li
                key={s.name}
                className={`reveal rounded-full px-4 py-2 text-sm font-extrabold uppercase shadow-sm ${i < 2 ? 'text-white' : 'text-cocoa'}`}
                style={{ backgroundColor: s.color, ...stagger(i) }}
              >
                {s.name}
              </li>
            ))}
          </ul>
          <ul className="mt-8 grid gap-3 sm:grid-cols-3">
            {extras.map((e) => (
              <li key={e.name} className="flex items-center justify-between rounded-2xl bg-paper px-4 py-3">
                <span className="font-extrabold uppercase">{e.name}{e.desc && <span className="block text-xs font-bold text-ember">{e.desc}</span>}</span>
                <Price value={e.price} />
              </li>
            ))}
          </ul>
        </div>
      </Section>

      {/* SIDES */}
      <Section id="sides" className="bg-white">
        <Heading kicker="pa' acompañar" title="Sides" />
        <div className="grid gap-10 md:grid-cols-[1fr_0.8fr]">
          <ul>{sides.map((s, i) => <Row key={s.name} item={s} i={i % 4} />)}</ul>
          <div className="grid grid-cols-2 content-start gap-3 md:sticky md:top-20">
            <div className="reveal col-span-2"><Photo crop={photos.panchas} className="rounded-3xl" /></div>
            <div className="reveal" style={stagger(1)}><Photo crop={photos.salad} className="rounded-3xl" /></div>
            <div className="reveal" style={stagger(2)}><Photo crop={photos.dedos} className="rounded-3xl" /></div>
          </div>
        </div>
      </Section>

      {/* POSTRES + BEBIDAS */}
      <div className="grid md:grid-cols-2">
        <Section id="postres">
          <Heading kicker="el toque dulce" title="Postres" />
          <div className="reveal mb-4"><Photo crop={photos.cakes} className="rounded-3xl" /></div>
          <ul>{postres.map((p, i) => <Row key={p.name} item={p} i={i} />)}</ul>
        </Section>
        <Section id="bebidas" className="bg-cocoa/[0.04]">
          <Heading kicker="bien frías" title="Bebidas" />
          <div className="grid grid-cols-[0.8fr_1.2fr] items-start gap-4">
            <div className="reveal"><Photo crop={photos.drink} className="rounded-3xl" /></div>
            <ul>
              {bebidas.map((b, i) => (
                <li key={b.name} style={stagger(i % 5)} className="reveal flex items-center justify-between gap-2 border-b border-dashed border-cocoa/15 py-2.5 last:border-0">
                  <span className="text-sm font-extrabold uppercase">{b.name}</span>
                  <span className="font-black tabular-nums text-ember">{money(b.price)}</span>
                </li>
              ))}
            </ul>
          </div>
        </Section>
      </div>

      <Sucursales />

      {/* FOOTER */}
      <footer className="bg-cocoa px-5 py-14 text-center text-white">
        <p className="-rotate-3 font-script text-6xl text-flame">Chillin</p>
        <p className="text-2xl font-black tracking-wide">WINGS</p>
        <p className="mx-auto mt-4 max-w-xs text-sm font-medium text-white/80">Llama a tu sucursal más cercana. Nogales, Sonora · desde 2010.</p>
        <a href={TEL} className={`mt-6 inline-flex min-h-12 items-center rounded-full bg-white px-7 font-display text-lg font-extrabold tabular-nums text-ember hover:bg-paper ${PRESS} ${FOCUS}`}>
          Llamar · 631 314 5324
        </a>
        <div className="mt-3 flex justify-center gap-3">
          <a href={IG} target="_blank" rel="noreferrer" className={`inline-flex min-h-12 items-center rounded-full bg-ember px-6 text-sm font-extrabold uppercase hover:bg-flame ${PRESS} ${FOCUS}`}>Instagram</a>
          <a href={FB} target="_blank" rel="noreferrer" className={`inline-flex min-h-12 items-center rounded-full bg-white/10 px-6 text-sm font-extrabold uppercase hover:bg-white/20 ${PRESS} ${FOCUS}`}>Facebook</a>
        </div>
      </footer>
    </main>
  )
}
