import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router'

/*
 * «Zona de comunidad» (/comunidad): tres propuestas con las canciones del sindicato
 * (Luces del establecimiento, Ritmo sindical y Tornamesa · DJ Edition).
 * Son una página aparte en public/zona-comunidad (HTML, JS y audio propios) que se muestra en un marco:
 * así su audio (unos 33 MB) solo se descarga aquí y no pesa en el resto del sitio.
 * /comunidad#ritmo o #tornamesa abre directamente esa propuesta.
 */
const SECCIONES = ['luces', 'ritmo', 'tornamesa']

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

  // El marco toma el alto de su contenido y le pasa la altura de la ventana (para el escenario de Ritmo)
  useEffect(() => {
    const f = marco.current
    if (!f) return
    let ro: ResizeObserver | undefined
    const vh = () => f.contentDocument?.documentElement.style.setProperty('--vh', `${innerHeight / 100}px`)
    const medir = () => { const b = f.contentDocument?.body; if (b) setAlto(Math.ceil(b.getBoundingClientRect().height)) }
    const alCargar = () => {
      vh(); medir()
      ro?.disconnect()
      const b = f.contentDocument?.body
      if (b) { ro = new ResizeObserver(medir); ro.observe(b) }
    }
    f.addEventListener('load', alCargar)
    addEventListener('resize', vh)
    if (f.contentDocument?.readyState === 'complete' && f.contentDocument.body?.childElementCount) alCargar()
    return () => { f.removeEventListener('load', alCargar); removeEventListener('resize', vh); ro?.disconnect() }
  }, [])

  return (
    <div className="mx-auto max-w-6xl px-4 pb-16 pt-10">
      <p className="text-sm font-bold uppercase tracking-wider text-marca-700 noche:text-[#7DB8F2]">Comunidad</p>
      <h1 className="mt-1 text-3xl font-bold tracking-tight text-marca-900 noche:text-[#E6EEF8] md:text-4xl">Zona de comunidad</h1>
      <p className="mt-2 max-w-2xl text-slate-600 noche:text-[#A9BCD6]">
        Vive las canciones del sindicato: el himno, la marcha y Gallo de Oro. Se usan con el teclado o tocando la pantalla del celular.
      </p>
      <iframe
        ref={marco}
        src={`/zona-comunidad/index.html#${inicial.current}`}
        title="Zona de comunidad: Luces del establecimiento, Ritmo sindical y Tornamesa"
        allow="autoplay; fullscreen"
        className="mt-6 block w-full rounded-3xl border-0 bg-[#061E54] shadow-xl"
        style={{ height: alto }}
      />
    </div>
  )
}
