import { useEffect, useId, useRef, useState } from 'react'
import { urlReproductor, type Video } from '../../lib/video'

/*
 * Un solo video a la vez en toda la página (portada y Comunicados):
 * - Al poner en marcha un video, los demás vuelven a su portada (se quita su reproductor, así dejan de sonar).
 * - El arranque automático (sin sonido) solo ocurre si no hay otro video sonando que la persona eligió,
 *   y se detiene cuando ese video sale de la pantalla, para que pueda arrancar el siguiente.
 */
const canal = new EventTarget()
let enMarcha: { id: string; elegido: boolean } | null = null

function avisarInicio(id: string, elegido: boolean) {
  enMarcha = { id, elegido }
  canal.dispatchEvent(new CustomEvent<string>('video', { detail: id }))
}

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
  const id = useId()
  // null: aún sin reproductor; true: arrancó solo (sin sonido); false: lo pidió la persona (con sonido)
  const [silencio, setSilencio] = useState<boolean | null>(null)
  const activo = silencio !== null
  const marco = useRef<HTMLElement>(null)

  // Cuando otro video se pone en marcha, este vuelve a su portada
  useEffect(() => {
    const alOtro = (e: Event) => { if ((e as CustomEvent<string>).detail !== id) setSilencio(null) }
    canal.addEventListener('video', alOtro)
    return () => {
      canal.removeEventListener('video', alOtro)
      if (enMarcha?.id === id) enMarcha = null
    }
  }, [id])

  // Estado actual para el observador (sin efectos dentro de setState)
  const estado = useRef<boolean | null>(null)
  useEffect(() => { estado.current = silencio }, [silencio])

  // Arranque automático sin sonido mientras está a la vista; al salir de la pantalla se detiene
  useEffect(() => {
    const el = marco.current
    if (!autoplay || !el || matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return
    const obs = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        // Solo si no suena otro video que la persona eligió
        if (estado.current === null && !enMarcha?.elegido) { avisarInicio(id, false); setSilencio(true) }
      } else if (estado.current === true) {
        // Un video elegido por la persona sigue aunque se desplace; el automático se detiene
        if (enMarcha?.id === id) enMarcha = null
        setSilencio(null)
      }
    }, { threshold: 0.5 })
    obs.observe(el)
    return () => obs.disconnect()
  }, [autoplay, id])

  const reproducir = () => { avisarInicio(id, true); setSilencio(false) }

  const vertical = video.tipo === 'tiktok'
  return (
    <figure ref={marco} className={`vc ${vertical ? 'vc-vertical' : ''} ${compacto ? 'vc-compacto' : ''} ${activo ? 'vc-activo' : ''}`}>
      <div className="vc-marco">
        {activo ? (
          <iframe src={urlReproductor(video, silencio)} title={`Video: ${titulo}`}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
        ) : (
          <button type="button" className="vc-portada" onClick={(e) => { e.preventDefault(); e.stopPropagation(); reproducir() }} aria-label={`Reproducir el video de ${video.tipo === 'youtube' ? 'YouTube' : 'TikTok'}`}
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
