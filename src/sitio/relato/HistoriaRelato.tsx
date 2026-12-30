import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Link } from 'react-router'
import Sello from '../sello/Sello'
import { SITIO } from '../contenido'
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

// REDES: los enlaces salen de contenido.ts (SITIO.redes). Una red sin enlace no se muestra, para no llevar
// a la portada general de Facebook o TikTok. WhatsApp usa el número de contenido.ts.
const TODAS_LAS_REDES = [
  { clase: 'red-facebook', nombre: 'Facebook', href: SITIO.contacto.facebook || SITIO.redes.facebook, d: 'M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z' },
  { clase: 'red-instagram', nombre: 'Instagram', href: SITIO.redes.instagram, d: 'M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077' },
  { clase: 'red-tiktok', nombre: 'TikTok', href: SITIO.redes.tiktok, d: 'M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z' },
  { clase: 'red-youtube', nombre: 'YouTube', href: SITIO.redes.youtube, d: 'M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z' },
  { clase: 'red-whatsapp', nombre: 'WhatsApp', href: SITIO.contacto.whatsapp ? `https://wa.me/${SITIO.contacto.whatsapp}` : '', d: 'M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z' },
]
const REDES = TODAS_LAS_REDES.filter((r) => r.href)
const SOLO_WHATSAPP = REDES.length === 1 && REDES[0].clase === 'red-whatsapp'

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
          {REDES.length > 0 && <p className="redes-texto">{SOLO_WHATSAPP ? 'Escríbenos por WhatsApp y entérate de todo' : 'Síguenos en nuestras redes y entérate de todo'}</p>}
          <ul className="redes">
            {REDES.map((r, i) => (
              <li key={r.nombre} style={v({ '--i': i })}>
                <a className={`red ${r.clase}`} href={r.href} target="_blank" rel="noopener noreferrer" aria-label={`${r.nombre} de SIGTRASALUD Lima Norte`}>
                  <svg viewBox="0 0 24 24" aria-hidden><path d={r.d} /></svg><span>{r.nombre}</span>
                </a>
              </li>
            ))}
          </ul>
          <div className="cierre-sello" aria-hidden><SelloCerca /></div>
          <p className="pie">SIGTRASALUD Lima Norte · <Link to="/">Volver a la página principal</Link></p>
        </div>
      </section>
    </div>
  )
}
