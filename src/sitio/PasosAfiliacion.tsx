/*
 * «Cómo afiliarte · Únete en 4 pasos»: lista grande de pasos. Cuando el mouse está en la franja del borde de un paso
 * (cualquiera de sus 4 bordes; en el centro de la fila no) aparece una tarjeta que sigue al cursor (efecto «hover reveal»): su imagen entra con acercamiento y se inclina según la mitad de la
 * página en que está el cursor (izquierda o derecha). En celular, sin mouse, o con movimiento reducido, cada paso
 * muestra su tarjeta abierta debajo. La última fila lleva a la hoja de afiliación.
 */
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { SITIO } from './contenido'
import { ILUSTRACION_HOJA, ILUSTRACIONES_AFILIACION } from './ilustracionesAfiliacion'

const A = SITIO.afiliacion
const INCLINACION_MAX = 9 // grados en los bordes de la página
const FRANJA = 48 // px desde el borde izquierdo o derecho de la fila que activan la tarjeta
const FRANJA_VERTICAL = 0.22 // arriba y abajo: como máximo este tanto del alto de la fila, para dejar libre el centro

/** Índice de la fila en cuya franja de borde está el punto (x, y), o -1. */
function filaEnBorde(filas: NodeListOf<HTMLElement>, x: number, y: number) {
  for (const f of filas) {
    const r = f.getBoundingClientRect()
    const iz = x - r.left, de = r.right - x, ar = y - r.top, ab = r.bottom - y
    if (iz < 0 || de < 0 || ar < 0 || ab < 0) continue
    const v = Math.min(FRANJA, r.height * FRANJA_VERTICAL)
    if (iz <= FRANJA || de <= FRANJA || ar <= v || ab <= v) return Number(f.dataset.i)
  }
  return -1
}

type Item = { num: string; titulo: string; rotulo: string; texto: string; etiquetas: string[]; foto: string; svg: string }

/** Video corto en bucle (en vez de GIF): se reproduce solo cuando está a la vista; con «reducir movimiento» queda quieto en el póster. */
function VideoBucle({ src }: { src: string }) {
  const ref = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    const v = ref.current
    if (!v || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) v.play().catch(() => {}); else v.pause() }, { threshold: 0.2 })
    io.observe(v)
    return () => io.disconnect()
  }, [])
  return <video ref={ref} src={src} poster={src.replace(/\.mp4$/, '-poster.webp')} muted loop playsInline preload="none" aria-hidden className="size-full object-cover" />
}

function Ilustracion({ it }: { it: Item }) {
  if (it.foto.endsWith('.mp4')) return <VideoBucle src={it.foto} />
  return it.foto
    ? <img src={it.foto} alt="" loading="lazy" decoding="async" className="size-full object-cover" />
    : <div className="size-full [&>svg]:block [&>svg]:size-full" dangerouslySetInnerHTML={{ __html: it.svg }} />
}

function Etiquetas({ lista }: { lista: string[] }) {
  if (!lista.length) return null
  return <div className="pa-chips">{lista.map((e) => <span key={e}>{e}</span>)}</div>
}

export default function PasosAfiliacion({ quieto }: { quieto: boolean }) {
  const items: Item[] = [
    ...A.pasos.map((p, i) => ({
      num: String(i + 1).padStart(2, '0'), titulo: p.titulo, rotulo: `Paso ${i + 1} · ${p.rotulo}`, texto: p.texto,
      etiquetas: p.etiquetas, foto: p.imagen, svg: ILUSTRACIONES_AFILIACION[i],
    })),
    {
      num: '✍', titulo: A.formulario ? A.hoja.titulo : 'Hoja de afiliación: muy pronto', rotulo: 'Empieza aquí',
      texto: A.formulario ? A.hoja.texto : 'Muy pronto podrás llenarla en línea. Mientras tanto, pídela al delegado de tu establecimiento o a la Junta Directiva.',
      etiquetas: A.formulario ? A.hoja.etiquetas : ['Con tu delegado'], foto: A.formulario ? A.hoja.imagen : '', svg: ILUSTRACION_HOJA,
    },
  ]

  const tarjeta = useRef<HTMLDivElement>(null)
  const lista = useRef<HTMLUListElement>(null)
  const actual = useRef(-1)
  const [activo, setActivo] = useState<number | null>(null)
  const [visible, setVisible] = useState(false)
  const estado = useRef({ mx: 0, my: 0, x: 0, y: 0, rot: 0, esc: 0.85, escObj: 0.85, corriendo: false, hasta: 0 })

  // Sigue al cursor con suavidad; el bucle solo corre mientras la tarjeta está a la vista (o terminando de irse).
  useEffect(() => {
    if (quieto) return
    const s = estado.current
    // Decide qué fila (si alguna) tiene el mouse en su borde; al hacer scroll se revisa con la última posición.
    const revisar = () => {
      const filas = lista.current?.querySelectorAll<HTMLElement>('.pa-fila')
      if (!filas) return
      const i = filaEnBorde(filas, s.mx, s.my)
      if (i === actual.current) return
      actual.current = i
      if (i >= 0) entrar(i)
      else salir()
    }
    const mover = (e: MouseEvent) => { s.mx = e.clientX; s.my = e.clientY; revisar() }
    addEventListener('mousemove', mover, { passive: true })
    addEventListener('scroll', revisar, { passive: true })
    return () => { removeEventListener('mousemove', mover); removeEventListener('scroll', revisar); s.corriendo = false }
  }, [quieto])

  function animar() {
    const s = estado.current, el = tarjeta.current
    if (!el || !s.corriendo) return
    const w = el.offsetWidth, h = el.offsetHeight
    const centro = innerWidth / 2
    const lado = (s.mx - centro) / centro // -1 borde izquierdo … 1 borde derecho
    let tx = lado < 0 ? s.mx + 40 : s.mx - w - 40
    tx = Math.min(Math.max(tx, 20), innerWidth - w - 20)
    const ty = Math.min(Math.max(s.my - h / 2, 20), innerHeight - h - 20)
    const dx = tx - s.x
    s.x += dx * 0.12
    s.y += (ty - s.y) * 0.12
    const objetivo = lado * INCLINACION_MAX + Math.max(-6, Math.min(6, dx * 0.03))
    s.rot += (objetivo - s.rot) * 0.1
    s.esc += (s.escObj - s.esc) * 0.15
    el.style.transform = `translate(${s.x}px, ${s.y}px) rotate(${s.rot}deg) scale(${s.esc})`
    if (s.escObj < 1 && performance.now() > s.hasta) { s.corriendo = false; return }
    requestAnimationFrame(animar)
  }

  function entrar(i: number) {
    const s = estado.current
    if (!s.corriendo) {
      // Arranca junto al cursor, sin «viajar» desde el último lugar
      if (s.escObj < 1) { s.x = s.mx; s.y = s.my - 120 }
      s.corriendo = true
      requestAnimationFrame(animar)
    }
    s.escObj = 1
    setActivo(i)
    setVisible(true)
  }
  function salir() {
    const s = estado.current
    s.escObj = 0.85
    s.hasta = performance.now() + 700
    setVisible(false)
  }

  const it = activo === null ? null : items[activo]
  return (
    <section id="pasos" className="mx-auto max-w-6xl scroll-mt-20 px-4 pb-20 pt-16">
      <p className="text-sm font-semibold uppercase tracking-wider text-marca-700 noche:text-[#7DB8F2]">Cómo afiliarte</p>
      <h2 className="titulo-seccion mt-1 text-3xl font-bold tracking-tight text-marca-900 noche:text-[#E6EEF8]">Únete en {A.pasos.length} pasos</h2>
      <p className="mt-4 max-w-2xl text-slate-600 noche:text-[#A9BCD6]">
        Afiliarte es sencillo y toma pocos minutos.<span className="pa-solo-mouse"> Pasa el mouse por el borde de cada paso para ver el detalle.</span>
      </p>

      <ul ref={lista} className={`pa-lista mt-8 ${quieto ? 'pa-quieto' : ''}`}>
        {items.map((x, i) => {
          const final = i === items.length - 1
          const fila = (
            <>
              <span className="pa-num">{x.num}</span>
              <span className="pa-tit">{x.titulo}</span>
              {(!final || A.formulario) && <span className="pa-flecha" aria-hidden>{final ? '↗' : '→'}</span>}
            </>
          )
          return (
            <li key={x.titulo} className={`pa-paso ${final ? 'pa-final' : ''}`}>
              {final && A.formulario
                ? <a href={A.formulario} target="_blank" rel="noopener noreferrer" data-i={i}
                    className={`pa-fila ${activo === i && visible ? 'pa-activa' : ''}`}>{fila}</a>
                : <div data-i={i} className={`pa-fila ${activo === i && visible ? 'pa-activa' : ''}`}>{fila}</div>}
              {/* Celular / sin mouse: detalle abierto. Lectores de pantalla: siempre lo leen aquí */}
              <div className="pa-detalle">
                <div className="pa-detalle-img" aria-hidden><Ilustracion it={x} /></div>
                <div>
                  <p>{x.texto}</p>
                  <Etiquetas lista={x.etiquetas} />
                </div>
              </div>
            </li>
          )
        })}
      </ul>

      {/* Quien viene de otro sindicato debe renunciar antes (si no, le descuentan dos cuotas) */}
      <div className="pa-otro">
        <span className="pa-otro-ico" aria-hidden>⇄</span>
        <div className="pa-otro-txt">
          <p className="pa-otro-tit">¿Vienes de otro sindicato?</p>
          <p>Primero renuncia a tu sindicato actual para que no te descuenten dos cuotas a la vez. Llena el formato, imprímelo y entrégalo en Recursos Humanos de la DIRIS Lima Norte.</p>
        </div>
        <Link to="/afiliacion/renuncia" className="pa-otro-btn">Formato de renuncia aquí <span aria-hidden>→</span></Link>
      </div>

      {SITIO.contacto.whatsapp && (
        <p className="mt-6 text-sm text-slate-600 noche:text-[#A9BCD6]">
          ¿Tienes dudas? <span className="icono-wa"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.6-1.3a.5.5 0 0 0 0-.5l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .2-1.3c-.1-.1-.3-.2-.5-.3Z" /></svg></span><a href={`https://wa.me/${SITIO.contacto.whatsapp}?text=${encodeURIComponent('Hola, quiero afiliarme al sindicato.')}`}
            target="_blank" rel="noopener noreferrer" className="font-semibold text-marca-700 hover:underline noche:text-[#7DB8F2]">Escríbenos por WhatsApp</a>
        </p>
      )}

      {/* Tarjeta única que sigue al cursor (decorativa: el texto ya está en cada paso) */}
      {!quieto && (
        <div ref={tarjeta} className={`pa-tarjeta ${visible ? 'visible' : ''}`} aria-hidden>
          {it && (
            <div key={activo} className="pa-zoom">
              <div className="pa-media"><div className="pa-media-in"><Ilustracion it={it} /></div></div>
              <p className="pa-etq">{it.rotulo}</p>
              <h3>{it.titulo}</h3>
              <p className="pa-txt">{it.texto}</p>
              <Etiquetas lista={it.etiquetas} />
            </div>
          )}
        </div>
      )}
    </section>
  )
}
