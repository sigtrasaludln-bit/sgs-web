import { useCallback, useEffect, useState, type CSSProperties } from 'react'
import { Link, useLocation } from 'react-router'
import HistoriaZoom from '../historia/HistoriaZoom'
import SeccionConvenios from '../SeccionConvenios'
import ConstanciaJunta from '../junta/ConstanciaJunta'
import { fechaJunta, iniciales, nombrePropio, useJunta } from '../junta/datos'
import { prefiereQuieto } from '../sello/datos'
import './conocenos.css'

/*
 * Página «Nosotros» (/nosotros): la historia completa (Origen → Gracias), el equipo de la Junta Directiva
 * y las confederaciones y convenios. El menú «Nosotros» de la cabecera lleva a cada parte con #ancla.
 */

const d = (n: number) => ({ '--d': n }) as CSSProperties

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
          <div className="cn-grid">
            <article className="cn-persona cn-principal" style={d(0)}>
              <span className="cn-ini" aria-hidden>{iniciales(primero.nombre)}</span>
              <div>
                <small>{primero.cargo}</small>
                <h3>{nombrePropio(primero.nombre ?? '')}</h3>
              </div>
            </article>
            {resto.map((c, i) => (
              <article key={c.cargo} className="cn-persona" style={d(i + 1)}>
                <span className="cn-ini" aria-hidden>{iniciales(c.nombre)}</span>
                <div>
                  <small>{c.cargo}</small>
                  <h3>{nombrePropio(c.nombre ?? '')}</h3>
                </div>
              </article>
            ))}
          </div>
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
  const [quieto] = useState(prefiereQuieto)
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
          </nav>
        </div>
      </section>

      {/* Nuestra historia: relato en 5 escenas con Zoom Scroll (Origen, la decisión, misión, visión, gracias) */}
      <HistoriaZoom quieto={quieto} />

      {/* Junta Directiva */}
      <Equipo />

      {/* Confederaciones y convenios */}
      <SeccionConvenios />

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
