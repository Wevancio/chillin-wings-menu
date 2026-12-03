import { useEffect, useState, type ReactNode } from 'react'
import GradientWaves from '@/components/GradientWaves'
import {
  bebidas, boneless, extras, paquetes, photos, postres, salsas, sides, wings,
  type Crop, type Item,
} from '@/menu'

const NAV = [
  ['paquetes', 'Paquetes'],
  ['wings', 'Wings'],
  ['salsas', 'Salsas'],
  ['sides', 'Sides'],
  ['postres', 'Postres'],
  ['bebidas', 'Bebidas'],
] as const

const IG = 'https://www.instagram.com/chillinwingsnogales/'
const FB = 'https://www.facebook.com/chillinwingsnogales'

const money = (p: Item['price']) => `$${p}`

// Recorta una zona de la foto de la carta sin procesar imágenes.
function Photo({ crop, className = '' }: { crop: Crop; className?: string }) {
  const [x0, y0, x1, y1] = crop.box
  const w = x1 - x0
  const h = y1 - y0
  return (
    <div className={`relative overflow-hidden ${className}`} style={{ aspectRatio: `${w * 1545} / ${h * 2000}` }}>
      <img
        src={crop.src}
        alt=""
        loading="lazy"
        className="absolute max-w-none"
        style={{ width: `${100 / w}%`, left: `${(-x0 / w) * 100}%`, top: `${(-y0 / h) * 100}%` }}
      />
    </div>
  )
}

function Heading({ kicker, title, light }: { kicker: string; title: string; light?: boolean }) {
  return (
    <header className="mb-8">
      <p className={`font-script text-3xl ${light ? 'text-gold' : 'text-flame'}`}>{kicker}</p>
      <h2 className={`font-display text-5xl font-black uppercase leading-none tracking-tight sm:text-6xl ${light ? 'text-white' : 'text-cocoa'}`}>
        {title}
      </h2>
    </header>
  )
}

function Price({ value, invert }: { value: Item['price']; invert?: boolean }) {
  return (
    <span className={`shrink-0 rounded-lg px-2.5 py-1 font-display text-lg font-extrabold leading-none ${invert ? 'bg-white text-flame' : 'bg-flame text-white'}`}>
      {money(value)}
    </span>
  )
}

function Row({ item }: { item: Item }) {
  return (
    <li className="flex items-start gap-3 border-b border-dashed border-cocoa/15 py-4 last:border-0">
      <div className="min-w-0 flex-1">
        <p className="font-display text-lg font-extrabold uppercase text-cocoa">
          {item.name}
          {item.tag && <span className="ml-2 rounded-full bg-gold px-2 py-0.5 align-middle text-[0.65rem] font-bold text-cocoa">{item.tag}</span>}
        </p>
        {item.desc && <p className="mt-1 text-sm font-medium text-cocoa/65">{item.desc}</p>}
      </div>
      <Price value={item.price} />
    </li>
  )
}

function Section({ id, className = '', children }: { id: string; className?: string; children: ReactNode }) {
  return (
    <section id={id} className={`px-5 py-16 sm:py-20 ${className}`}>
      <div className="mx-auto max-w-5xl">{children}</div>
    </section>
  )
}

function useActiveSection() {
  const [active, setActive] = useState('paquetes')
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: '-45% 0px -50% 0px' },
    )
    NAV.forEach(([id]) => { const el = document.getElementById(id); if (el) io.observe(el) })
    return () => io.disconnect()
  }, [])
  return active
}

export default function App() {
  const active = useActiveSection()

  return (
    <main className="bg-paper font-display text-cocoa antialiased">
      {/* HERO */}
      <section className="relative isolate overflow-hidden bg-flame text-white">
        <div className="absolute inset-0 -z-10 opacity-90">
          <GradientWaves backgroundColor="#ff4517" horizonColor="#ffb21a" waveColor="#d7141a" crestColor="#ffd27a" />
        </div>
        <div className="mx-auto grid min-h-[92svh] max-w-5xl items-center gap-10 px-5 pb-16 pt-10 md:grid-cols-2">
          <div className="animate-in fade-in slide-in-from-bottom-6 duration-700">
            <p className="text-xs font-bold uppercase tracking-[0.3em] text-white/80">Est. 2010 · Nogales, Sonora</p>
            <h1 className="mt-4 leading-none">
              <span className="block -rotate-6 font-script text-8xl drop-shadow-md sm:text-9xl">Chillin</span>
              <span className="mt-1 block pl-2 text-6xl font-black tracking-wide sm:text-7xl">WINGS</span>
            </h1>
            <p className="mt-6 max-w-sm text-lg font-semibold text-white/90">
              Alitas, boneless y panchas bañadas en 8 salsas de la casa. Contigo desde 2010.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="#paquetes" className="rounded-full bg-white px-7 py-3.5 font-extrabold uppercase text-flame shadow-lg shadow-ember/30 transition hover:-translate-y-0.5">
                Ver menú
              </a>
              <a href={IG} target="_blank" rel="noreferrer" className="rounded-full border-2 border-white/70 px-7 py-3.5 font-extrabold uppercase transition hover:bg-white/10">
                Instagram
              </a>
            </div>
          </div>
          <Photo crop={photos.wings} className="w-full animate-float rounded-[2rem] shadow-2xl shadow-ember/40 ring-8 ring-white/90" />
        </div>
      </section>

      {/* NAV */}
      <nav className="sticky top-0 z-20 border-b border-cocoa/10 bg-paper/85 backdrop-blur-md">
        <ul className="mx-auto flex max-w-5xl gap-2 overflow-x-auto px-5 py-3 [scrollbar-width:none]">
          {NAV.map(([id, label]) => (
            <li key={id}>
              <a
                href={`#${id}`}
                className={`block whitespace-nowrap rounded-full px-4 py-2 text-sm font-extrabold uppercase transition ${
                  active === id ? 'bg-flame text-white shadow-md shadow-flame/30' : 'text-cocoa/70 hover:bg-cocoa/5'
                }`}
              >
                {label}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      {/* PAQUETES */}
      <Section id="paquetes">
        <Heading kicker="pa' compartir" title="Paquetes" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Photo crop={photos.combo} className="rounded-3xl sm:col-span-2 lg:col-span-1 lg:row-span-2" />
          {paquetes.map((p) => (
            <article key={p.name} className="flex flex-col rounded-3xl bg-white p-5 shadow-sm ring-1 ring-cocoa/5 transition hover:-translate-y-1 hover:shadow-lg">
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-xl font-black uppercase leading-tight">{p.name}</h3>
                <Price value={p.price} />
              </div>
              <p className="mt-2 flex-1 text-sm font-medium text-cocoa/65">{p.desc}</p>
              {p.tag && <span className="mt-4 w-fit rounded-full bg-gold/25 px-3 py-1 text-xs font-bold uppercase text-cocoa">{p.tag}</span>}
            </article>
          ))}
        </div>
      </Section>

      {/* WINGS & BONELESS */}
      <Section id="wings" className="bg-flame text-white">
        <div className="grid items-center gap-10 md:grid-cols-[1.1fr_1fr]">
          <div>
            <Heading kicker="las de siempre" title="Wings" light />
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-2">
              {wings.map((w) => (
                <div key={w.size} className="rounded-2xl bg-white/10 p-4 ring-1 ring-white/20 backdrop-blur-sm">
                  <p className="text-4xl font-black leading-none">{w.size}<span className="ml-1 text-base font-bold uppercase text-white/70">{w.unit}</span></p>
                  <p className="mt-3"><Price value={w.price} invert /></p>
                </div>
              ))}
            </div>
            <h3 className="mt-10 text-3xl font-black uppercase">Boneless</h3>
            <div className="mt-4 grid grid-cols-2 gap-3">
              {boneless.map((b) => (
                <div key={b.size} className="rounded-2xl bg-white/10 p-4 ring-1 ring-white/20">
                  <p className="text-4xl font-black leading-none">{b.size}<span className="ml-1 text-base font-bold uppercase text-white/70">{b.unit}</span></p>
                  <p className="mt-3"><Price value={b.price} invert /></p>
                </div>
              ))}
            </div>
          </div>
          <Photo crop={photos.platter} className="rounded-[2rem] shadow-2xl shadow-ember/50 ring-8 ring-white/90" />
        </div>
      </Section>

      {/* SALSAS */}
      <Section id="salsas">
        <Heading kicker="elige tu nivel" title="Salsas" />
        <div className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-cocoa/5 sm:p-8">
          <div className="mb-2 flex justify-between text-xs font-bold uppercase tracking-widest text-cocoa/60">
            <span>Más picante</span><span>Más suave</span>
          </div>
          <div className="h-3 rounded-full bg-gradient-to-r from-ember via-flame to-gold" />
          <ul className="mt-6 flex flex-wrap gap-2">
            {salsas.map((s) => (
              <li key={s.name} className="rounded-full px-4 py-2 text-sm font-extrabold uppercase text-white shadow-sm" style={{ backgroundColor: s.color }}>
                {s.name}
              </li>
            ))}
          </ul>
          <ul className="mt-8 grid gap-3 sm:grid-cols-3">
            {extras.map((e) => (
              <li key={e.name} className="flex items-center justify-between rounded-2xl bg-paper px-4 py-3">
                <span className="font-extrabold uppercase">{e.name}{e.desc && <span className="block text-xs font-bold text-flame">{e.desc}</span>}</span>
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
          <ul>{sides.map((s) => <Row key={s.name} item={s} />)}</ul>
          <div className="grid grid-cols-2 content-start gap-3">
            <Photo crop={photos.panchas} className="col-span-2 rounded-3xl" />
            <Photo crop={photos.salad} className="rounded-3xl" />
            <Photo crop={photos.dedos} className="rounded-3xl" />
          </div>
        </div>
      </Section>

      {/* POSTRES + BEBIDAS */}
      <div className="grid md:grid-cols-2">
        <Section id="postres">
          <Heading kicker="el toque dulce" title="Postres" />
          <Photo crop={photos.cakes} className="mb-4 rounded-3xl" />
          <ul>{postres.map((p) => <Row key={p.name} item={p} />)}</ul>
        </Section>
        <Section id="bebidas" className="bg-cocoa/[0.04]">
          <Heading kicker="bien frías" title="Bebidas" />
          <div className="grid grid-cols-[0.8fr_1.2fr] items-start gap-4">
            <Photo crop={photos.drink} className="rounded-3xl" />
            <ul>
              {bebidas.map((b) => (
                <li key={b.name} className="flex items-center justify-between gap-2 border-b border-dashed border-cocoa/15 py-2.5 last:border-0">
                  <span className="text-sm font-extrabold uppercase">{b.name}</span>
                  <span className="font-black text-flame">{money(b.price)}</span>
                </li>
              ))}
            </ul>
          </div>
        </Section>
      </div>

      {/* FOOTER */}
      <footer className="bg-cocoa px-5 py-14 text-center text-white">
        <p className="-rotate-3 font-script text-6xl text-flame">Chillin</p>
        <p className="text-2xl font-black tracking-wide">WINGS</p>
        <p className="mx-auto mt-4 max-w-xs text-sm font-medium text-white/70">Llama a tu sucursal más cercana. Nogales, Sonora · desde 2010.</p>
        <div className="mt-6 flex justify-center gap-3">
          <a href={IG} target="_blank" rel="noreferrer" className="rounded-full bg-flame px-6 py-3 text-sm font-extrabold uppercase">Instagram</a>
          <a href={FB} target="_blank" rel="noreferrer" className="rounded-full bg-white/10 px-6 py-3 text-sm font-extrabold uppercase">Facebook</a>
        </div>
      </footer>
    </main>
  )
}
