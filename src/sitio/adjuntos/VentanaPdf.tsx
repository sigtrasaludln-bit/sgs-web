import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist'
import { abrirPdf } from '../../lib/pdf'
import Ventana from './Ventana'

/*
 * PDF dentro de la web. Las páginas se dibujan con pdf.js y no con un <iframe>,
 * porque los navegadores de Android no muestran un PDF dentro de un marco.
 */
const AUMENTOS = [1, 1.25, 1.5, 2, 3]
const ANCHO_MAXIMO = 860
const A4 = 1.414

/** Una página: se dibuja al acercarse a la vista y se borra al alejarse, para no gastar memoria en PDF largos. */
function Hoja({ doc, numero, ancho }: { doc: PDFDocumentProxy; numero: number; ancho: number }) {
  const lienzo = useRef<HTMLCanvasElement>(null)
  const [cerca, setCerca] = useState(false)
  const [proporcion, setProporcion] = useState(A4)

  useEffect(() => {
    const c = lienzo.current
    if (!c) return
    const io = new IntersectionObserver(([e]) => setCerca(e.isIntersecting), { root: c.closest('.vp-hojas'), rootMargin: '800px 0px' })
    io.observe(c)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    const c = lienzo.current
    if (!c || !cerca) return
    let cancelado = false
    let tarea: RenderTask | undefined
    void (async () => {
      try {
        const pagina = await doc.getPage(numero)
        if (cancelado) return
        const base = pagina.getViewport({ scale: 1 })
        setProporcion(base.height / base.width)
        // Nítido en pantallas densas, con un tope para no pasar el límite de memoria de los celulares
        const pixeles = Math.min(ancho * Math.min(2, window.devicePixelRatio || 1), 2600)
        const vista = pagina.getViewport({ scale: pixeles / base.width })
        c.width = vista.width
        c.height = vista.height
        tarea = pagina.render({ canvas: c, viewport: vista })
        await tarea.promise
      } catch { /* cancelada al cambiar el tamaño o al cerrar */ }
    })()
    return () => { cancelado = true; tarea?.cancel(); c.width = 0 }
  }, [doc, numero, ancho, cerca])

  return <canvas ref={lienzo} role="img" aria-label={`Página ${numero}`} style={{ width: ancho, height: ancho * proporcion }} />
}

export default function VentanaPdf({ url, nombre, alCerrar }: { url: string; nombre: string; alCerrar: () => void }) {
  const hojas = useRef<HTMLDivElement>(null)
  const [doc, setDoc] = useState<PDFDocumentProxy | null>(null)
  const [error, setError] = useState(false)
  const [espacio, setEspacio] = useState(0)
  const [aumento, setAumento] = useState(0)
  const [actual, setActual] = useState(1)

  useEffect(() => {
    let cancelado = false
    let cerrar = () => {}
    void (async () => {
      try {
        const tarea = await abrirPdf(url)
        cerrar = () => { void tarea.destroy() }
        if (cancelado) { cerrar(); return }
        const d = await tarea.promise
        if (!cancelado) setDoc(d)
      } catch {
        if (!cancelado) setError(true)
      }
    })()
    return () => { cancelado = true; cerrar() }
  }, [url])

  useEffect(() => {
    const el = hojas.current
    if (!el) return
    const ro = new ResizeObserver(() => setEspacio(el.clientWidth))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const ancho = Math.round(Math.min(espacio - 24, ANCHO_MAXIMO) * AUMENTOS[aumento])

  // Al acercar, alejar o girar el celular se conserva el punto que se estaba leyendo
  const anchoPrevio = useRef(0)
  useLayoutEffect(() => {
    const el = hojas.current
    const razon = ancho / anchoPrevio.current
    const habia = anchoPrevio.current > 0
    anchoPrevio.current = ancho
    if (!el || !habia || razon === 1 || ancho <= 0) return
    el.scrollTop = (el.scrollTop + el.clientHeight / 2) * razon - el.clientHeight / 2
    el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2
  }, [ancho])

  // Página que está a la mitad de la ventana
  function alDesplazar() {
    const el = hojas.current
    if (!el) return
    const medio = el.scrollTop + el.clientHeight / 2
    setActual(Math.max(1, [...el.querySelectorAll('canvas')].filter((c) => c.offsetTop <= medio).length))
  }

  return (
    <Ventana titulo={nombre} clase="vp" alCerrar={alCerrar}
      pie={<>
        {doc && (
          <div className="vp-controles">
            <button type="button" aria-label="Alejar" disabled={aumento === 0} onClick={() => setAumento((a) => a - 1)}>−</button>
            <span aria-live="polite">{AUMENTOS[aumento] * 100} %</span>
            <button type="button" aria-label="Acercar" disabled={aumento === AUMENTOS.length - 1} onClick={() => setAumento((a) => a + 1)}>+</button>
            <span className="vp-pagina">Página {actual} de {doc.numPages}</span>
          </div>
        )}
        <div className="vp-enlaces">
          <a href={url} target="_blank" rel="noopener noreferrer">Abrir aparte <span aria-hidden>↗</span></a>
          <a href={url} download={nombre}>Descargar</a>
        </div>
      </>}>
      <div ref={hojas} className="vp-hojas" tabIndex={0} role="region" aria-label={`Contenido de ${nombre}`} onScroll={alDesplazar}>
        {error ? <p role="alert">No se pudo mostrar el PDF aquí. Usa «Abrir aparte» o «Descargar».</p>
          : !doc || ancho <= 0 ? <p role="status">Cargando el documento…</p>
            : Array.from({ length: doc.numPages }, (_, i) => <Hoja key={i} doc={doc} numero={i + 1} ancho={ancho} />)}
      </div>
    </Ventana>
  )
}
