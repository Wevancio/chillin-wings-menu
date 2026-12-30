// Aviso de privacidad (LFPDPPP, arts. 15 y 16): el corto va donde se piden los datos y el completo se abre en ?privacidad.
// Si la página empieza a pedir otro dato o a mandarlo a otro servicio, hay que decirlo aquí y cambiar ACTUALIZADO.
import type { ReactNode } from 'react'
import { RESPONSABLE, logotipo } from '@/menu'
import { FOCUS, PRESS } from '@/ui'

const ACTUALIZADO = '30 de diciembre de 2026'
const ENLACE = `${import.meta.env.BASE_URL}?privacidad`

// Lo que aún falta que dé el dueño empieza con "[" y se ve marcado, para que nadie lo publique sin querer.
function Dato({ campo }: { campo: keyof typeof RESPONSABLE }) {
  const v = RESPONSABLE[campo]
  if (v.startsWith('[')) return <mark className="rounded bg-gold px-1 font-bold text-cocoa">{v}</mark>
  return campo === 'correo' ? <a href={`mailto:${v}`} className="break-words underline underline-offset-2">{v}</a> : v
}

export function EnlaceAviso({ className = '', children = 'Aviso de privacidad' }: { className?: string; children?: ReactNode }) {
  return <a href={ENLACE} target="_blank" rel="noreferrer" className={`rounded font-bold underline underline-offset-2 ${FOCUS} ${className}`}>{children}</a>
}

export function AvisoCorto({ className = '' }: { className?: string }) {
  return (
    <p className={`text-xs font-medium leading-relaxed text-cocoa/70 ${className}`}>
      <Dato campo="nombre" />, con domicilio en <Dato campo="domicilio" />, usa tu nombre, dirección, ubicación y pedido solo para
      atender tu pedido y decirte tu sucursal más cercana. Para limitar su uso o pedir que los borren, escribe a <Dato campo="correo" />.{' '}
      <EnlaceAviso>Lee el aviso de privacidad completo</EnlaceAviso>
    </p>
  )
}

function Parte({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="mt-9">
      <h2 className="text-xl font-black uppercase leading-tight">{titulo}</h2>
      <div className="mt-2 space-y-3 font-medium leading-relaxed text-cocoa/80 [&_li]:mt-1.5 [&_strong]:text-cocoa [&_ul]:list-disc [&_ul]:pl-5">{children}</div>
    </section>
  )
}

export function Privacidad() {
  const menu = <a href={import.meta.env.BASE_URL} className={`inline-flex min-h-11 items-center rounded-full bg-ember px-5 text-sm font-extrabold uppercase text-white hover:bg-flame ${PRESS} ${FOCUS}`}>Ver el menú</a>
  return (
    <>
      <header className="bg-cocoa px-5 py-6">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-4">
          <img src={logotipo} alt="Chillin Wings" width={560} height={354} className="h-auto w-28" />
          {menu}
        </div>
      </header>
      <main className="mx-auto max-w-2xl px-5 pb-16 pt-10 text-cocoa">
        <h1 className="text-3xl font-black uppercase leading-none sm:text-5xl">Aviso de privacidad</h1>
        <p className="mt-3 text-sm font-semibold text-cocoa/70">Última actualización: {ACTUALIZADO}</p>

        <Parte titulo="Quién cuida tus datos">
          <p><Dato campo="nombre" /> (“Chillin Wings”), con domicilio en <Dato campo="domicilio" />, es responsable de los datos personales que nos das en esta página, por WhatsApp o por teléfono.</p>
          <p>Las dudas y solicitudes sobre tus datos las atiende nuestra área de datos personales: <Dato campo="correo" />.</p>
        </Parte>

        <Parte titulo="Qué datos usamos">
          <ul>
            <li><strong>Para llevarte tu pedido:</strong> tu nombre, tu dirección de entrega, lo que pides, la hora y las notas que escribas.</li>
            <li><strong>Tu ubicación:</strong> solo si tocas “Usar mi ubicación” y le das permiso a tu navegador. Si ya se lo diste antes, la página la vuelve a usar al abrirse.</li>
            <li><strong>Tu teléfono:</strong> lo vemos cuando nos escribes por WhatsApp o nos llamas.</li>
          </ul>
          <p>No pedimos datos sensibles, como tu salud o tu religión, ni datos de tarjetas. Por favor no los escribas en las notas.</p>
        </Parte>

        <Parte titulo="Para qué los usamos">
          <ul>
            <li>Preparar tu pedido, cobrarlo y entregarlo.</li>
            <li>Comunicarnos contigo si hay una duda con tu pedido.</li>
            <li>Decirte cuál es tu sucursal más cercana, calcular a qué distancia queda tu entrega y ayudar al repartidor a llegar.</li>
            <li>Atender aclaraciones y quejas.</li>
          </ul>
          <p>Todos estos usos son necesarios para darte el servicio. No usamos tus datos para mandarte publicidad y no los vendemos. Si eso cambia, te pediremos permiso antes.</p>
          <p>Guardamos los datos de tu pedido solo el tiempo necesario para entregarlo, atender aclaraciones y cumplir con la ley.</p>
        </Parte>

        <Parte titulo="Por qué servicios pasan">
          <ul>
            <li><strong>WhatsApp (Meta):</strong> recibe el mensaje con tu pedido cuando tú lo envías.</li>
            <li><strong>Photon (komoot), un buscador de mapas:</strong> recibe la calle y colonia que escribes, sin tu nombre. Si usas tu ubicación en un pedido a domicilio, la recibe para encontrar tu calle.</li>
            <li><strong>Google:</strong> muestra los mapas, el menú y el tipo de letra de esta página, y para eso recibe datos técnicos de tu conexión. Si mandas tu ubicación en el pedido, va como un enlace de Google Maps.</li>
            <li><strong>GitHub o Vercel:</strong> guardan la página en internet y reciben datos técnicos de tu conexión cuando la abres.</li>
          </ul>
          <p>Algunos de estos servicios están fuera de México. Al escribir tu dirección, usar tu ubicación o enviar tu pedido, aceptas que pasen por ellos. Si no lo aceptas, no llenes esos campos: puedes llamar a tu sucursal y pasar por tu pedido.</p>
        </Parte>

        <Parte titulo="Qué se queda en tu teléfono">
          <p>Esta página no tiene una base de datos de clientes. Tu pedido, tu nombre y tu dirección se guardan en tu propio navegador para que no los escribas otra vez. Los borras cuando quieras desde tu navegador, al eliminar los datos de este sitio.</p>
          <p>La página no usa cookies de publicidad ni mide lo que haces. Los mapas de Google pueden usar sus propias cookies.</p>
        </Parte>

        <Parte titulo="Cómo limitar el uso de tus datos">
          <ul>
            <li>No compartas tu ubicación: puedes escribir tu dirección. También puedes quitarle el permiso a la página desde tu navegador.</li>
            <li>Escríbenos a <Dato campo="correo" /> y dinos qué uso quieres limitar.</li>
          </ul>
        </Parte>

        <Parte titulo="Tus derechos">
          <p>Puedes pedirnos ver tus datos, corregirlos, borrarlos u oponerte a que los usemos (derechos ARCO). También puedes retirar tu consentimiento en cualquier momento. No tiene costo, salvo copias o envíos.</p>
          <p>Escribe a <Dato campo="correo" /> con:</p>
          <ul>
            <li>Tu nombre y un medio para responderte.</li>
            <li>Un documento que compruebe tu identidad, o la de quien te representa.</li>
            <li>Qué derecho quieres ejercer y sobre qué datos.</li>
            <li>Algo que nos ayude a encontrarlos, como la fecha de tu pedido.</li>
          </ul>
          <p>Te respondemos en un máximo de 20 días hábiles. Si tu solicitud procede, la cumplimos en los 15 días hábiles siguientes. Si el caso lo justifica, cada plazo puede ampliarse una vez por el mismo tiempo.</p>
          <p>Si no quedas conforme, puedes acudir a la Secretaría Anticorrupción y Buen Gobierno.</p>
        </Parte>

        <Parte titulo="Cómo los protegemos">
          <p>La página usa una conexión cifrada (https) y no recibe pagos. Solo el personal que atiende y entrega tu pedido debe ver tus datos.</p>
        </Parte>

        <Parte titulo="Cambios a este aviso">
          <p>Si cambiamos este aviso, publicaremos la nueva versión en esta misma página, con su fecha de actualización.</p>
        </Parte>

        <div className="mt-10">{menu}</div>
      </main>
    </>
  )
}
