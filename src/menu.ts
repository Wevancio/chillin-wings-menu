export const logo = `${import.meta.env.BASE_URL}img/logo.webp`
// Logotipo solo con letras para el pie (hecho con Magnific, 560x354).
export const logotipo = `${import.meta.env.BASE_URL}img/logotipo.webp`
export const local = { src: `${import.meta.env.BASE_URL}img/local.webp`, alt: 'Fachada de Chillin Wings con su letrero iluminado al atardecer' }
// Canastas recortadas que flotan junto a Wings y Boneless; width/height apartan su lugar antes de que carguen.
export const floating = {
  wings: { src: `${import.meta.env.BASE_URL}img/alitas-flotando.webp`, alt: 'Canasta de alitas en dos salsas', width: 1100, height: 829 },
  boneless: { src: `${import.meta.env.BASE_URL}img/boneless-flotando.webp`, alt: 'Canasta de boneless con zanahoria, apio y ranch', width: 1100, height: 907 },
}

// Vista de producto: foto de estudio y lo que lleva, uno por uno con su foto (public/img/ingredientes: hechas con
// Magnific a partir de recortes de estas fotos; ranch, queso y salsa son los vasitos). Los que tienen x, y (en % de
// la foto) llevan su número marcado en ella. cambios: lo que se puede pedir distinto; llega como nota del pedido.
// Tienen vista los productos de más de un ingrediente; los de uno solo (papas, aros, postres, bebidas) no, y
// Dedos de queso y Papas con queso tampoco: se quitaron a pedido (dic 2026). Las cantidades no van aquí: ya están
// en la descripción de la hoja, que la vista muestra arriba de la lista.
// shortcut: se enlaza por el nombre exacto del producto; si lo cambian en la hoja, ese producto pierde su vista.
export type Ingrediente = { label: string; img: string; x?: number; y?: number }
export type View = { src: string; alt: string; lleva: Ingrediente[]; cambios?: string[] }
const prod = (f: string) => `${import.meta.env.BASE_URL}img/productos/${f}.webp?v=3`
const ing = (label: string, f: string, x?: number, y?: number): Ingrediente => ({ label, img: `${import.meta.env.BASE_URL}img/ingredientes/${f}.webp`, x, y })
const SIN = ['sin queso', 'sin ranch', 'sin tocino']

// Las charolas de los paquetes 1 a 5 salen de la misma foto (con o sin dedos, alitas o boneless): la verdura queda
// en el mismo lugar. El 3 y el 5 son el 2 y el 4 en grande: misma foto, lo mismo.
const verdura = [ing('Zanahoria', 'zanahoria', 34.5, 27.5), ing('Apio', 'apio', 24.5, 25)]
// Todas las órdenes llevan ranch (lo pidió el restaurante, dic 2026); donde no se ve en la foto, va sin número.
const ranch = ing('Ranch', 'ranch')
const paquete2: View = { src: prod('paquete-2'), alt: 'Charola con alitas, aros de cebolla, dedos de queso, papas, zanahoria y apio', lleva: [
  ing('Alitas en tu salsa', 'alitas', 74, 48), ing('Aros de cebolla', 'aros', 55, 24), ing('Dedos de queso', 'dedos', 21, 47), ing('Orden de papas', 'papas', 47, 47), ...verdura, ranch,
] }
const paquete4: View = { src: prod('paquete-4'), alt: 'Charola con boneless, aros de cebolla, dedos de queso, papas, zanahoria y apio', lleva: [
  ing('Boneless en tu salsa', 'boneless', 74, 48), ing('Aros de cebolla', 'aros', 55, 24), ing('Dedos de queso', 'dedos', 21, 47), ing('Orden de papas', 'papas', 47, 47), ...verdura, ranch,
] }

// En el orden del menú: con las flechas de la vista se pasa al siguiente.
export const views: Record<string, View> = {
  'Paquete 1': { src: prod('paquete-1'), alt: 'Charola con alitas, aros de cebolla, papas, zanahoria y apio', lleva: [
    ing('Alitas en tu salsa', 'alitas', 74, 48), ing('Aros de cebolla', 'aros', 24, 50), ing('Orden de papas', 'papas', 47, 45), ...verdura, ranch,
  ] },
  'Paquete 2': paquete2,
  'Paquete 3': paquete2,
  'Paquete 4': paquete4,
  'Paquete 5': paquete4,
  'Individual Alitas': { src: prod('individual'), alt: 'Paquete individual con alitas, aros de cebolla y dedos de queso', lleva: [
    ing('Alitas en tu salsa', 'alitas', 25.6, 61.2), ing('Aros de cebolla', 'aros', 55.6, 73), ing('Dedos de queso', 'dedos', 71.1, 52),
    ing('Zanahoria', 'zanahoria', 51, 56.1), ing('Apio', 'apio', 59, 43.1), ranch,
  ] },
  'Individual Boneless': { src: prod('individual-boneless'), alt: 'Paquete individual con boneless, aros de cebolla y dedos de queso', lleva: [
    ing('Boneless en tu salsa', 'boneless', 40, 60), ing('Aros de cebolla', 'aros', 70, 63), ing('Dedos de queso', 'dedos', 73, 49),
    ing('Zanahoria', 'zanahoria', 55, 52), ing('Apio', 'apio', 61, 44), ranch,
  ] },
  'Paquete Boneless': { src: prod('paquete-boneless'), alt: 'Canasta de boneless en salsa con papas sazonadas', lleva: [
    ing('Boneless en tu salsa', 'boneless', 38, 60), ing('Papas sazonadas', 'papas', 64, 45), ranch,
  ] },
  'Paquete Kids': { src: prod('kids'), alt: 'Paquete Kids con boneless, dedos de queso y papas', lleva: [
    ing('Boneless', 'boneless-natural', 34.4, 70.4), ing('Dedos de queso', 'dedos', 21.1, 49.4), ing('Papas sazonadas', 'papas', 70, 61.2),
    ing('Zanahoria', 'zanahoria', 40, 52.1), ing('Apio', 'apio', 47, 40.1), ranch,
  ] },
  Wings: { src: prod('alitas'), alt: 'Canasta de alitas en dos salsas', lleva: [ing('Alitas', 'alitas', 36.7, 63.2), ing('Tu salsa', 'salsa', 61.1, 53.9), ranch] },
  Boneless: { src: prod('boneless'), alt: 'Boneless en salsa con zanahoria, apio y ranch', lleva: [
    ing('Boneless en tu salsa', 'boneless', 50, 54.1), ing('Ranch', 'ranch', 56, 40.1), ing('Zanahoria', 'zanahoria', 36.7, 56.1), ing('Apio', 'apio', 63, 62.1),
  ] },
  Panchas: { src: prod('panchas'), alt: 'Panchas: papas con queso, ranch y tocino', lleva: [
    ing('Papas sazonadas', 'papas', 30, 67.1), ing('Queso', 'queso', 44.4, 50), ing('Ranch', 'ranch', 41.1, 76.3), ing('Tocino', 'tocino', 50, 36.8),
    ing('Tu salsa', 'salsa'),
  ], cambios: SIN },
  'Panchas Especiales': { src: prod('panchas-especiales'), alt: 'Panchas Especiales con boneless en salsa', lleva: [
    ing('Papas sazonadas', 'papas', 51.7, 76), ing('Queso', 'queso', 27.7, 70), ing('Ranch', 'ranch', 41.7, 62), ing('Tocino', 'tocino', 50.7, 40),
    ing('Trocitos de boneless', 'boneless', 34.7, 47), ing('Tu salsa', 'salsa'),
  ], cambios: SIN },
  'Panchas Familiares': { src: prod('panchas-familiares'), alt: 'Charola familiar de panchas con boneless', lleva: [
    ing('Papas sazonadas', 'papas', 50, 78), ing('Queso', 'queso', 20, 56), ing('Ranch', 'ranch', 36, 62), ing('Tocino', 'tocino', 47, 37),
    ing('Trocitos de boneless', 'boneless', 60, 55), ing('Tu salsa', 'salsa'),
  ], cambios: SIN },
  'Ensalada Boneless': { src: prod('ensalada'), alt: 'Ensalada con boneless, jamón, queso y tocino', lleva: [
    ing('Lechuga', 'lechuga', 34.7, 40), ing('Boneless en tu salsa', 'boneless', 52, 60), ing('Queso', 'queso-cubos', 49.8, 44.2),
    ing('Jamón', 'jamon', 39.6, 55), ing('Tocino', 'tocino', 65, 52.3), ing('Ranch, encima o aparte', 'ranch', 43.4, 75),
    ing('Piña', 'pina'), ing('Zanahoria', 'zanahoria'),
  ], cambios: ['con pollo a la parrilla', 'ranch aparte', 'sin tocino', 'sin jamón', 'sin piña', 'sin queso', 'sin zanahoria'] },
  Sampler: { src: prod('sampler'), alt: 'Charola Sampler con boneless, alitas, dedos de queso, aros de cebolla y papas', lleva: [
    ing('Boneless en tu salsa', 'boneless', 48, 67), ing('Alitas en tu salsa', 'alitas', 70, 48), ing('Dedos de queso', 'dedos', 28, 62),
    ing('Aros de cebolla', 'aros', 51, 25.5), ing('Papas sazonadas', 'papas', 31, 40), ranch,
  ] },
  'Chillin Corns': { src: prod('chillin-corns'), alt: 'Elotitos con ranch y salsa para dippear', lleva: [
    ing('Elotitos', 'elotitos', 45, 62), ing('Ranch', 'ranch', 61, 45), ing('Tu salsa', 'salsa', 73.5, 56),
  ] },
}

// Foto de cada producto en el menú (public/img/menu), por nombre exacto como views: recortes sin fondo de las
// fotos de estudio; las que solo tenían foto de Instagram se rehicieron en estudio con Magnific tomándola de
// referencia. Agua, las latas, Limonada rosa, Jamaica y Horchata no tenían foto: se hicieron con Magnific
// con el estilo de la Limonada. La del Sampler se rehízo con lo que dice su descripción (la de Instagram traía
// elotitos y papas con queso).
// Paquetes a 720 px de ancho, filas cuadradas de 288 px; las tres destacadas de Sides, a 900 y sobre blanco. Sin foto = "Foto pendiente".
// ?v: sube el número al cambiar una foto para que el navegador no muestre la anterior.
const foto = (f: string) => `${import.meta.env.BASE_URL}img/menu/${f}.webp?v=8`
const FOTOS: Record<string, string> = {
  'Paquete 1': foto('paquete-1'), 'Paquete 2': foto('paquete-2'), 'Paquete 3': foto('paquete-2'),
  'Paquete 4': foto('paquete-4'), 'Paquete 5': foto('paquete-4'), 'Paquete Boneless': foto('paquete-boneless'),
  'Panchas Familiares': foto('panchas-familiares'), Sampler: foto('sampler'), 'Chillin Corns': foto('chillin-corns'),
  'Orden de papas': foto('orden-de-papas'), 'Papas con queso': foto('papas-con-queso'), 'Aros de cebolla': foto('aros-de-cebolla'),
  Chocoflan: foto('chocoflan'), Cheesecake: foto('cheesecake'), 'Pastel de zanahoria': foto('pastel-de-zanahoria'),
  'Pastel de chocolate': foto('pastel-de-chocolate'), Limonada: foto('limonada'), 'Limonada rosa': foto('limonada-rosa'),
  Jamaica: foto('jamaica'), Horchata: foto('horchata'), 'Té de la casa': foto('te-de-la-casa'),
  Agua: foto('agua-natural'), 'Soda de bote': foto('soda-de-bote'), 'Dr. Pepper': foto('dr-pepper'), 'Té Arizona': foto('te-arizona'),
  Panchas: foto('panchas'), 'Panchas Especiales': foto('panchas-especiales'),
  'Ensalada Boneless': foto('ensalada'), 'Dedos de queso': foto('dedos'), 'Individual Alitas': foto('individual'), 'Individual Boneless': foto('individual-boneless'), 'Paquete Kids': foto('kids'),
  Ranch: `${import.meta.env.BASE_URL}img/salsas/ranch.webp`, Queso: `${import.meta.env.BASE_URL}img/salsas/queso.webp`,
}
export const fotoDe = (name: string): string | undefined => FOTOS[name] ?? views[name]?.src

// price '' = aún sin precio: se muestra "En sucursal" y no se puede agregar al pedido.
// foto: la que se puso en la hoja; va antes que la de FOTOS.
// jarra: su precio, en las bebidas que también se venden así. Solo se muestra; no se agrega al pedido.
export type Item = { name: string; price: number | string; desc?: string; tag?: string; foto?: string; jarra?: number }

export const paquetes: Item[] = [
  { name: 'Paquete 1', price: 370, desc: '12 alitas, 6 aros, orden de papas.' },
  { name: 'Paquete 2', price: 480, desc: '12 alitas, 6 aros, 6 dedos de queso, orden de papas.' },
  { name: 'Paquete 3', price: 890, desc: '24 alitas, 12 aros, 12 dedos, orden de papas.', tag: 'Para compartir' },
  { name: 'Paquete 4', price: 405, desc: '300 g de boneless, 6 aros, 6 dedos, orden de papas.' },
  { name: 'Paquete 5', price: 550, desc: '600 g de boneless, 6 aros, 6 dedos, orden de papas.' },
  { name: 'Individual Alitas', price: 195, desc: '6 alitas, 4 aros, 2 dedos de queso.' },
  { name: 'Individual Boneless', price: 210, desc: '300 g de boneless, 4 aros, 2 dedos de queso.' },
  { name: 'Paquete Boneless', price: 190, desc: '300 g de boneless en tu salsa favorita y papas sazonadas.' },
  { name: 'Paquete Kids', price: 150, desc: '150 g de boneless, 2 dedos de queso y papas sazonadas.' },
]

// Para cuántas personas alcanza un paquete, calculado de su descripción. La medida es el Individual del menú:
// 6 alitas, 4 aros y 2 dedos = 1 persona = 10 "alitas". 50 g de boneless = 1 alita (300 g, como el Individual
// Boneless), 1 dedo = 1, 1 aro = ½, orden de papas = 6, papas sin "orden" = 3. Si queda entre dos, da un rango.
export function personas(desc = ''): string | undefined {
  const n = (re: RegExp) => Number(desc.match(re)?.[1] ?? 0)
  const papas = /orden de papas/i.test(desc) ? 6 : /papas/i.test(desc) ? 3 : 0
  const x = (n(/(\d+)\s*alitas/i) + n(/(\d+)\s*g\w*\.?\s*(?:de\s+)?boneless/i) / 50 + n(/(\d+)\s*dedos/i) + n(/(\d+)\s*aros/i) / 2 + papas) / 10
  if (!x) return
  const lo = Math.max(1, Math.floor(x)), hi = Math.max(1, Math.round(x))
  return `${lo < hi ? `${lo} a ${hi}` : lo} ${hi > 1 ? 'personas' : 'persona'}`
}

export const wings = [
  { size: '6', unit: 'pzas', price: 115 },
  { size: '12', unit: 'pzas', price: 225 },
  { size: '20', unit: 'pzas', price: 340 },
  { size: '50', unit: 'pzas', price: 630 },
]

export const boneless = [
  { size: '300', unit: 'gr', price: 150 },
  { size: '600', unit: 'gr', price: 300 },
]

// Ordenadas de más a menos picante, como en la carta.
export const salsas = [
  { name: 'Habanero', color: '#d7141a' },
  { name: 'Chillin', color: '#e0251b' },
  { name: 'Mango Habanero', color: '#ec4a1f' },
  { name: 'Piña Habanero', color: '#ec5120' },
  { name: 'Tamarindo Habanero', color: '#f26a22' },
  { name: 'Chipotle', color: '#f78a24' },
  { name: 'BBQ', color: '#fba62a' },
  { name: 'Naranja', color: '#ffc12f' },
  { name: 'Lemon Pepper', color: '#e6d36a' },
  // Nueva (dic 2026): va al final mientras el restaurante dice qué tan picante es; sin foto, se dibuja un vasito.
  { name: 'Revoltijo', color: '#c98b4a' },
]

export const extras: Item[] = [
  { name: 'Salsa extra', price: 22 },
  { name: 'Ranch', price: 25, desc: '3 × $70' },
  { name: 'Queso', price: 23 },
]

export const sides: Item[] = [
  { name: 'Panchas', price: 125, desc: 'Papas sazonadas con queso, ranch y tocino, con tu salsa preferida.' },
  { name: 'Panchas Especiales', price: 198, desc: 'La especialidad de la casa: papas con queso, ranch, tocino y trocitos de boneless bañados en tu salsa.', tag: 'De la casa' },
  { name: 'Panchas Familiares', price: 530, desc: 'Las Especiales en tamaño familiar (3 a 5 personas).' },
  { name: 'Ensalada Boneless', price: 153, desc: 'Lechuga, boneless en tu salsa, queso, piña, jamón, tocino, zanahoria y ranch (encima o aparte). También la hacemos con pollo a la parrilla.' },
  { name: 'Sampler', price: 530, desc: 'Una probadita de todo: boneless, 12 alitas, 6 dedos de queso, 6 aros de cebolla y papas.', tag: 'Para compartir' },
  { name: 'Sampler de elotes', price: 530, desc: '10 elotes, 20 alitas y unas Panchas.', tag: 'Nuevo' },
  { name: 'Orden de papas', price: 95, desc: '½ orden $55' },
  { name: 'Papas con queso', price: 105 },
  { name: 'Aros de cebolla', price: '90 / 180', desc: '6 o 12 piezas' },
  { name: 'Dedos de queso', price: '115 / 230', desc: '6 o 12 piezas' },
  { name: 'Chillin Corns', price: '', desc: 'Elotitos doraditos y crujientes, perfectos para dippear en tu salsa favorita. Solo en Sucursal Hermosillo.', tag: 'Nuevo' },
]

export const postres: Item[] = [
  { name: 'Cheesecake', price: 70 },
  { name: 'Pastel de chocolate', price: 70 },
]

// PROVISIONAL (dic 2026): $120 es un precio inventado mientras el restaurante da el de cada jarra. Manda la hoja
// (columnas "jarra" y "precio jarra"); esto solo sale si la hoja no responde.
const jarra = 120
export const bebidas: Item[] = [
  { name: 'Agua', price: 22, jarra },
  { name: 'Limonada', price: 37, jarra },
  { name: 'Limonada rosa', price: 40, jarra },
  { name: 'Jamaica', price: 37, jarra },
  { name: 'Horchata', price: 37, jarra },
  { name: 'Té de la casa', price: 37, jarra },
  { name: 'Soda de bote', price: 37 },
  { name: 'Dr. Pepper', price: 42 },
  { name: 'Té Arizona', price: 42 },
]

// Coordenadas tomadas de la ficha de cada sucursal en Google Maps; horarios y teléfonos de sus publicaciones de
// Instagram ("Conoce nuestras sucursales" y "Horarios"). tel: número para Llamar a esa sucursal, con 52 al inicio.
// mapa: qué buscar en el mapa cuando "Chillin Wings, <dirección>" no da con la sucursal.
// hours: con la forma "Lunes a jueves: 1:00 PM a 9:00 PM" o "Lunes: cerrado"; de ahí sale "Abierto" o "Cerrado" (horario.ts).
// soloRecoger: no hace envíos, así que no cuenta para los pedidos a domicilio.
// reabre: cerrada hasta ese día (AAAA-MM-DD); al llegar la fecha vuelve sola a su horario.
export type Sucursal = { name: string; address: string; hours: string[]; lat: number; lng: number; tel?: string; mapa?: string; soloRecoger?: boolean; reabre?: string }
export const sucursales: Sucursal[] = [
  { name: 'Sucursal Hermosillo', address: 'Navojoa 615, Granja y Kennedy, 84066 Heroica Nogales, Son.', hours: ['Lunes a domingo: 1:00 PM a 10:30 PM'], lat: 31.2987325, lng: -110.9495271, tel: '526313145324' },
  // Horario que dio el restaurante (dic 2026), en lugar del de Instagram.
  { name: 'Granja Foodtrucks', address: 'Cjon. Hermosillo 173, Granja, 84000 Nogales, Son.', hours: ['Lunes a domingo: 5:00 PM a 11:00 PM'], lat: 31.3029415, lng: -110.9461399, tel: '526311629142' },
  { name: '5 de Mayo', address: 'C. Elías 1730, Loc 2-B, 5 de Mayo, 84000 Heroica Nogales, Son.', hours: ['Lunes a jueves: 1:00 PM a 9:00 PM', 'Viernes a domingo: 1:00 PM a 10:00 PM'], lat: 31.3017798, lng: -110.9388299, tel: '526311588287' },
  // Sin ficha propia en Google Maps: coordenadas del Coliseo Taurino; horario y teléfono de su publicación de feb 2024.
  { name: 'Coliseo Taurino', address: 'Calle de la Fuente 3, Col. Moderna, Heroica Nogales, Son.', hours: ['Lunes: cerrado', 'Martes a domingo: 5:00 PM a 10:30 PM'], lat: 31.3067295, lng: -110.9443587, tel: '526311728933', reabre: '2027-01-04', mapa: '31.3067295,-110.9443587' },
  // Dentro del club de pádel: dirección y coordenadas de la ficha del club; teléfono y horario que dio el restaurante
  // (dic 2026).
  { name: 'Squadra Padel Club', address: 'Blvd. de los Cedros 2, Zona Industrial, 84094 Heroica Nogales, Son.', hours: ['Lunes a domingo: 4:30 PM a 9:30 PM'], lat: 31.2767521, lng: -110.947005, tel: '526311253116', soloRecoger: true, mapa: 'SQUADRA Padel Club, Blvd. de los Cedros 2, Heroica Nogales, Son.' },
]
// Las que reciben llamadas: para recoger y para llamar, el cliente va con la más cercana de estas.
export const conTel = sucursales.filter((s): s is Sucursal & { tel: string } => !!s.tel)
// El único WhatsApp, el de la sucursal principal (lo aclaró el restaurante en dic 2026): recibe los pedidos a
// domicilio, y el mensaje dice la sucursal más cercana al cliente.
export const WHATSAPP = '526311985510'
export const IG = 'https://www.instagram.com/chillinwingsnogales/'
export const FB = 'https://www.facebook.com/chillinwingsnogales'
// Para el aviso de privacidad (privacidad.tsx). Lo da el dueño; lo que empieza con "[" se ve marcado como pendiente.
export const RESPONSABLE = {
  nombre: 'Xaritt Mayary Orozco Cortez',
  domicilio: 'Navojoa 615, Local 5, Col. Granja, 84065 Heroica Nogales, Sonora',
  correo: 'chillinwings@gmail.com',
}

// Hasta qué hora se reciben pedidos a domicilio (lo aclaró el restaurante en dic 2026); empieza cuando abre la primera sucursal.
export const HORARIO_DOMICILIO = ['Lunes a domingo: 1:00 PM a 10:30 PM']

export type Punto = { lat: number; lng: number }
// Distancia en línea recta (haversine), en km.
export function km(a: Punto, b: Punto) {
  const r = Math.PI / 180
  const h = Math.sin(((b.lat - a.lat) * r) / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lng - a.lng) * r) / 2) ** 2
  return 12742 * Math.asin(Math.sqrt(h))
}
// Índice de la sucursal más cercana al punto.
export const masCercana = (p: Punto, lista: Sucursal[] = sucursales) =>
  lista.reduce((best, s, i) => (km(p, s) < km(p, lista[best]) ? i : best), 0)
export const fmtKm = (d: number) => (d < 1 ? `${Math.round(d * 1000)} m` : `${d.toFixed(1)} km`)
export const comoLlegar = (s: Punto) => `https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lng}`
// 526311629142 → 631 162 9142
export const fmtTel = (t: string) => t.slice(2).replace(/(\d{3})(\d{3})(\d{4})/, '$1 $2 $3')
