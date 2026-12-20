/**
 * «Nuestra historia»: relato en 5 escenas con Zoom Scroll, al final de la portada.
 *
 * Técnica (adaptada de «CSS scroll-driven scroll-snapping animations» de Giana, MIT):
 * cinco marcas de 100dvh (.hz-marca) hacen snap y crean un view-timeline cada una (--e1…--e5);
 * cada escena se anima con @keyframes zoom-scroll sobre el timeline de su marca. En lugar de
 * position: fixed (que taparía el resto de la página) las escenas viven en un escenario sticky.
 * Sin soporte de Scroll-Driven Animations (p. ej. Firefox) se usan clases + transiciones.
 * Textos en ./datos.ts; estilos en ./historia.css.
 */
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import './historia.css'
import { HISTORIA as H } from './datos'
import { ICONOS_RED } from './iconos'
import { SITIO } from '../contenido'
import Sello from '../sello/Sello'

const ESCENAS = [
  { id: 'historia-origen', nombre: H.origen.capitulo },
  { id: 'historia-decision', nombre: H.decision.capitulo },
  { id: 'historia-mision', nombre: H.mision.capitulo },
  { id: 'historia-vision', nombre: H.vision.capitulo },
  { id: 'historia-gracias', nombre: 'Gracias' },
]

const ICONO_VALOR: Record<string, string> = {
  unidad: 'M5 8a3 3 0 1 0 6 0a3 3 0 1 0-6 0M13 8a3 3 0 1 0 6 0a3 3 0 1 0-6 0M2 20c0-3.5 2.7-6 6-6s6 2.5 6 6M10 20c0-3.5 2.7-6 6-6s6 2.5 6 6',
  solidaridad: 'M12 21s-8-4.6-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 6.4-8 11-8 11z',
  transparencia: 'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12zM9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0',
  compromiso: 'M20 6 9 17l-5-5',
  respeto: 'M7 11V7a5 5 0 0 1 10 0v4M5 11h14v10H5z',
  participacion: 'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z',
}

// Enlaces en contenido.ts → redes (y el número de WhatsApp de «contacto», si está)
const c = SITIO.contacto
const REDES = [
  { red: 'facebook', nombre: 'Facebook', url: SITIO.redes.facebook },
  { red: 'instagram', nombre: 'Instagram', url: SITIO.redes.instagram },
  { red: 'tiktok', nombre: 'TikTok', url: SITIO.redes.tiktok },
  { red: 'youtube', nombre: 'YouTube', url: SITIO.redes.youtube },
  { red: 'whatsapp', nombre: 'WhatsApp', url: c.whatsapp ? `https://wa.me/${c.whatsapp}` : SITIO.redes.whatsapp },
] as const

const n = (i: number) => ({ '--i': i }) as CSSProperties

/** Pinta en dorado lo que va entre *asteriscos*. */
function Dorado({ texto }: { texto: string }) {
  return <>{texto.split('*').map((p, j) => (j % 2 ? <em key={j}>{p}</em> : p))}</>
}

export default function HistoriaZoom({ quieto }: { quieto: boolean }) {
  const raiz = useRef<HTMLElement>(null)
  const [activa, setActiva] = useState(0)
  const [vistas, setVistas] = useState<number[]>([])
  const [respaldo] = useState(() => typeof CSS !== 'undefined' && !CSS.supports('animation-timeline', 'view()'))

  // Escena activa: la marca que cruza la mitad de la pantalla (indicador accesible y modo de respaldo)
  useEffect(() => {
    const marcas = [...(raiz.current?.querySelectorAll<HTMLElement>('.hz-marca') ?? [])]
    const obs = new IntersectionObserver(
      (es) => es.forEach((e) => {
        if (!e.isIntersecting) return
        const i = marcas.indexOf(e.target as HTMLElement)
        setActiva(i)
        setVistas((v) => (v.includes(i) ? v : [...v, i]))
      }),
      { rootMargin: '-50% 0px -50% 0px' },
    )
    marcas.forEach((m) => obs.observe(m))
    return () => obs.disconnect()
  }, [])

  const escena = (i: number) =>
    `hz-escena hz-e${i + 1}${respaldo ? (i === activa ? ' es-activa' : i < activa ? ' es-pasada' : '') : ''}`

  return (
    <section ref={raiz} id="historia" className={`hz${respaldo ? ' hz-respaldo' : ''}${quieto ? ' hz-quieto' : ''}`} aria-labelledby="hz-titulo">
      <h2 id="hz-titulo" className="sr-only">Nuestra historia</h2>

      <div className="hz-escenario">
        <div className="hz-progreso" aria-hidden />

        {/* 1 · El origen */}
        <article className={escena(0)} inert={activa !== 0} aria-label={`Capítulo 1: ${H.origen.capitulo}`}>
          <div className="hz-fondo" aria-hidden />
          <svg className="hz-pulso" viewBox="0 0 1200 200" preserveAspectRatio="none" aria-hidden>
            <path pathLength={1} d="M0 120H330l25-40 30 95 40-165 38 160 22-50H700l18-30 22 50 26-20H1200" />
          </svg>
          <div className="hz-cuerpo hz-centro">
            <p className="hz-capitulo hz-revela" style={n(0)}><span>01</span>{H.origen.capitulo}</p>
            <h3 className="hz-titulo hz-titulo-xl hz-revela" style={n(1)}><Dorado texto={H.origen.titulo} /></h3>
            <p className="hz-texto hz-revela" style={n(2)}>{H.origen.texto}</p>
            <p className="hz-pista hz-revela" style={n(4)} aria-hidden><span />{H.origen.pista}</p>
          </div>
        </article>

        {/* 2 · Una sola voz */}
        <article className={escena(1)} inert={activa !== 1} aria-label={`Capítulo 2: ${H.decision.capitulo}`}>
          <div className="hz-fondo" aria-hidden />
          <div className="hz-cuerpo hz-dos">
            <div>
              <p className="hz-capitulo hz-revela" style={n(0)}><span>02</span>{H.decision.capitulo}</p>
              <h3 className="hz-titulo hz-revela" style={n(1)}><Dorado texto={H.decision.titulo} /></h3>
              <p className="hz-texto hz-revela" style={n(2)}>{H.decision.texto}</p>
              <p className="hz-nota hz-revela" style={n(4)}><Dorado texto={H.decision.sello} /></p>
            </div>
            {/* El sello de la web: se monta al llegar a la escena para que el abrazo florezca a la vista */}
            <div className="hz-sello-escena" aria-hidden>
              {vistas.includes(1) && <Sello variante="animado" tema="oscuro" abrazo="personas" marca="crecer" />}
            </div>
          </div>
        </article>

        {/* 3 · Lo que nos guía (misión y valores) */}
        <article className={escena(2)} inert={activa !== 2} aria-label={`Capítulo 3: ${H.mision.capitulo}`}>
          <div className="hz-fondo" aria-hidden />
          <p className="hz-gigante" aria-hidden>MISIÓN</p>
          <div className="hz-cuerpo hz-centro">
            <p className="hz-capitulo hz-revela" style={n(0)}><span>03</span>{H.mision.capitulo}</p>
            <h3 className="hz-titulo hz-revela" style={n(1)}><Dorado texto={H.mision.titulo} /></h3>
            <p className="hz-texto hz-revela" style={n(2)}>{H.mision.texto}</p>
            <ul className="hz-valores" aria-label="Nuestros valores">
              {H.mision.valores.map((v, j) => (
                <li key={v.titulo} className="hz-revela" style={n(j + 3)}>
                  <svg viewBox="0 0 24 24" aria-hidden><path d={ICONO_VALOR[v.icono]} /></svg>
                  <strong>{v.titulo}</strong>
                  <span>{v.texto}</span>
                </li>
              ))}
            </ul>
          </div>
        </article>

        {/* 4 · Hacia el futuro (visión) */}
        <article className={escena(3)} inert={activa !== 3} aria-label={`Capítulo 4: ${H.vision.capitulo}`}>
          <div className="hz-fondo" aria-hidden />
          <div className="hz-horizonte" aria-hidden><div className="hz-suelo" /></div>
          <div className="hz-cuerpo hz-futuro">
            <div>
              <p className="hz-capitulo hz-revela" style={n(0)}><span>04</span>{H.vision.capitulo}</p>
              <h3 className="hz-titulo hz-revela" style={n(1)}><Dorado texto={H.vision.titulo} /></h3>
              <p className="hz-nota hz-revela" style={n(6)}>{H.vision.texto}</p>
            </div>
            <ul className="hz-rumbo" aria-label="Así nos proyectamos">
              {H.vision.rumbo.map((r, j) => <li key={r} style={n(j)}><Dorado texto={r} /></li>)}
            </ul>
          </div>
        </article>

        {/* 5 · Unidad, identidad y futuro + gracias + redes */}
        <article className={escena(4)} inert={activa !== 4} aria-label="Gracias por visitarnos">
          <div className="hz-fondo" aria-hidden />
          <div className="hz-cuerpo hz-centro hz-cierre">
            <div className="hz-sello-cierre">
              {vistas.includes(4) && <Sello variante="animado" tema="oscuro" abrazo="personas" marca="crecer" />}
            </div>
            <ul className="hz-frases">
              {H.cierre.frases.map((f, j) => <li key={f} className="hz-revela" style={n(j + 1)}><Dorado texto={f} /></li>)}
            </ul>
            <p className="hz-frase hz-revela" style={n(4)}>{H.cierre.frase}</p>
            <p className="hz-gracias hz-revela" style={n(5)}>{H.cierre.gracias}</p>
            <p className="hz-redes-texto hz-revela" style={n(6)}>{H.cierre.redes}</p>
            <ul className="hz-redes hz-revela" style={n(7)}>
              {REDES.map(({ red, nombre, url }, j) => (
                <li key={red} style={n(j)}>
                  <a href={url} target="_blank" rel="noopener noreferrer" aria-label={`${nombre} de SIGTRASALUD Lima Norte`} title={nombre} className={`hz-red hz-red-${red}`}>
                    <svg viewBox="0 0 24 24" aria-hidden><path d={ICONOS_RED[red]} /></svg>
                    <span className="hz-red-nombre">{nombre}</span>
                  </a>
                </li>
              ))}
            </ul>
            <a href="#" className="hz-arriba hz-revela" style={n(8)} onClick={(e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: quieto ? 'auto' : 'smooth' }) }}>Volver al inicio ↑</a>
          </div>
        </article>

        {/* Indicador de escenas */}
        <nav className="hz-indicador" aria-label="Capítulos de nuestra historia">
          <ol>
            {ESCENAS.map((e, j) => (
              <li key={e.id}>
                <a href={`#${e.id}`} aria-label={e.nombre} aria-current={activa === j ? 'step' : undefined}><span>{e.nombre}</span></a>
              </li>
            ))}
          </ol>
        </nav>
      </div>

      {/* Marcas: dan altura al recorrido, hacen snap y alimentan los timelines --e1…--e5 */}
      <div className="hz-marcas" aria-hidden>
        {ESCENAS.map((e) => <div key={e.id} id={e.id} className="hz-marca" />)}
      </div>
    </section>
  )
}
