export const logo = `${import.meta.env.BASE_URL}img/logo.webp`
export const local = { src: `${import.meta.env.BASE_URL}img/local.webp`, alt: 'Fachada de Chillin Wings con su letrero iluminado al atardecer' }
// Canastas recortadas que flotan junto a Wings y Boneless; width/height apartan su lugar antes de que carguen.
export const floating = {
  wings: { src: `${import.meta.env.BASE_URL}img/alitas-flotando.webp`, alt: 'Canasta de alitas en dos salsas', width: 1100, height: 829 },
  boneless: { src: `${import.meta.env.BASE_URL}img/boneless-flotando.webp`, alt: 'Canasta de boneless con zanahoria, apio y ranch', width: 1100, height: 907 },
}

// Vista de producto: foto de estudio con puntos (x, y en % de la foto) que dicen lo que lleva.
// shortcut: se enlaza por el nombre exacto del producto; si lo cambian en la hoja, ese producto pierde su vista.
export type View = { src: string; alt: string; spots: { x: number; y: number; label: string }[] }
const prod = (f: string) => `${import.meta.env.BASE_URL}img/productos/${f}.webp`

export const views: Record<string, View> = {
  Wings: { src: prod('alitas'), alt: 'Canasta de alitas en dos salsas', spots: [
    { x: 36.7, y: 63.2, label: 'Alitas bañadas en salsa' },
    { x: 61.1, y: 53.9, label: 'Elige tu salsa, de suave a Habanero' },
  ] },
  Boneless: { src: prod('boneless'), alt: 'Boneless en salsa con zanahoria, apio y ranch', spots: [
    { x: 50, y: 60, label: 'Boneless en tu salsa' },
    { x: 56, y: 46, label: 'Aderezo ranch' },
    { x: 36.7, y: 62, label: 'Zanahoria' },
    { x: 63, y: 68, label: 'Apio' },
  ] },
  'Dedos de queso': { src: prod('dedos'), alt: 'Dedos de queso con ranch', spots: [
    { x: 51, y: 57, label: 'Dedos de queso empanizados' },
    { x: 47.5, y: 77.5, label: 'Ranch para acompañar' },
  ] },
  'Ensalada Boneless': { src: prod('ensalada'), alt: 'Ensalada con boneless, jamón y queso', spots: [
    { x: 52, y: 58, label: 'Boneless en salsa' },
    { x: 22.2, y: 76.3, label: 'Lechuga fresca' },
    { x: 37, y: 52, label: 'Jamón y queso' },
  ] },
  Panchas: { src: prod('panchas'), alt: 'Panchas: papas con queso, ranch y tocino', spots: [
    { x: 30, y: 67.1, label: 'Papas sazonadas' },
    { x: 44.4, y: 50, label: 'Queso' },
    { x: 41.1, y: 76.3, label: 'Ranch' },
    { x: 50, y: 36.8, label: 'Tocino' },
  ] },
  'Panchas Especiales': { src: prod('panchas-especiales'), alt: 'Panchas Especiales con boneless en salsa', spots: [
    { x: 52.2, y: 36.8, label: 'Trocitos de boneless en salsa' },
    { x: 58.9, y: 60.5, label: 'Ranch y tocino' },
    { x: 38.9, y: 67.1, label: 'Papas sazonadas con queso' },
  ] },
  'Panchas Familiares': { src: prod('panchas-familiares'), alt: 'Charola familiar de panchas con boneless', spots: [
    { x: 50, y: 50, label: 'Tamaño familiar: 3 a 5 personas' },
    { x: 66.7, y: 63.2, label: 'Boneless en salsa' },
    { x: 31.1, y: 67.1, label: 'Papas con queso, ranch y tocino' },
  ] },
  'Individual Alitas': { src: prod('individual'), alt: 'Paquete individual con alitas, aros de cebolla y dedos de queso', spots: [
    { x: 25.6, y: 67.1, label: '6 alitas en salsa' },
    { x: 55.6, y: 78.9, label: '4 aros de cebolla' },
    { x: 71.1, y: 57.9, label: '2 dedos de queso' },
    { x: 55.6, y: 51.3, label: 'Zanahoria y apio' },
  ] },
  'Paquete Kids': { src: prod('kids'), alt: 'Paquete Kids con boneless, dedos de queso y papas', spots: [
    { x: 34.4, y: 76.3, label: '150 g de boneless' },
    { x: 21.1, y: 55.3, label: '2 dedos de queso' },
    { x: 70, y: 67.1, label: 'Papas sazonadas' },
    { x: 45.6, y: 47.4, label: 'Zanahoria y apio' },
  ] },
}

// Foto de cada producto en el menú (public/img/menu), por nombre exacto como views: recortes sin fondo de las
// fotos de estudio; las que solo tenían foto de Instagram se rehicieron en estudio con Magnific tomándola de
// referencia. Agua natural y las latas no tenían foto: se hicieron con Magnific con el estilo de la Limonada.
// Paquetes a 720 px de ancho, filas cuadradas de 288 px. Sin foto = "Foto pendiente".
// ?v: sube el número al cambiar una foto para que el navegador no muestre la anterior.
const foto = (f: string) => `${import.meta.env.BASE_URL}img/menu/${f}.webp?v=6`
const FOTOS: Record<string, string> = {
  'Paquete 1': foto('paquete-1'), 'Paquete 2': foto('paquete-2'), 'Paquete 3': foto('paquete-2'),
  'Paquete 4': foto('paquete-4'), 'Paquete 5': foto('paquete-4'), 'Paquete Boneless': foto('paquete-boneless'),
  'Panchas Familiares': foto('panchas-familiares'), Sampler: foto('sampler'), 'Chillin Corns': foto('chillin-corns'),
  'Orden de papas': foto('orden-de-papas'), 'Papas con queso': foto('papas-con-queso'), 'Aros de cebolla': foto('aros-de-cebolla'),
  Chocoflan: foto('chocoflan'), Cheesecake: foto('cheesecake'), 'Pastel de zanahoria': foto('pastel-de-zanahoria'),
  'Pastel de chocolate': foto('pastel-de-chocolate'), Limonada: foto('limonada'), 'Té de la casa': foto('te-de-la-casa'),
  'Agua natural': foto('agua-natural'), 'Soda de bote': foto('soda-de-bote'), 'Dr. Pepper': foto('dr-pepper'), 'Té Arizona': foto('te-arizona'),
  Panchas: foto('panchas'), 'Panchas Especiales': foto('panchas-especiales'),
  'Ensalada Boneless': foto('ensalada'), 'Dedos de queso': foto('dedos'), 'Individual Alitas': foto('individual'), 'Individual Boneless': foto('individual-boneless'), 'Paquete Kids': foto('kids'),
}
export const fotoDe = (name: string): string | undefined => FOTOS[name] ?? views[name]?.src

// price '' = aún sin precio: se muestra "En sucursal" y no se puede agregar al pedido.
export type Item = { name: string; price: number | string; desc?: string; tag?: string }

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
  { name: 'Ensalada Boneless', price: 153, desc: 'Lechuga, zanahoria, piña, jamón, queso y boneless en salsa al gusto. Opcional pechuga a la parrilla.' },
  { name: 'Sampler', price: 530, desc: 'Una probadita de todo: boneless, 12 alitas, 6 dedos de queso, 6 aros de cebolla y papas.', tag: 'Para compartir' },
  { name: 'Orden de papas', price: 95, desc: '½ orden $55' },
  { name: 'Papas con queso', price: 105 },
  { name: 'Aros de cebolla', price: '90 / 180', desc: '6 o 12 piezas' },
  { name: 'Dedos de queso', price: '115 / 230', desc: '6 o 12 piezas' },
  { name: 'Chillin Corns', price: '', desc: 'Elotitos doraditos y crujientes, perfectos para dippear en tu salsa favorita. Solo en sucursal Granja y Kennedy.', tag: 'Nuevo' },
]

export const postres: Item[] = [
  { name: 'Chocoflan', price: 90 },
  { name: 'Cheesecake', price: 90 },
  { name: 'Pastel de zanahoria', price: 90 },
  { name: 'Pastel de chocolate', price: 90 },
]

export const bebidas: Item[] = [
  { name: 'Agua natural', price: 22 },
  { name: 'Limonada', price: 37 },
  { name: 'Limonada rosa', price: 40 },
  { name: 'Jamaica', price: 37 },
  { name: 'Horchata', price: 37 },
  { name: 'Té de la casa', price: 37 },
  { name: 'Soda de bote', price: 37 },
  { name: 'Dr. Pepper', price: 42 },
  { name: 'Té Arizona', price: 42 },
]

// Coordenadas tomadas de la ficha de cada sucursal en Google Maps.
// tel: número para Llamar cuando no es el mismo del WhatsApp (Hermosillo: WhatsApp 631 198 5510, publicación de jun 2026).
// mapa: qué buscar en el mapa cuando "Chillin Wings, <dirección>" no da con la sucursal.
// whatsapp: número que recibe los pedidos para llevar (y el de Llamar), con 52 al inicio.
// Tomados de sus publicaciones de Instagram ("Conoce nuestras sucursales" y "Horarios").
// Vacío = los pedidos llegan a WHATSAPP_GENERAL.
export type Sucursal = { name: string; address: string; hours: string[]; lat: number; lng: number; whatsapp: string; tel?: string; mapa?: string }
export const sucursales: Sucursal[] = [
  { name: 'Granja y Kennedy', address: 'Navojoa 615, Granja y Kennedy, 84066 Heroica Nogales, Son.', hours: ['Lunes a domingo: 1:00 PM a 10:30 PM'], lat: 31.2987325, lng: -110.9495271, whatsapp: '526311985510', tel: '526313145324' },
  { name: 'Granja', address: 'Cjon. Hermosillo 173, Granja, 84000 Nogales, Son.', hours: ['Lunes a jueves: 1:00 PM a 9:00 PM', 'Viernes y sábado: 1:00 PM a 10:00 PM', 'Domingo: 5:30 PM a 10:00 PM'], lat: 31.3029415, lng: -110.9461399, whatsapp: '526311629142' },
  { name: '5 de Mayo', address: 'C. Elías 1730, Loc 2-B, 5 de Mayo, 84000 Heroica Nogales, Son.', hours: ['Lunes a jueves: 1:00 PM a 9:00 PM', 'Viernes a domingo: 1:00 PM a 10:00 PM'], lat: 31.3017798, lng: -110.9388299, whatsapp: '526311588287' },
  // Sin ficha propia en Google Maps: coordenadas del Coliseo Taurino; horario y teléfono de su publicación de feb 2024.
  { name: 'Coliseo Taurino', address: 'Calle de la Fuente 3, Col. Moderna, Heroica Nogales, Son.', hours: ['Lunes: cerrado', 'Martes a domingo: 5:00 PM a 10:30 PM'], lat: 31.3067295, lng: -110.9443587, whatsapp: '526311728933', mapa: '31.3067295,-110.9443587' },
]
// Teléfono de la página oficial de Facebook (el mismo del botón Llamar).
export const WHATSAPP_GENERAL = '526313145324'

type Punto = { lat: number; lng: number }
// Distancia en línea recta (haversine), en km.
export function km(a: Punto, b: Punto) {
  const r = Math.PI / 180
  const h = Math.sin(((b.lat - a.lat) * r) / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lng - a.lng) * r) / 2) ** 2
  return 12742 * Math.asin(Math.sqrt(h))
}
// Índice de la sucursal más cercana al punto.
export const masCercana = (p: Punto, lista = sucursales) =>
  lista.reduce((best, s, i) => (km(p, s) < km(p, lista[best]) ? i : best), 0)
