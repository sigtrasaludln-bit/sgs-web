import { useState } from 'react'
import type { Video } from '../../lib/video'

/**
 * Reproductor del video del comunicado. Primero muestra una portada con el botón de play
 * (no carga nada de YouTube/TikTok hasta que la persona lo pide); al tocarlo aparece el reproductor.
 */
export default function VideoComunicado({ video, titulo, compacto = false }: {
  video: Video
  titulo: string
  /** En la tarjeta de la portada: sin margen ni enlace «Ver en…» */
  compacto?: boolean
}) {
  const [activo, setActivo] = useState(false)
  const vertical = video.tipo === 'tiktok'
  return (
    <figure className={`vc ${vertical ? 'vc-vertical' : ''} ${compacto ? 'vc-compacto' : ''} ${activo ? 'vc-activo' : ''}`}>
      <div className="vc-marco">
        {activo ? (
          <iframe src={`${video.embed}${video.embed.includes('?') ? '&' : '?'}autoplay=1`} title={`Video: ${titulo}`}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
        ) : (
          <button type="button" className="vc-portada" onClick={(e) => { e.preventDefault(); e.stopPropagation(); setActivo(true) }} aria-label={`Reproducir el video de ${video.tipo === 'youtube' ? 'YouTube' : 'TikTok'}`}
            style={video.miniatura ? { backgroundImage: `url("${video.miniatura}")` } : undefined}>
            <span className="vc-play" aria-hidden><svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z" /></svg></span>
            <span className="vc-marca">{video.tipo === 'youtube' ? 'YouTube' : 'TikTok'}</span>
          </button>
        )}
      </div>
      {!compacto && (
        <figcaption>
          <a href={video.ver} target="_blank" rel="noopener noreferrer">Ver en {video.tipo === 'youtube' ? 'YouTube' : 'TikTok'} <span aria-hidden>↗</span></a>
        </figcaption>
      )}
    </figure>
  )
}
