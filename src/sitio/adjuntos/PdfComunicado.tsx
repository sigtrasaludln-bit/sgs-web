import { useEffect, useRef, useState } from 'react'
import { tamanoLegible } from '../../lib/video'

/**
 * PDF del comunicado: vista previa de la primera página (pdf.js, se descarga solo cuando el bloque
 * aparece en pantalla) y botones para abrirlo o descargarlo.
 */
export default function PdfComunicado({ url, nombre, tamanio }: { url: string; nombre: string; tamanio: number }) {
  const raiz = useRef<HTMLDivElement>(null)
  const lienzo = useRef<HTMLCanvasElement>(null)
  const [estado, setEstado] = useState<'esperando' | 'listo' | 'error'>('esperando')
  const [paginas, setPaginas] = useState<number | null>(null)

  useEffect(() => {
    const el = raiz.current
    if (!el) return
    let cancelado = false
    let limpiar = () => {}
    const dibujar = async () => {
      try {
        const pdfjs = await import('pdfjs-dist')
        const { default: worker } = await import('pdfjs-dist/build/pdf.worker.min.mjs?url')
        pdfjs.GlobalWorkerOptions.workerSrc = worker
        const tarea = pdfjs.getDocument({ url, disableAutoFetch: true, disableStream: false })
        limpiar = () => { void tarea.destroy() }
        const doc = await tarea.promise
        if (cancelado) return
        setPaginas(doc.numPages)
        const pagina = await doc.getPage(1)
        const c = lienzo.current
        if (!c || cancelado) return
        const ancho = c.parentElement?.clientWidth ?? 320
        const base = pagina.getViewport({ scale: 1 })
        const escala = (ancho / base.width) * Math.min(2, window.devicePixelRatio || 1)
        const vista = pagina.getViewport({ scale: escala })
        c.width = vista.width
        c.height = vista.height
        await pagina.render({ canvas: c, viewport: vista }).promise
        if (!cancelado) setEstado('listo')
      } catch {
        if (!cancelado) setEstado('error')
      }
    }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); void dibujar() } }, { rootMargin: '300px 0px' })
    io.observe(el)
    return () => { cancelado = true; io.disconnect(); limpiar() }
  }, [url])

  return (
    <div ref={raiz} className="pc">
      <a href={url} target="_blank" rel="noopener noreferrer" className="pc-vista" aria-label={`Abrir ${nombre}`}>
        <canvas ref={lienzo} className={estado === 'listo' ? 'visto' : ''} aria-hidden />
        {estado !== 'listo' && (
          <span className="pc-hoja" aria-hidden>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" /><path d="M14 3v5h5" /></svg>
            <b>PDF</b>
          </span>
        )}
      </a>
      <div className="pc-datos">
        <p className="pc-ceja">Documento adjunto</p>
        <p className="pc-nombre">{nombre}</p>
        <p className="pc-tam">PDF · {tamanoLegible(tamanio)}{paginas ? ` · ${paginas} ${paginas === 1 ? 'página' : 'páginas'}` : ''}</p>
        <div className="pc-botones">
          <a href={url} target="_blank" rel="noopener noreferrer" className="pc-btn pc-pri">Abrir PDF</a>
          <a href={url} download={nombre} className="pc-btn pc-sec">Descargar</a>
        </div>
      </div>
    </div>
  )
}
