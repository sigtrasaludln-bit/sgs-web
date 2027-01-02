import { useEffect, useId, useRef } from 'react'
import { Link } from 'react-router'
import { NOMBRE_RED, urlReproductor, type Video } from '../../lib/video'
import './adjuntos.css'

/**
 * Ventana grande con el reproductor (se abre al tocar «Ver video» en una tarjeta).
 * El reproductor solo existe mientras la ventana está abierta: al cerrarla deja de sonar.
 * Se cierra con ✕, con Esc o tocando fuera; <dialog> devuelve el foco al botón que la abrió.
 */
export default function VentanaVideo({ video, titulo, enlace, alCerrar }: {
  video: Video
  titulo: string
  /** Ruta del comunicado completo */
  enlace: string
  alCerrar: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const idTitulo = useId()
  const red = NOMBRE_RED[video.tipo]

  useEffect(() => {
    const d = ref.current
    if (d && !d.open) d.showModal()
    // La página de atrás no se desplaza mientras se ve el video
    const { style } = document.documentElement
    const antes = { overflow: style.overflow, scrollbarGutter: style.scrollbarGutter }
    style.scrollbarGutter = 'stable'
    style.overflow = 'hidden'
    return () => { Object.assign(style, antes) }
  }, [])

  const cerrar = () => ref.current?.close()

  return (
    <dialog ref={ref} aria-labelledby={idTitulo} className={`vv ${video.vertical ? 'vv-vertical' : ''}`}
      onClose={alCerrar} onClick={(e) => { if (e.target === e.currentTarget) cerrar() }}>
      <div className="vv-caja">
        <header className="vv-cab">
          <h2 id={idTitulo}>{titulo}</h2>
          <button type="button" className="vv-cerrar" onClick={cerrar} aria-label="Cerrar el video">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6 6 18" /></svg>
          </button>
        </header>
        <div className="vv-marco">
          <iframe src={urlReproductor(video, false)} title={`Video: ${titulo}`}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
        </div>
        <footer className="vv-pie">
          <a href={video.ver} target="_blank" rel="noopener noreferrer">Ver en {red} <span aria-hidden>↗</span></a>
          <Link to={enlace}>Leer el comunicado <span aria-hidden>→</span></Link>
        </footer>
      </div>
    </dialog>
  )
}
