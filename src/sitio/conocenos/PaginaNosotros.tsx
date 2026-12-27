import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router'
import HistoriaRelato from '../relato/HistoriaRelato'
import SeccionConvenios from '../SeccionConvenios'
import ConstanciaJunta from '../junta/ConstanciaJunta'
import { fechaJunta, iniciales, nombrePropio, useJunta } from '../junta/datos'
import { prefiereQuieto } from '../sello/datos'
import { DISENO_WEB, extraDe } from './equipo'
import './conocenos.css'

/*
 * Página «Nosotros» (/nosotros): la historia completa (Origen → Gracias), el equipo de la Junta Directiva
 * y las confederaciones y convenios. El menú «Nosotros» de la cabecera lleva a cada parte con #ancla.
 */


/** Preguntas frecuentes: la primera (otro sindicato) abierta, con su botón al formato de renuncia. */
function PreguntasFrecuentes() {
  const fuerte = (t: string) => <b className="cn-faq-b">{t}</b>
  return (
    <section id="preguntas" className="mx-auto max-w-3xl scroll-mt-24 px-4 pt-14" aria-labelledby="t-preguntas">
      <p className="cn-ceja">Dudas comunes</p>
      <h2 id="t-preguntas" className="cn-titulo">Preguntas frecuentes</h2>
      <div className="cn-faq">
        <details open>
          <summary>Estoy afiliado a otro sindicato, ¿puedo pasarme a SIGTRASALUD?</summary>
          <div className="cn-faq-r">
            <p>Sí, y el trámite es sencillo:</p>
            <ol>
              <li>{fuerte('Llena tu formato de renuncia')} en línea: toma unos 2 minutos.</li>
              <li>{fuerte('Imprímelo, fírmalo y pon tu huella.')} Entrégalo en Recursos Humanos de la DIRIS Lima Norte y guarda una copia con el sello de recibido.</li>
              <li>{fuerte('Llena tu ficha de afiliación')} y la autorización de descuento de SIGTRASALUD.</li>
            </ol>
            <p>Así dejas de aportar a tu sindicato anterior y no te descuentan dos cuotas a la vez.</p>
            <div className="cn-faq-botones">
              <Link to="/afiliacion/renuncia" className="cn-btn cn-btn-azul">¿Vienes de otro sindicato? Formato de renuncia aquí</Link>
              <Link to="/afiliacion/ficha" className="cn-btn cn-btn-borde">Ficha de afiliación</Link>
            </div>
          </div>
        </details>
        <details>
          <summary>¿Quiénes pueden afiliarse?</summary>
          <div className="cn-faq-r"><p>Los trabajadores nombrados (D.L. 276) y CAS (D.L. 1057) de cualquier establecimiento de salud de la DIRIS Lima Norte. Solo necesitas tu DNI o Carnet de Extranjería.</p></div>
        </details>
        <details>
          <summary>¿Cuánto es el aporte mensual?</summary>
          <div className="cn-faq-r"><p>S/ 12 al mes, descontados por planilla: S/ 10 de cuota sindical (incluye gastos administrativos) y S/ 2 para el Presente Navideño.</p></div>
        </details>
        <details>
          <summary>¿Cómo reviso mis aportes y mi Presente Navideño?</summary>
          <div className="cn-faq-r">
            <p>En «Mi consulta», con tu DNI o Carnet de Extranjería, tu régimen (nombrado o CAS) y los últimos 4 dígitos de tu celular. No necesitas cuenta ni contraseña.</p>
            <div className="cn-faq-botones"><Link to="/consulta" className="cn-btn cn-btn-borde">Ir a Mi consulta</Link></div>
          </div>
        </details>
      </div>
    </section>
  )
}

/** Baja a la sección del #ancla (también cuando se llega desde otra página). */
function useBajarAlAncla(listo: boolean) {
  const { hash } = useLocation()
  useEffect(() => {
    if (!hash || !listo) return
    const id = decodeURIComponent(hash.slice(1))
    const t = requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ behavior: prefiereQuieto() ? 'auto' : 'smooth', block: 'start' }))
    return () => cancelAnimationFrame(t)
  }, [hash, listo])
}

const IcoWa = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.64.08-.3-.15-1.26-.46-2.4-1.48-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.61-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.21 3.07.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.7.63.71.22 1.36.19 1.87.12.57-.09 1.76-.72 2-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35M12.05 21.79h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.89-9.88 2.64 0 5.12 1.03 6.99 2.9a9.83 9.83 0 0 1 2.89 6.99c0 5.45-4.44 9.88-9.88 9.88M20.46 3.49A11.82 11.82 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.88 11.88 0 0 0 5.68 1.45h.01c6.55 0 11.89-5.34 11.89-11.89a11.82 11.82 0 0 0-3.48-8.41Z" /></svg>
)

function BotonWa({ numero, quien }: { numero: string; quien: string }) {
  return <a className="eq-wa" href={`https://wa.me/51${numero}`} target="_blank" rel="noopener noreferrer" aria-label={`WhatsApp de ${quien}`}><IcoWa /></a>
}

function Retrato({ foto, nombre, grande }: { foto?: string; nombre?: string | null; grande?: boolean }) {
  return (
    <span className={`eq-retrato${grande ? ' grande' : ''}`} aria-hidden>
      {foto ? <img src={foto} alt="" loading="lazy" decoding="async" /> : <b>{iniciales(nombre ?? null)}</b>}
    </span>
  )
}

type PropsTarjeta = { n?: number; etiqueta: string; nombre: string; iniciales: string; foto?: string; profesion?: string; whatsapp?: string; pie: string; disenador?: boolean }

/** Tarjeta de integrante: la foto flota arriba y se eleva al pasar el mouse; el cargo va en una píldora. */
function TarjetaIntegrante({ n, etiqueta, nombre, iniciales: ini, foto, profesion, whatsapp, pie, disenador }: PropsTarjeta) {
  return (
    <article className={`eq-card${disenador ? ' eq-disenador' : ''}`} tabIndex={0}>
      <div className="eq-foto">
        {foto ? <img src={foto} alt={`Foto de ${nombre}`} loading="lazy" decoding="async" /> : <span aria-hidden>{ini}</span>}
        {n && <b aria-hidden>{String(n).padStart(2, '0')}</b>}
      </div>
      <div className="eq-texto">
        <span className="eq-cargo">{etiqueta}</span>
        <h3>{nombre}</h3>
        {profesion && <p className="eq-prof">{profesion}</p>}
        <div className="eq-pie">
          <small>{pie}</small>
          {whatsapp ? <BotonWa numero={whatsapp} quien={disenador ? nombre : etiqueta} /> : <span className="eq-sin" aria-hidden>—</span>}
        </div>
      </div>
    </article>
  )
}

function Equipo() {
  const junta = useJunta()
  const [ver, setVer] = useState(false)
  const cerrar = useCallback(() => setVer(false), [])
  const j = junta.data
  const cargos = (j?.cargos ?? []).filter((c) => c.nombre)
  const [primero, ...resto] = cargos

  return (
    <section id="equipo" className="cn-equipo" aria-labelledby="t-equipo">
      <div className="mx-auto max-w-6xl px-4">
        <p className="cn-ceja">Organización</p>
        <h2 id="t-equipo" className="cn-titulo">Nuestro equipo</h2>
        <p className="cn-intro">
          La Junta Directiva elegida por los afiliados representa al sindicato ante la DIRIS Lima Norte y defiende nuestros derechos día a día.
          {j?.periodo && <> Periodo <b>{j.periodo}</b>{j.vigenciaHasta && <>, vigente hasta el {fechaJunta(j.vigenciaHasta)}</>}.</>}
        </p>

        {junta.isLoading && <p className="cn-nota">Cargando…</p>}
        {junta.error && <p className="cn-nota">No pudimos cargar la Junta Directiva. Intenta más tarde.</p>}

        {primero && (
          <>
            {/* Secretaría General: tarjeta principal */}
            <article className="cn-principal">
              <Retrato foto={extraDe(primero.cargo).foto} nombre={primero.nombre} grande />
              <div>
                <small>{primero.cargo}</small>
                <h3>{nombrePropio(primero.nombre ?? '')}</h3>
                {extraDe(primero.cargo).profesion && <p>{extraDe(primero.cargo).profesion}</p>}
                {extraDe(primero.cargo).whatsapp && <BotonWa numero={extraDe(primero.cargo).whatsapp!} quien={primero.cargo} />}
              </div>
            </article>

            {/* El resto del equipo: tarjetas con la foto que se eleva al pasar el mouse */}
            <div className="eq-rejilla">
              {resto.map((c, i) => {
                const x = extraDe(c.cargo)
                return <TarjetaIntegrante key={c.cargo} n={i + 2} etiqueta={c.cargo} nombre={nombrePropio(c.nombre ?? '')} iniciales={iniciales(c.nombre)}
                  foto={x.foto} profesion={x.profesion} whatsapp={x.whatsapp} pie={j?.periodo ? `Junta ${j.periodo}` : 'Junta Directiva'} />
              })}
              <TarjetaIntegrante disenador etiqueta={DISENO_WEB.etiqueta} nombre={DISENO_WEB.nombre} iniciales="ER" foto={DISENO_WEB.foto}
                profesion={DISENO_WEB.profesion} whatsapp={DISENO_WEB.whatsapp} pie="Creó esta web" />
            </div>
          </>
        )}

        {j && (
          <div className="cn-acciones">
            <button type="button" className="cn-btn cn-btn-sec" onClick={() => setVer(true)}>Ver constancia ROSSP</button>
          </div>
        )}
      </div>
      {j && <ConstanciaJunta junta={j} abierto={ver} alCerrar={cerrar} />}
    </section>
  )
}

export default function PaginaNosotros() {
  const junta = useJunta()
  // Espera a la Junta (cambia la altura de la página) antes de bajar a un #ancla
  useBajarAlAncla(!junta.isLoading)

  useEffect(() => { document.title = 'Nosotros · SIGTRASALUD Lima Norte' ; return () => { document.title = 'SIGTRASALUD Lima Norte · Sindicato de Trabajadores de Salud' } }, [])

  return (
    <main>
      {/* Presentación */}
      <section className="cn-hero">
        <div className="mx-auto max-w-6xl px-4">
          <p className="cn-ceja cn-ceja-oro">Nosotros</p>
          <h1>Conócenos</h1>
          <p className="cn-hero-texto">
            Somos el sindicato de las trabajadoras y los trabajadores de salud de la DIRIS Lima Norte. Esta es nuestra historia, el equipo que nos representa y las organizaciones con las que caminamos.
          </p>
          <nav aria-label="En esta página" className="cn-chips">
            <Link to="#historia-origen">Nuestra historia</Link>
            <Link to="#historia-mision">Misión y visión</Link>
            <Link to="#equipo">Junta Directiva</Link>
            <Link to="#convenios">Convenios</Link>
            <Link to="#preguntas">Preguntas frecuentes</Link>
          </nav>
        </div>
      </section>

      {/* Nuestra historia: relato con animaciones ligadas al scroll (origen, retratos, video, una sola voz, misión, futuro, gracias) */}
      <HistoriaRelato />

      {/* Junta Directiva */}
      <Equipo />

      {/* Confederaciones y convenios */}
      <SeccionConvenios />

      {/* Preguntas frecuentes */}
      <PreguntasFrecuentes />

      {/* Invitación */}
      <section className="mx-auto max-w-6xl px-4 pb-4 pt-10">
        <div className="cn-cta">
          <div>
            <h2>¿Trabajas en salud en Lima Norte?</h2>
            <p>Súmate al sindicato: defensa laboral, beneficios y representación.</p>
          </div>
          <a href="/#afiliate" className="cn-btn cn-btn-oro">Afíliate ahora <span aria-hidden>→</span></a>
        </div>
      </section>
    </main>
  )
}
