import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Link } from 'react-router'
import Sello from '../sello/Sello'
import './relato.css'

/*
 * «Nuestra historia» de la página /nosotros: relato al estilo Apple con animaciones ligadas al scroll (CSS Scroll-Driven
 * Animations). Escenas: 1 ¿Quién cuida a quienes cuidan? · 2 retratos que se descubren · 3 relato sobre el video ·
 * 4 una sola voz (sello) · 5 misión y valores · 6 hacia el futuro · 7 gracias y redes.
 * Textos: aquí mismo. Fotos de la escena 2: public/nosotros/retrato-1…4.webp. Video: public/nosotros/historia.mp4.
 * En navegadores sin Scroll-Driven Animations (Firefox) cada bloque aparece con una transición (clase .respaldo).
 */

const v = (o: Record<string, string | number>) => o as CSSProperties
const conSoporte = () => typeof CSS !== 'undefined' && CSS.supports?.('animation-timeline', 'view()')
const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** Monta el sello cuando su escena se acerca, para que su animación de entrada se vea. */
function SelloCerca() {
  const ref = useRef<HTMLDivElement>(null)
  const [ver, setVer] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setVer(true); io.disconnect() } }, { rootMargin: '30% 0px' })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return <div ref={ref} className="aspect-square w-full">{ver && <Sello variante="animado" tema="oscuro" abrazo="personas" marca="crecer" className="w-full" />}</div>
}

const RETRATOS = [
  { s: 0.04, img: 'retrato-1', alt: 'Enfermera aplicando una vacuna', num: '01 · Vacunación', verbo: 'Protege', linea: 'Una dosis a la vez, cuida al barrio entero.' },
  { s: 0.24, img: 'retrato-2', alt: 'Médico atendiendo a un paciente', num: '02 · Atención', verbo: 'Atiende', linea: 'Recibe a cada paciente por su nombre, no por su número.' },
  { s: 0.44, img: 'retrato-3', alt: 'Técnica de salud orientando a una vecina', num: '03 · Orientación', verbo: 'Orienta', linea: 'Explica con calma hasta que todo queda claro.' },
  { s: 0.64, img: 'retrato-4', alt: 'Trabajador de salud acompañando a un paciente', num: '04 · Acompañamiento', verbo: 'Acompaña', linea: 'Se queda cuando el turno es largo y la espera, difícil.' },
]

const ICONO = (d: string) => <svg viewBox="0 0 24 24" aria-hidden><path d={d} /></svg>
const VALORES: [string, string, string][] = [
  ['Unidad', 'Una sola voz para todos los establecimientos.', 'M5 8a3 3 0 1 0 6 0a3 3 0 1 0-6 0M13 8a3 3 0 1 0 6 0a3 3 0 1 0-6 0M2 20c0-3.5 2.7-6 6-6s6 2.5 6 6M10 20c0-3.5 2.7-6 6-6s6 2.5 6 6'],
  ['Solidaridad', 'Nadie enfrenta solo sus problemas.', 'M12 21s-8-4.6-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 6.4-8 11-8 11z'],
  ['Transparencia', 'Cuentas claras y decisiones informadas.', 'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12zM9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0'],
  ['Compromiso', 'Cumplimos lo que acordamos.', 'M20 6 9 17l-5-5'],
  ['Respeto', 'Trato digno para cada trabajador.', 'M7 11V7a5 5 0 0 1 10 0v4M5 11h14v10H5z'],
  ['Participación', 'Tu voz y tu voto construyen el sindicato.', 'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z'],
]

const RUMBO: ReactNode[] = [
  <>Que cada <em>voz</em> sea escuchada</>,
  <>Que ningún <em>derecho</em> quede atrás</>,
  <>Cuentas <em>claras</em>, a la vista de todos</>,
  <>Un sindicato a un <em>clic</em> de distancia</>,
  <>Las decisiones, <em>entre todos</em></>,
]


export default function HistoriaRelato() {
  const raiz = useRef<HTMLDivElement>(null)
  const video = useRef<HTMLVideoElement>(null)

  // Video: solo se descarga y reproduce cuando su escena está cerca (y nunca con «reducir movimiento»)
  useEffect(() => {
    const vid = video.current
    const sec = vid?.parentElement
    if (!vid || !sec || quieto()) return
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { vid.preload = 'auto'; vid.play().catch(() => {}) } else vid.pause()
    }, { rootMargin: '50% 0px' })
    io.observe(sec)
    return () => io.disconnect()
  }, [])

  // Respaldo para navegadores sin Scroll-Driven Animations: bloques que aparecen al entrar y --hrp de los retratos
  useEffect(() => {
    const el = raiz.current
    if (!el || conSoporte()) return
    el.classList.add('respaldo')
    const bloques = el.querySelectorAll('h1, .relato, .voz-texto, .voz-sello, .mision-texto, .valores li, .rumbo li, .s-gracias footer, .frases li, .redes li')
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('visto'); io.unobserve(e.target) } }), { threshold: 0.2 })
    bloques.forEach((b) => io.observe(b))

    const sec = el.querySelector<HTMLElement>('.s-retratos')
    let cuadro = 0
    const pintar = () => {
      cuadro = 0
      if (!sec) return
      const r = sec.getBoundingClientRect()
      const p = Math.min(1, Math.max(0, -r.top / Math.max(1, sec.offsetHeight - innerHeight)))
      sec.style.setProperty('--hrp', p.toFixed(4))
    }
    const pedir = () => { if (!cuadro) cuadro = requestAnimationFrame(pintar) }
    if (sec && !quieto()) { addEventListener('scroll', pedir, { passive: true }); addEventListener('resize', pedir); pintar() }
    return () => { io.disconnect(); removeEventListener('scroll', pedir); removeEventListener('resize', pedir); cancelAnimationFrame(cuadro) }
  }, [])

  return (
    <div ref={raiz} className="hr">
      {/* 1 · El origen: título gigante que crece y se va al bajar */}
      <section className="s-portada scroll-mt-0" id="historia-origen">
        <div className="section__content">
          <h1>
            <span>Nuestra historia</span>
            <span>¿Quién cuida a quienes <em>cuidan</em>?</span>
          </h1>
        </div>
        <svg className="latido" viewBox="0 0 1200 200" preserveAspectRatio="none" aria-hidden>
          <path className="latido-linea" pathLength={1} d="M0 120H250l20-30 25 60 35-140 34 150 20-60 16 20H560l14-22 18 40 20-18H760l20-30 25 60 35-140 34 150 20-60 16 20H1200" />
          <path className="latido-luz" pathLength={1} d="M0 120H250l20-30 25 60 35-140 34 150 20-60 16 20H560l14-22 18 40 20-18H760l20-30 25 60 35-140 34 150 20-60 16 20H1200" />
        </svg>
        <p className="pista" aria-hidden><span />Desliza</p>
      </section>

      {/* 2 · Quienes nos cuidan: cuatro retratos se descubren uno por uno con el scroll */}
      <section className="s-retratos" aria-labelledby="rt-titulo">
        <div className="rt-fija">
          <div className="rt-cabeza">
            <div>
              <p className="rt-antetitulo">Quienes nos cuidan</p>
              <h2 id="rt-titulo">Detrás de cada atención, hay alguien <span className="junto">que <em>cuida</em>.</span></h2>
            </div>
            <div className="rt-pasos" aria-hidden>{RETRATOS.map((r) => <span key={r.s} style={v({ '--s': r.s })} />)}</div>
          </div>
          <ul className="rt-galeria">
            {RETRATOS.map((r) => (
              <li key={r.s} className="rt-retrato" style={v({ '--s': r.s })}>
                <div className="rt-marco"><img src={`/nosotros/${r.img}.webp`} alt={r.alt} width={720} height={1080} loading="lazy" decoding="async" /></div>
                <p className="rt-pie"><span className="rt-num">{r.num}</span><strong className="rt-verbo">{r.verbo}</strong><span className="rt-linea">{r.linea}</span></p>
              </li>
            ))}
          </ul>
          <p className="rt-cierre">Rostros distintos, una misma <em>vocación</em>.</p>
        </div>
      </section>

      {/* 3 · El relato se ilumina frase por frase sobre el video */}
      <section className="s-relato">
        <video ref={video} src="/nosotros/historia.mp4" poster="/nosotros/historia-poster.webp" preload="none" playsInline muted loop aria-hidden />
        <div className="section__content">
          <p className="relato">
            <span>Esa vocación sostiene la salud de Lima Norte.</span><span>&nbsp;Pero hacía falta que alguien velara también por quienes la ejercen.</span><span>&nbsp;Nombrados y CAS de distintos establecimientos dejaron de reclamar cada uno por su lado</span><span>&nbsp;y en febrero de 2024 se unieron.</span>
          </p>
        </div>
      </section>

      {/* 4 · Una sola voz: el sello se acerca girando */}
      <section className="s-fija s-voz">
        <div className="fija">
          <div className="section__content voz">
            <div className="voz-texto">
              <p className="antetitulo">Una sola voz</p>
              <h3>De muchas voces, <em>una sola</em>: SIGTRASALUD Lima Norte.</h3>
              <p className="nota">Nuestra fuerza no está en uno, <em>está en todos juntos</em>.</p>
            </div>
            <div className="voz-sello" role="img" aria-label="Sello de SIGTRASALUD Lima Norte – Sindicato General de Trabajadores de Salud, DIRIS Lima Norte"><SelloCerca /></div>
          </div>
        </div>
      </section>

      {/* 5 · Lo que nos guía: misión y valores (texto: propuesta, revisar con la Junta Directiva) */}
      <section className="s-fija s-mision" id="historia-mision">
        <div className="fija">
          <p className="gigante" aria-hidden>MISIÓN</p>
          <div className="section__content mision">
            <p className="antetitulo">Lo que nos guía</p>
            <h3>Defender, representar y <em>cuidar</em> a quienes cuidan</h3>
            <p className="mision-texto">Nuestra misión es representar y defender los derechos e intereses de los trabajadores de salud de la DIRIS Lima Norte, promoviendo su bienestar colectivo y fortaleciendo la unidad y la solidaridad, con un trabajo responsable y transparente.</p>
            <ul className="valores" aria-label="Nuestros valores">
              {VALORES.map(([t, d, ic], i) => <li key={t} style={v({ '--i': i })}>{ICONO(ic)}<strong>{t}</strong><span>{d}</span></li>)}
            </ul>
          </div>
        </div>
      </section>

      {/* 6 · Hacia el futuro: las frases salen del horizonte (visión: propuesta, revisar con la Junta Directiva) */}
      <section className="s-fija s-futuro" id="historia-vision">
        <div className="fija">
          <div className="horizonte" aria-hidden><div className="suelo" /></div>
          <div className="section__content futuro">
            <div>
              <p className="antetitulo">Hacia el futuro</p>
              <h3>Lo que viene lo construimos <em>juntos</em></h3>
              <p className="nota">Nuestra visión: ser una organización sindical representativa, fortalecida y moderna, reconocida por su transparencia y la participación de sus integrantes, comprometida con el futuro y el bienestar de quienes cuidan la salud de Lima Norte.</p>
            </div>
            <ul className="rumbo" aria-label="Así nos proyectamos">
              {RUMBO.map((t, i) => <li key={i} style={v({ '--i': i })}>{t}</li>)}
            </ul>
          </div>
        </div>
      </section>

      {/* 7 · Gracias + redes sociales */}
      <section className="s-gracias" id="redes">
        <div className="section__content">
          <footer>
            <span>Gracias</span>
            <span>por visitar nuestra página.</span>
          </footer>
          <ul className="frases">
            <li>Nuestra <em>identidad</em> nos une.</li>
            <li>Nuestro <em>compromiso</em> nos fortalece.</li>
            <li>Nuestra <em>visión</em> nos impulsa hacia el futuro.</li>
          </ul>
          <p className="frase-final">«Unidos por nuestros derechos, comprometidos con nuestro bienestar y construyendo juntos nuestro futuro»</p>
          <div className="cierre-sello" aria-hidden><SelloCerca /></div>
          <p className="pie">SIGTRASALUD Lima Norte · <Link to="/">Volver a la página principal</Link></p>
        </div>
      </section>
    </div>
  )
}
