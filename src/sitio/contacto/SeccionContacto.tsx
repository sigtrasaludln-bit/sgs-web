import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { useToast } from '../../components/Toasts'
import { SITIO } from '../contenido'
import './contacto.css'

// Sección «Contacto» de la portada: Visítanos (con el mapa de Google detrás), Llámanos y Escríbenos.
// Todos los datos salen de SITIO.contacto (contenido.ts); lo que esté vacío no se muestra.

const c = SITIO.contacto
const d = (n: number) => ({ '--d': n }) as CSSProperties
const conEspacios = (n: string) => n.replace(/(\d{3})(\d{3})(\d{3})/, '$1 $2 $3')

/** ¿Está abierto ahora? Con la hora de Lima, aunque el visitante esté en otro país. */
function abiertoAhora(ahora = new Date()) {
  const p = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Lima', weekday: 'short', hour: 'numeric', minute: 'numeric', hour12: false }).formatToParts(ahora)
  const dia = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(p.find((x) => x.type === 'weekday')?.value ?? '') + 1
  const h = (Number(p.find((x) => x.type === 'hour')?.value) % 24) + Number(p.find((x) => x.type === 'minute')?.value) / 60
  return c.atencion.dias.includes(dia) && h >= c.atencion.desde && h < c.atencion.hasta
}

const hora = (h: number) => (h < 12 ? `${h} a. m.` : `${h === 12 ? 12 : h - 12} p. m.`)
const LETRA = ['L', 'M', 'M', 'J', 'V', 'S', 'D']
const dias = c.atencion.dias.join() === '1,2,3,4,5' ? 'L–V' : c.atencion.dias.join() === '1,2,3,4,5,6' ? 'L–S' : c.atencion.dias.map((n) => LETRA[n - 1]).join(', ')

function Icono({ children }: { children: ReactNode }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{children}</svg>
}
const IcoPin = () => <Icono><path d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12z" /><circle cx="12" cy="10" r="2.6" /></Icono>
const IcoTel = () => <Icono><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z" /></Icono>
const IcoMsj = () => <Icono><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></Icono>
const IcoCorreo = () => <Icono><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></Icono>
const IcoRuta = () => <Icono><path d="m3 11 19-9-9 19-2-8-8-2z" /></Icono>
const IcoCopiar = () => <Icono><rect x="9" y="9" width="12" height="12" rx="2" /><path d="M5 15V5a2 2 0 0 1 2-2h10" /></Icono>
const IcoReloj = () => <Icono><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></Icono>
const IcoWa = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 11.9 11.9 0 0 0 4.6 4c1.7.7 2.4.8 3.2.7a2.8 2.8 0 0 0 1.8-1.3 2.3 2.3 0 0 0 .2-1.3c-.1-.1-.3-.2-.5-.3z" /></svg>
)

export default function SeccionContacto() {
  const avisar = useToast()
  const [abierto, setAbierto] = useState(() => abiertoAhora())
  useEffect(() => {
    const t = setInterval(() => setAbierto(abiertoAhora()), 60_000)
    return () => clearInterval(t)
  }, [])

  const copiar = async (texto: string, que: string) => {
    try {
      await navigator.clipboard.writeText(texto)
      avisar({ tipo: 'exito', titulo: `${que} copiado` })
    } catch {
      avisar({ tipo: 'info', titulo: texto })
    }
  }

  const rutaMaps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(c.mapa || c.direccion)}`
  const mapaFondo = `https://maps.google.com/maps?q=${encodeURIComponent(c.mapa || c.direccion)}&z=16&output=embed`
  const [calle, ...resto] = c.direccion.split(' – ')
  const msjWa = encodeURIComponent('Hola, tengo una consulta para el sindicato.')

  return (
    <section id="contacto" className="ct mx-auto max-w-6xl scroll-mt-20 px-4 py-20" aria-labelledby="t-contacto">
      <p className="revela text-sm font-semibold uppercase tracking-wider text-marca-700 noche:text-[#7DB8F2]">Contacto</p>
      <h2 id="t-contacto" className="revela titulo-seccion mt-1 text-3xl font-bold tracking-tight text-marca-900 noche:text-[#E6EEF8]" style={d(1)}>Escríbenos</h2>
      <p className="revela mt-3 max-w-2xl text-slate-600 noche:text-[#A9BCD6]" style={d(2)}>
        ¿Tienes una consulta sobre tu afiliación, un descuento o un problema laboral? Acércate a nuestro local o comunícate con la Junta Directiva.
      </p>

      <div className="ct-grid">
        {c.direccion && (
          <article className="ct-tarjeta ct-con-mapa revela" style={d(2)}>
            <div className="ct-mapa" aria-hidden>
              <iframe src={mapaFondo} title="Mapa del local sindical" loading="lazy" tabIndex={-1} referrerPolicy="no-referrer-when-downgrade" />
            </div>
            <div className="ct-contenido">
              <span className="ct-icono"><IcoPin /></span>
              <h3>Visítanos</h3>
              <p className="ct-dato">{calle}{resto.length > 0 && <><br />{resto.join(' – ')}</>}</p>
              {c.horario && (
                <span className={`ct-estado${abierto ? ' abierto' : ''}`} title={c.horario}>
                  <i aria-hidden />
                  {abierto ? `Abierto ahora · hasta las ${hora(c.atencion.hasta)}` : `Cerrado ahora · ${dias} de ${hora(c.atencion.desde)} a ${hora(c.atencion.hasta)}`}
                </span>
              )}
              <div className="ct-acciones">
                <a className="ct-btn ct-sec" href={rutaMaps} target="_blank" rel="noopener noreferrer"><IcoRuta />Cómo llegar</a>
                <button type="button" className="ct-btn ct-sec ct-solo" onClick={() => copiar(c.direccion.replaceAll(' – ', ', '), 'Dirección')} aria-label="Copiar dirección"><IcoCopiar /></button>
              </div>
            </div>
          </article>
        )}

        {c.telefonos.length > 0 && (
          <article className="ct-tarjeta revela" style={d(3)}>
            <span className="ct-icono"><IcoTel /></span>
            <h3>Llámanos</h3>
            <p className="ct-sub">Junta Directiva · llamada o WhatsApp</p>
            <ul className="ct-lista">
              {c.telefonos.map((t) => (
                <li key={t.numero}>
                  <span className="ct-ini" aria-hidden>{t.iniciales}</span>
                  <span className="ct-quien"><small>{t.cargo}</small><strong>{conEspacios(t.numero)}</strong></span>
                  <a className="ct-mini ct-tel" href={`tel:+51${t.numero}`} aria-label={`Llamar a ${t.cargo}`}><IcoTel /></a>
                  <a className="ct-mini ct-w" href={`https://wa.me/51${t.numero}`} target="_blank" rel="noopener noreferrer" aria-label={`WhatsApp de ${t.cargo}`}><IcoWa /></a>
                </li>
              ))}
            </ul>
          </article>
        )}

        {(c.correo || c.whatsapp) && (
          <article className="ct-tarjeta ct-destacada revela" style={d(4)}>
            <span className="ct-icono"><IcoMsj /></span>
            <h3>Escríbenos</h3>
            <p className="ct-dato">Cuéntanos tu caso: afiliación, aportes, descuentos o un problema en tu centro de trabajo.</p>
            {c.correo && (
              <div className="ct-correo">
                <span>{c.correo.split('@')[0]}@<wbr />{c.correo.split('@')[1]}</span>
                <button type="button" onClick={() => copiar(c.correo, 'Correo')} aria-label="Copiar correo"><IcoCopiar /></button>
              </div>
            )}
            <p className="ct-reloj"><IcoReloj />Respondemos en horario de atención.</p>
            <div className="ct-acciones ct-pila">
              {c.correo && <a className="ct-btn ct-pri" href={`mailto:${c.correo}?subject=${encodeURIComponent('Consulta desde la página web')}`}><IcoCorreo />Enviar correo</a>}
              {c.whatsapp && <a className="ct-btn ct-wa" href={`https://wa.me/${c.whatsapp}?text=${msjWa}`} target="_blank" rel="noopener noreferrer"><IcoWa />WhatsApp</a>}
            </div>
          </article>
        )}
      </div>
    </section>
  )
}
