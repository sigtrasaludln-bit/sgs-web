import { useEffect, useRef, useState } from 'react'
import { NOMBRE_RED, urlReproductor, type Video } from '../../lib/video'

/**
 * Reproductor del video dentro de la página del comunicado. Primero muestra una portada con el botón de play
 * (no carga nada de YouTube/TikTok hasta que hace falta); al tocarlo aparece el reproductor.
 * Con «autoplay» (el video va primero) arranca solo, sin sonido, cuando la mitad del video está a la vista,
 * y se detiene al salir de la pantalla; no lo hace si la persona pidió menos movimiento en su equipo.
 * En las tarjetas de la portada el video se abre en grande: ver VentanaVideo.
 */
export default function VideoComunicado({ video, titulo, autoplay = false }: { video: Video; titulo: string; autoplay?: boolean }) {
  // null: aún sin reproductor; true: arrancó solo (sin sonido); false: lo pidió la persona (con sonido)
  const [silencio, setSilencio] = useState<boolean | null>(null)
  const marco = useRef<HTMLElement>(null)
  const red = NOMBRE_RED[video.tipo]

  useEffect(() => {
    const el = marco.current
    if (!autoplay || !el || matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return
    const obs = new IntersectionObserver(([e]) => {
      // El que eligió la persona (false) sigue aunque se desplace; el automático se detiene al salir de la pantalla
      setSilencio((s) => (e.isIntersecting ? s ?? true : s === true ? null : s))
    }, { threshold: 0.5 })
    obs.observe(el)
    return () => obs.disconnect()
  }, [autoplay])

  return (
    <figure ref={marco} className={`vc ${video.vertical ? 'vc-vertical' : ''}`}>
      <div className="vc-marco">
        {silencio !== null ? (
          <iframe src={urlReproductor(video, silencio)} title={`Video: ${titulo}`}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
        ) : (
          <button type="button" className="vc-portada" onClick={() => setSilencio(false)} aria-label={`Reproducir el video de ${red}`}
            style={video.miniatura ? { backgroundImage: `url("${video.miniatura}")` } : undefined}>
            <span className="vc-play" aria-hidden><svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z" /></svg></span>
            <span className="vc-marca">{red}</span>
          </button>
        )}
      </div>
      <figcaption>
        <a href={video.ver} target="_blank" rel="noopener noreferrer">¿No carga? Ver en {red} <span aria-hidden>↗</span></a>
      </figcaption>
    </figure>
  )
}
