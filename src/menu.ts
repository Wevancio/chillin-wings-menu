// Fracciones (x0, y0, x1, y1) sobre las fotos de la carta impresa (1545×2000).
// shortcut: cada recorte descarga la carta completa (~430 KB) y supone ese tamaño; cambiar a fotos ya recortadas cuando el cliente mande las suyas.
export type Crop = { src: string; box: [number, number, number, number]; alt: string }

const m1 = `${import.meta.env.BASE_URL}img/menu-1.webp`
const m2 = `${import.meta.env.BASE_URL}img/menu-2.webp`

export const photos = {
  wings: { src: m2, box: [0.3, 0.13, 0.945, 0.415], alt: 'Canasta de alitas bañadas en salsa con zanahoria, apio y ranch' },
  combo: { src: m1, box: [0.43, 0.13, 0.87, 0.295], alt: 'Boneless, dedos de queso, apio, zanahoria y papas en canasta' },
  panchas: { src: m1, box: [0.52, 0.28, 0.99, 0.565], alt: 'Panchas: papas con queso, ranch, tocino y boneless en salsa' },
  platter: { src: m2, box: [0.43, 0.84, 0.945, 1], alt: 'Charola con alitas, boneless, papas, aros de cebolla y dedos de queso' },
  salad: { src: m2, box: [0.786, 0.495, 1, 0.7], alt: 'Ensalada con boneless, jamón, piña y queso' },
  dedos: { src: m2, box: [0.595, 0.685, 0.94, 0.845], alt: 'Dedos de queso con ranch' },
  cakes: { src: m1, box: [0.05, 0.735, 0.4, 0.905], alt: 'Pastel de zanahoria y pastel de chocolate' },
  drink: { src: m1, box: [0.4, 0.7, 0.686, 1], alt: 'Vaso de té de la casa con hielo' },
} satisfies Record<string, Crop>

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
