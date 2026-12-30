// Lo que mueve dinero: precios que llegan de la hoja y el pedido que se manda por WhatsApp.
// También lo que se calcula de las descripciones (para cuántas personas alcanza cada paquete).
import { expect, test, vi } from 'vitest'
import { HORARIO_DOMICILIO, conTel, masCercana, personas, sucursales, views } from '@/menu'
import { estado, estadoDe, general, revisaHora, semana } from '@/horario'
import { cantidad, ahorro, conNumero, conTipo, faltaMinimo, faltan, mensaje, notaDe, opciones, precioDe, total, type Linea } from '@/pedido'
import { FALLBACK, parseCSV, toMenu } from '@/sheet'
import { calleDe, limpiar } from '@/ubicacion'

const CSV = [
  'Sección,Nombre,Precio,Descripción,Etiqueta,Visible',
  'Paquetes,Paquete 1,370,"12 alitas, 6 aros, orden de papas.",,sí',
  'Paquetes,Paquete 3,"$1,050.00",,Para compartir,sí', // columna con formato de moneda
  'Wings,6 pzas,115,,,sí',
  'Sides,Aros de cebolla,90 / 180,6 o 12 piezas,,sí',
  'Sides,Chillin Corns,,Solo en una sucursal.,Nuevo,sí', // sin precio = "En sucursal"
  'Sides,Oculto,50,,,no',
  'Sides,Precio roto,abc,,,sí',
  'Promos,Sección desconocida,10,,,sí',
  'Bebidas,Limonada,$37,,,sí',
].join('\r\n')

test('lee la hoja: comas entre comillas, moneda, dos tamaños, sin precio y ocultos', () => {
  const m = toMenu(parseCSV(CSV))!
  expect(m.paquetes).toEqual([
    { name: 'Paquete 1', price: 370, desc: '12 alitas, 6 aros, orden de papas.' },
    { name: 'Paquete 3', price: 1050, tag: 'Para compartir' },
  ])
  expect(m.wings).toEqual([{ size: '6', unit: 'pzas', price: 115 }])
  expect(m.sides.map((s) => [s.name, s.price])).toEqual([['Aros de cebolla', '90 / 180'], ['Chillin Corns', '']])
  expect(m.bebidas).toEqual([{ name: 'Limonada', price: 37 }])
  // La hoja no trae salsas: se usan las guardadas para que se pueda pedir alitas.
  expect(m.salsas).toEqual(FALLBACK.salsas)
})

test('foto de la hoja: el link de un archivo de Drive; lo demás se ignora', () => {
  const foto = (s: string) => toMenu(parseCSV(`Sección,Nombre,Precio,Foto\nSides,Papas,95,${s}`))!.sides[0].foto
  expect(foto('https://drive.google.com/file/d/1aB_c-9/view?usp=sharing')).toBe('https://lh3.googleusercontent.com/d/1aB_c-9=w800')
  for (const s of ['', 'papas.jpg', 'https://drive.google.com/drive/folders/1aB', 'https://otro.com/file/d/1aB']) expect(foto(s)).toBeUndefined()
})

test('jarra de la hoja: solo con "sí" y un precio válido', () => {
  const jarra = (si: string, precio: string) => toMenu(parseCSV(`Sección,Nombre,Precio,Jarra,Precio jarra\nSides,Papas,95,,\nBebidas,Limonada,37,${si},"${precio}"`))!.bebidas[0]
  expect(jarra('sí', '150')).toEqual({ name: 'Limonada', price: 37, jarra: 150 })
  expect(jarra('Si', '$1,150')).toEqual({ name: 'Limonada', price: 37, jarra: 1150 })
  for (const [s, p] of [['no', '150'], ['', '150'], ['sí', ''], ['sí', 'pendiente'], ['sí', '0']]) expect(jarra(s, p)).toEqual({ name: 'Limonada', price: 37 })
})

test('una hoja sin columnas conocidas no reemplaza el menú', () => {
  expect(toMenu(parseCSV('a,b\n1,2'))).toBeNull()
  expect(toMenu(parseCSV(''))).toBeNull()
})

test('opciones: dos tamaños con su etiqueta; "En sucursal" no se puede agregar', () => {
  expect(opciones({ name: 'Aros', price: '90 / 180', desc: '6 o 12 piezas' })).toEqual([
    { label: '6 pzas', price: 90 },
    { label: '12 pzas', price: 180 },
  ])
  expect(opciones({ name: 'Corns', price: '' })).toEqual([])
  // Lo que anuncia la descripción también se puede pedir a ese precio.
  expect(opciones({ name: 'Orden de papas', price: 95, desc: '½ orden $55' })).toEqual([{ label: '', price: 95 }, { label: '½ orden', price: 55 }])
  expect(opciones({ name: 'Ranch', price: 25, desc: '3 × $70' })).toEqual([{ label: '', price: 25 }, { label: '3 pzas', price: 70 }])
  expect(opciones({ name: 'Limonada', price: 37, jarra: 150 })).toEqual([{ label: '', price: 37 }, { label: 'Jarra', price: 150 }])
  expect(FALLBACK.paquetes.every((p) => opciones(p).length === 1)).toBe(true)
})

test('ahorro: paquete contra lo mismo suelto, y nada si no se puede calcular exacto', () => {
  expect(FALLBACK.paquetes.map((p) => ahorro(FALLBACK, p))).toEqual([
    40, // 225 + 90 + 95 - 370
    45, // 225 + 90 + 115 + 95 - 480
    65, // 2×225 + 180 + 230 + 95 - 890
    45, // 150 + 90 + 115 + 95 - 405
    50, // 300 + 90 + 115 + 95 - 550
    0, 0, 0, 0, // 4 aros, papas sazonadas o 150 g no se venden sueltos
  ])
  const p = { name: 'X', desc: '12 alitas y un refresco', price: 100 }
  expect(ahorro(FALLBACK, p)).toBe(0) // el refresco no se sabe cuánto cuesta
  expect(ahorro(FALLBACK, { ...p, desc: '12 alitas.' })).toBe(125)
  expect(ahorro(FALLBACK, { ...p, desc: '12 alitas.', price: 300 })).toBe(0) // más caro que suelto: no se anuncia
})

test('personas: para cuántos alcanza cada paquete según su descripción', () => {
  expect(FALLBACK.paquetes.map((p) => [p.name, personas(p.desc)])).toEqual([
    ['Paquete 1', '2 personas'],
    ['Paquete 2', '2 a 3 personas'],
    ['Paquete 3', '4 a 5 personas'],
    ['Paquete 4', '2 personas'],
    ['Paquete 5', '2 a 3 personas'],
    ['Individual Alitas', '1 persona'],
    ['Individual Boneless', '1 persona'],
    ['Paquete Boneless', '1 persona'],
    ['Paquete Kids', '1 persona'],
  ])
  expect(personas('10 alitas y 250 gr de boneless')).toBe('1 a 2 personas') // 10 + 5 = 1.5 Individuales
  expect(personas('Sin cantidades.')).toBeUndefined()
  expect(personas()).toBeUndefined()
})

test('el pedido guardado toma el precio actual y el mensaje suma bien', () => {
  const menu = toMenu(parseCSV(CSV))!
  expect(precioDe(menu, { name: 'Wings', opcion: '6 pzas' })).toBe(115)
  expect(precioDe(menu, { name: 'Aros de cebolla', opcion: '12 pzas' })).toBe(180)
  expect(precioDe(menu, { name: 'Chillin Corns', opcion: '' })).toBeUndefined()

  const lineas: Linea[] = [
    { id: '1', name: 'Paquete 3', opcion: '', price: 1050, qty: 2, salsa: '', conSalsa: false },
    { id: '2', name: 'Wings', opcion: '6 pzas', price: 115, qty: 1, salsa: 'BBQ', conSalsa: true },
    { id: '3', name: 'Panchas Especiales', opcion: '', price: 180, qty: 1, salsa: 'Mango', conSalsa: true, nota: ' sin tocino ' },
    { id: '4', name: 'Orden de papas', opcion: '', price: 95, qty: 1, salsa: '', conSalsa: false, nota: 'bien doradas' },
    { id: '5', name: 'Limonada', opcion: 'Jarra', price: 120, qty: 1, salsa: '', conSalsa: false, tipo: 'Mineral', nota: 'sin hielo' },
  ]
  expect(total(lineas)).toBe(2610)
  const texto = mensaje(lineas, { direccion: 'Navojoa 615, Kennedy', sucursal: 'Granja', nombre: 'Ana', hora: '', notas: '' })
  expect(texto).toContain('Quiero pedir a domicilio')
  expect(texto).toContain('• 2 × Paquete 3: $2,100')
  expect(texto).toContain('• 1 × Wings 6 pzas (salsa BBQ): $115')
  expect(texto).toContain('• 1 × Panchas Especiales (salsa Mango, sin tocino): $180')
  expect(texto).toContain('• 1 × Orden de papas (bien doradas): $95')
  expect(texto).toContain('• 1 × Limonada Jarra (mineral, sin hielo): $120')
  expect(texto).toContain('Envío a domicilio: $20\nTotal: $2,630') // el envío se suma al total
  expect(texto).toContain('Entregar en: Navojoa 615, Kennedy\nSucursal más cercana: Granja') // sin GPS no va el link del mapa
  expect(texto).toContain('Hora: Lo antes posible')
  expect(mensaje(lineas, { direccion: 'Navojoa 615', nombre: 'Ana', hora: '', notas: '' })).not.toContain('Sucursal')
  const conGps = mensaje(lineas, { direccion: 'Navojoa 615, Kennedy', sucursal: 'Granja', nombre: 'Ana', hora: '', notas: '', ubicacion: { lat: 31.3, lng: -110.94 } })
  expect(conGps).toContain('Entregar en: Navojoa 615, Kennedy\nUbicación: https://www.google.com/maps/dir/?api=1&destination=31.3,-110.94\nSucursal')
})

test('un producto no se agrega sin salsa, natural o mineral, y decir si lleva cambios', () => {
  const que = (l: Partial<Linea> & { name: string }) => faltan({ conSalsa: false, salsa: '', ...l }, FALLBACK.salsas)
  expect(que({ name: 'Wings', conSalsa: true })).toEqual(['salsa', 'cambios'])
  expect(que({ name: 'Wings', conSalsa: true, salsa: 'BBQ' })).toEqual(['cambios'])
  expect(que({ name: 'Wings', conSalsa: true, salsa: 'BBQ', nota: '' })).toEqual([])
  expect(que({ name: 'Wings', conSalsa: true, salsa: 'Ya no hay', nota: '' })).toEqual(['salsa']) // la quitaron de la hoja
  expect(que({ name: 'Salsa extra', conSalsa: true, salsa: 'BBQ' })).toEqual([])
  expect(que({ name: 'Limonada' })).toEqual(['tipo'])
  expect(que({ name: 'Limonada', tipo: 'Mineral' })).toEqual([])
  expect(que({ name: 'Cheesecake' })).toEqual([])
  // "Así como viene" cuenta como respuesta; "otro cambio" sin escribir, no.
  expect(notaDe([], '')).toBeUndefined()
  expect(notaDe(['así como viene'], '')).toBe('')
  expect(notaDe(['otro cambio'], '  ')).toBeUndefined()
  expect(notaDe(['sin tocino', 'otro cambio'], ' bien dorado ')).toBe('sin tocino, bien dorado')
})

test('a domicilio lejos: mínimo de $250 sin contar el envío; cerca o sin saber la distancia, no se detiene', () => {
  expect([faltaMinimo(195, 3.1), faltaMinimo(249, 5), faltaMinimo(250, 5), faltaMinimo(195, 3), faltaMinimo(195)]).toEqual([55, 1, 0, 0, 0])
  const texto = (price: number, distancia?: number) =>
    mensaje([{ id: '1', name: 'Paquete', opcion: '', price, qty: 1, salsa: '', conSalsa: false }], { direccion: 'X 1', nombre: 'Ana', hora: '', notas: '', distancia })
  expect(texto(250, 4.2)).toContain('Total: $270') // los $20 se cobran siempre
  expect(texto(250, 4.2)).toContain('Distancia: 4.2 km')
  expect(texto(195)).toContain('Distancia: sin confirmar')
  expect(texto(250)).not.toContain('Distancia')
})

test('la dirección lleva número de casa, o s/n', () => {
  expect(['Navojoa 615, Granja', 'Calle Ures s/n', 'Ures sin número', 'Av. 5 de Mayo 12'].every(conNumero)).toBe(true)
  expect(['Calle Navojoa', 'Av. 5 de Mayo, Centro'].some(conNumero)).toBe(false)
})

test('hora de entrega: dentro del horario de envíos y que no haya pasado', () => {
  const h = (hora: string, ahora: string) => revisaHora(hora, HORARIO_DOMICILIO, new Date(`2026-12-21T${ahora}-07:00`))
  expect(h('', '15:00')).toBeUndefined()
  expect(h('', '23:00')).toMatch('elige para qué hora')
  expect(h('18:00', '15:00')).toBeUndefined()
  expect(h('14:00', '15:00')).toMatch('ya pasó')
  expect(h('23:30', '15:00')).toMatch('no hay envíos')
  expect(h('14:00', '23:00')).toBeUndefined() // ya cerrado: es para mañana
})

test('Coliseo Taurino cerrado hasta el 4 de enero de 2027; después vuelve solo a su horario', () => {
  const coliseo = sucursales.find((s) => s.name === 'Coliseo Taurino')!
  expect(estadoDe(coliseo, new Date('2027-01-03T18:00-07:00'))).toMatchObject({ abierta: false, texto: 'Cerrado · reabre el 4 de enero' })
  expect(estadoDe(coliseo, new Date('2027-01-05T18:00-07:00'))?.abierta).toBe(true)
})

test('horario para Google: días en inglés, 24 horas y sin los días cerrados', () => {
  const dias = semana(['Lunes: cerrado', 'Martes a jueves: 1:00 PM a 9:30 PM', 'Viernes a domingo: 12:00 PM a 10:00 PM'])
  expect(dias.map((d) => `${d.dayOfWeek} ${d.opens}-${d.closes}`)).toEqual([
    'Sunday 12:00-22:00', 'Tuesday 13:00-21:30', 'Wednesday 13:00-21:30', 'Thursday 13:00-21:30', 'Friday 12:00-22:00', 'Saturday 12:00-22:00',
  ])
})

test('natural o mineral: solo en las limonadas y el agua', () => {
  expect(FALLBACK.bebidas.map((b) => b.name).filter(conTipo)).toEqual(['Agua', 'Limonada', 'Limonada rosa'])
  expect(conTipo('Agua de jamaica')).toBe(false)
})

test('cada "Ver qué lleva" es de un producto del menú, sus fotos existen y los marcados van primero', () => {
  const archivos = new Set(Object.keys(import.meta.glob('/public/img/**/*.webp')))
  const archivo = (url: string) => url.replace(import.meta.env.BASE_URL, '/public/').split('?')[0]
  const nombres = [...FALLBACK.paquetes, ...FALLBACK.sides].map((p) => p.name).concat('Wings', 'Boneless')
  for (const [name, v] of Object.entries(views)) {
    expect(nombres, name).toContain(name)
    expect([v.src, ...v.lleva.map((g) => g.img)].map(archivo).filter((f) => !archivos.has(f)), name).toEqual([])
    // El número de cada punto es su lugar en la lista: después del primero sin marcar ya no puede haber marcados.
    const sin = v.lleva.findIndex((g) => g.x === undefined)
    expect(sin < 0 || v.lleva.slice(sin).every((g) => g.x === undefined), name).toBe(true)
  }
})

test('sucursal más cercana para llamar o recoger: Squadra ya tiene teléfono (dic 2026) y recibe las de su zona', () => {
  const squadra = sucursales.find((s) => s.name === 'Squadra Padel Club')!
  expect(conTel[masCercana(squadra, conTel)]).toBe(squadra)
})

test('abierto o cerrado, con la hora de Sonora y el horario de cada sucursal', () => {
  const h = (name: string) => sucursales.find((s) => s.name === name)!.hours
  const a = (iso: string) => new Date(`${iso}-07:00`) // Sonora
  const lunes = '2026-12-21', martes = '2026-12-22', domingo = '2026-12-27'
  expect(estado(h('5 de Mayo'), a(`${lunes}T12:59`))).toEqual({ abierta: false, texto: 'Cerrado · abre hoy 1:00 PM', en: 1 })
  expect(estado(h('5 de Mayo'), a(`${lunes}T13:00`))?.texto).toBe('Abierto · cierra 9:00 PM')
  expect(estado(h('5 de Mayo'), a(`${lunes}T21:00`))?.texto).toBe('Cerrado · abre mañana 1:00 PM')
  expect(estado(h('5 de Mayo'), a(`${domingo}T21:30`))?.texto).toBe('Abierto · cierra 10:00 PM') // viernes a domingo
  expect(estado(h('Coliseo Taurino'), a(`${domingo}T23:00`))?.texto).toBe('Cerrado · abre el martes 5:00 PM') // lunes cerrado
  expect(estado(h('Coliseo Taurino'), a(`${martes}T17:00`))?.abierta).toBe(true)
  expect(estado([])).toBeUndefined()
  expect(general(a(`${lunes}T22:45`))?.texto).toBe('Abierto ahora') // solo queda la Granja, hasta las 11
  expect(general(a(`${lunes}T23:30`))?.texto).toBe('Cerrado · abre mañana 1:00 PM')
  // A domicilio se deja de recibir a las 10:30, aunque la Granja siga abierta.
  expect(estado(HORARIO_DOMICILIO, a(`${lunes}T22:29`))?.abierta).toBe(true)
  expect(estado(HORARIO_DOMICILIO, a(`${lunes}T22:30`))?.texto).toBe('Cerrado · abre mañana 1:00 PM')
  // Todas las líneas de horario se entienden: cada día de la semana cae en alguna.
  for (const s of sucursales.filter((x) => x.hours.length)) {
    for (const l of s.hours) expect(estado([l.replace(/cerrado$/, '1:00 PM a 2:00 PM')]), `${s.name}: ${l}`).toBeDefined()
  }
})

test('la dirección escrita se busca sin números ni "calle", "col."…', () => {
  expect(limpiar('Calle Sonora 120, Col. Kennedy')).toBe('Sonora, Kennedy')
  expect(limpiar('C. Elías 1730, Colonia 5 de Mayo')).toBe('Elías, 5 de Mayo') // "5 de" es parte del nombre
  expect(limpiar('Av. Obregón #45 int. 3, Centro')).toBe('Obregón, Centro')
  expect(limpiar('123')).toBe('')
})

test('con el GPS se pone solo la calle más cercana, nunca el número de la casa de al lado', async () => {
  // Respuestas con la forma que da Photon en Nogales (dic 2026).
  const responde = (...cosas: object[]) =>
    vi.stubGlobal('fetch', async () => ({ ok: true, json: async () => ({ features: cosas.map((properties) => ({ properties })) }) }))
  const aqui = { lat: 31.3, lng: -110.94 }
  responde({ type: 'other', name: 'Plaza de Toros' }, { type: 'house', name: 'Coppel', street: 'Avenida Álvaro Obregón', housenumber: '1770' })
  expect(await calleDe(aqui)).toBe('Avenida Álvaro Obregón')
  responde({ type: 'street', name: 'Calle Magdalena' })
  expect(await calleDe(aqui)).toBe('Calle Magdalena')
  responde({ type: 'other', name: 'Plaza de Toros' })
  expect(await calleDe(aqui)).toBe('')
  vi.unstubAllGlobals()
})

test('cantidad: enteros de 1 a 50; lo demás no entra al pedido', () => {
  expect([1, 50, 51, 9999999, 0, -1, 1.5, NaN].map(cantidad)).toEqual([1, 50, 50, 50, 0, 0, 0, 0])
})
