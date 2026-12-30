import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router'

/*
 * «Zona de comunidad» (/comunidad): tres propuestas con las canciones del sindicato
 * (Luces del establecimiento, Ritmo sindical y Tornamesa · DJ Edition).
 * Son una página aparte en public/zona-comunidad (HTML, JS y audio propios) que se muestra en un marco:
 * así su audio (unos 33 MB) solo se descarga aquí y no pesa en el resto del sitio.
 * /comunidad#ritmo o #tornamesa abre directamente esa propuesta.
 *
 * Tamaño: el marco nunca muestra barra propia. En computadora la propuesta se reduce lo necesario para caber
 * entera en la pantalla (debajo de la cabecera); en el celular conserva su tamaño y se recorre con la página.
 */
const SECCIONES = ['luces', 'ritmo', 'tornamesa']
const ESCALA_MIN = 0.62
const CABECERA = 84 // alto de la cabecera fija del sitio + un respiro

export default function PaginaComunidad() {
  const { hash } = useLocation()
  const marco = useRef<HTMLIFrameElement>(null)
  const inicial = useRef(SECCIONES.includes(hash.slice(1)) ? hash.slice(1) : 'luces')
  const [alto, setAlto] = useState(900)

  useEffect(() => {
    const previo = document.title
    document.title = 'Zona de comunidad · SIGTRASALUD'
    return () => { document.title = previo }
  }, [])

  // Si se elige otra propuesta desde el menú con la página abierta, cambia dentro del marco
  useEffect(() => {
    const s = hash.slice(1), w = marco.current?.contentWindow
    if (w && SECCIONES.includes(s) && w.location.hash !== '#' + s) w.location.hash = s
  }, [hash])

  useEffect(() => {
    const f = marco.current
    if (!f) return
    let ro: ResizeObserver | undefined, escala = 1, cuadro = 0
    const ajustar = () => {
      cancelAnimationFrame(cuadro)
      cuadro = requestAnimationFrame(() => {
        const d = f.contentDocument, b = d?.body
        if (!d || !b) return
        const disponible = innerHeight - CABECERA
        const compu = innerWidth >= 900
        // Altura de la ventana para el escenario de Ritmo (en unidades del contenido sin reducir)
        d.documentElement.style.setProperty('--vh', `${(compu ? disponible : innerHeight) / 100 / escala}px`)
        const natural = b.offsetHeight // alto sin la reducción (offsetHeight no cuenta el transform)
        const nueva = compu ? Math.max(ESCALA_MIN, Math.min(1, Math.floor((disponible / natural) * 50) / 50)) : 1
        if (nueva !== escala) {
          escala = nueva
          b.style.transformOrigin = '0 0'
          b.style.transform = escala < 1 ? `scale(${escala})` : ''
          b.style.width = escala < 1 ? `${100 / escala}%` : ''
          d.documentElement.style.setProperty('--vh', `${(compu ? disponible : innerHeight) / 100 / escala}px`)
        }
        setAlto(Math.ceil(b.offsetHeight * escala))
      })
    }
    const alCargar = () => {
      const d = f.contentDocument
      if (!d?.body) return
      d.documentElement.dataset.marco = 'si'
      // Dentro del marco nada se desplaza: cuando la propuesta pide «ir a» un elemento, se desplaza la página del sitio
      const w = f.contentWindow as (Window & typeof globalThis) | null
      if (w) {
        w.Element.prototype.scrollIntoView = function (this: Element) {
          const r = this.getBoundingClientRect(), m = f.getBoundingClientRect()
          // En computadora la propuesta cabe entera: se alinea el marco completo; en el celular, el elemento pedido
          const y = innerWidth >= 900 ? m.top - CABECERA + 12 : m.top + Math.max(0, r.top) - CABECERA
          scrollTo({ top: scrollY + y, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
        }
        d.addEventListener('scroll', () => { const e = d.scrollingElement; if (e && e.scrollTop) e.scrollTop = 0 })
      }
      ro?.disconnect()
      ro = new ResizeObserver(ajustar)
      ro.observe(d.body)
      ajustar()
    }
    f.addEventListener('load', alCargar)
    addEventListener('resize', ajustar)
    if (f.contentDocument?.readyState === 'complete' && f.contentDocument.body?.childElementCount) alCargar()
    return () => { f.removeEventListener('load', alCargar); removeEventListener('resize', ajustar); ro?.disconnect(); cancelAnimationFrame(cuadro) }
  }, [])

  return (
    <div className="mx-auto max-w-6xl px-4 pb-10 pt-6">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-marca-900 noche:text-[#E6EEF8] md:text-3xl">Zona de comunidad</h1>
        <p className="text-sm text-slate-600 noche:text-[#A9BCD6]">Vive las canciones del sindicato: el himno, la marcha y Gallo de Oro.</p>
      </div>
      <iframe
        ref={marco}
        src={`/zona-comunidad/index.html#${inicial.current}`}
        title="Zona de comunidad: Luces del establecimiento, Ritmo sindical y Tornamesa"
        allow="autoplay; fullscreen"
        scrolling="no"
        className="mt-4 block w-full overflow-hidden rounded-3xl border-0 bg-[#061E54] shadow-xl"
        style={{ height: alto }}
      />
    </div>
  )
}
