import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router'

/*
 * «Zona de comunidad» (/comunidad): tres propuestas con las canciones del sindicato
 * (Luces del establecimiento, Ritmo sindical y Tornamesa · DJ Edition).
 * Son una página aparte en public/zona-comunidad (HTML, JS y audio propios) que se muestra en un marco:
 * así su audio (unos 33 MB) solo se descarga aquí y no pesa en el resto del sitio.
 * /comunidad#ritmo o #tornamesa abre directamente esa propuesta.
 *
 */
const SECCIONES = ['luces', 'ritmo', 'tornamesa']
const DISENO = 1212 // ancho para el que están diseñadas las propuestas (1180 + márgenes)
const ESCALA_MIN = 0.55
const CABECERA = 84 // alto de la cabecera fija del sitio + un respiro

export default function PaginaComunidad() {
  const { hash } = useLocation()
  const marco = useRef<HTMLIFrameElement>(null)
  // Propuesta con la que abre el marco (fija: luego cambia dentro del marco)
  const [inicial] = useState(() => (SECCIONES.includes(hash.slice(1)) ? hash.slice(1) : 'luces'))
  const caja = useRef<HTMLDivElement>(null)
  // escala 1 y ancho 0 = tamaño real (celular); en computadora el marco mide DISENO px y se reduce entero con «escala»
  const [tam, setTam] = useState({ escala: 1, ancho: 0, alto: 900 })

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

  // Tamaño: en computadora las tres propuestas comparten el mismo recuadro (el alto de la más alta) y una sola
  // escala, calculada para que quepan enteras en la pantalla; el marco mide justo lo que el contenido reducido.
  // En el celular van a tamaño real y se recorren con la página. El marco nunca tiene barra propia.
  useEffect(() => {
    const f = marco.current
    if (!f) return
    let ro: ResizeObserver | undefined, cuadro = 0
    const ajustar = () => {
      cancelAnimationFrame(cuadro)
      cuadro = requestAnimationFrame(() => {
        const d = f.contentDocument, b = d?.body, raiz = d?.documentElement
        if (!d || !b || !raiz) return
        const compu = innerWidth >= 900
        raiz.dataset.ancho = compu ? 'compu' : 'movil'
        if (!compu) {
          raiz.style.removeProperty('--alto-marco')
          raiz.style.setProperty('--vh', `${innerHeight / 100}px`)
          setTam({ escala: 1, ancho: 0, alto: Math.ceil(b.offsetHeight) })
          return
        }
        // Igualar los tres recuadros: se mide cada uno (un instante visibles, sin pintar) y se usa el más alto
        const secciones = [...d.querySelectorAll<HTMLElement>('section.caja')]
        const ocultas = secciones.filter((x) => x.hidden)
        raiz.style.removeProperty('--alto-marco')
        ocultas.forEach((x) => { x.hidden = false })
        const altoMarco = Math.max(...secciones.map((x) => x.querySelector<HTMLElement>('.marco')?.offsetHeight ?? 0))
        ocultas.forEach((x) => { x.hidden = true })
        raiz.style.setProperty('--alto-marco', `${altoMarco}px`)
        const natural = Math.ceil(b.offsetHeight)
        const ancho = (caja.current?.parentElement?.clientWidth ?? innerWidth) - 32 // sin el relleno lateral (px-4)
        const escala = Math.max(ESCALA_MIN, Math.min(1, ancho / DISENO, (innerHeight - CABECERA) / natural))
        setTam({ escala, ancho: DISENO, alto: natural })
      })
    }
    const alCargar = () => {
      const d = f.contentDocument
      if (!d?.body) return
      d.documentElement.dataset.marco = 'si'
      // Dentro del marco nada se desplaza: si la propuesta pide «ir a» un elemento, se desplaza la página del sitio
      const w = f.contentWindow as (Window & typeof globalThis) | null
      if (w) {
        w.Element.prototype.scrollIntoView = function (this: Element) {
          const r = this.getBoundingClientRect(), m = f.getBoundingClientRect()
          if (innerWidth >= 900) {
            if (m.top >= CABECERA - 20 && m.bottom <= innerHeight + 2) return // ya se ve entero: no se mueve nada
            scrollTo({ top: scrollY + m.top - CABECERA + 12, behavior: 'smooth' })
          } else scrollTo({ top: scrollY + m.top + Math.max(0, r.top) - CABECERA, behavior: 'smooth' })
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
      <div
        ref={caja}
        className="mx-auto mt-4 overflow-hidden rounded-3xl bg-[#061E54] shadow-xl"
        style={tam.ancho ? { width: Math.floor(tam.ancho * tam.escala), height: Math.ceil(tam.alto * tam.escala) } : { height: tam.alto }}
      >
        <iframe
          ref={marco}
          src={`/zona-comunidad/index.html#${inicial}`}
          title="Zona de comunidad: Luces del establecimiento, Ritmo sindical y Tornamesa"
          allow="autoplay; fullscreen"
          scrolling="no"
          className="block border-0"
          style={tam.ancho
            ? { width: tam.ancho, height: tam.alto, transform: `scale(${tam.escala})`, transformOrigin: '0 0' }
            : { width: '100%', height: tam.alto }}
        />
      </div>
    </div>
  )
}
