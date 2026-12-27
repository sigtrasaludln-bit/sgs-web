import { useEffect, useRef, useState } from 'react'
import { urlReproductor, type Video } from '../../lib/video'

/**
 * Reproductor del video del comunicado. Primero muestra una portada con el botón de play
 * (no carga nada de YouTube/TikTok hasta que hace falta); al tocarlo aparece el reproductor.
 * Con «autoplay» (el video va primero) arranca solo, sin sonido, cuando la mitad del video está a la vista;
 * no lo hace si la persona pidió menos movimiento en su equipo.
 */
export default function VideoComunicado({ video, titulo, compacto = false, autoplay = false }: {
  video: Video
  titulo: string
  /** En la tarjeta de la portada: sin margen ni enlace «Ver en…» */
  compacto?: boolean
  autoplay?: boolean
}) {
  // null: aún sin reproductor; true: arrancó solo (sin sonido); false: lo pidió la persona (con sonido)
  const [silencio, setSilencio] = useState<boolean | null>(null)
  const activo = silencio !== null
  const marco = useRef<HTMLElement>(null)

  useEffect(() => {
    const el = marco.current
    if (!autoplay || activo || !el || matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return
    const obs = new IntersectionObserver((entradas) => {
      if (entradas.some((e) => e.isIntersecting)) { setSilencio(true); obs.disconnect() }
    }, { threshold: 0.5 })
    obs.observe(el)
    return () => obs.disconnect()
  }, [autoplay, activo])

  const vertical = video.tipo === 'tiktok'
  return (
    <figure ref={marco} className={`vc ${vertical ? 'vc-vertical' : ''} ${compacto ? 'vc-compacto' : ''} ${activo ? 'vc-activo' : ''}`}>
      <div className="vc-marco">
        {activo ? (
          <iframe src={urlReproductor(video, silencio)} title={`Video: ${titulo}`}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
        ) : (
          <button type="button" className="vc-portada" onClick={(e) => { e.preventDefault(); e.stopPropagation(); setSilencio(false) }} aria-label={`Reproducir el video de ${video.tipo === 'youtube' ? 'YouTube' : 'TikTok'}`}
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
