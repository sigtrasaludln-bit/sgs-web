import { Link } from 'react-router'
import { NOMBRE_RED, urlReproductor, type Video } from '../../lib/video'
import Ventana from './Ventana'

/** Ventana con el reproductor del video (se abre al tocar «Ver video» en una tarjeta). */
export default function VentanaVideo({ video, titulo, enlace, alCerrar }: {
  video: Video
  titulo: string
  /** Ruta del comunicado completo */
  enlace: string
  alCerrar: () => void
}) {
  return (
    <Ventana titulo={titulo} clase={video.vertical ? 'vv-vertical' : ''} alCerrar={alCerrar}
      pie={<>
        <a href={video.ver} target="_blank" rel="noopener noreferrer">Ver en {NOMBRE_RED[video.tipo]} <span aria-hidden>↗</span></a>
        <Link to={enlace}>Leer el comunicado <span aria-hidden>→</span></Link>
      </>}>
      <div className="vv-marco">
        <iframe src={urlReproductor(video, false)} title={`Video: ${titulo}`}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
      </div>
    </Ventana>
  )
}
