import { useEffect, useRef, useState, type CSSProperties } from 'react'
import './masked-heading.css'

// Título con una imagen (o video) dentro de las letras.
// - reveal «rise»: cada letra sube con un pequeño retraso (stagger) al entrar en pantalla.
// - parallax: la imagen se desplaza un poco con el scroll; drift: vaivén lento.
// - spotlight: alrededor del mouse se ve la imagen sin el tinte.
// - hoverZoom: la imagen se acerca un poco al pasar el mouse.
// Sin dependencias: CSS background-clip:text + un poco de JS para alinear la imagen entre letras.
// Con «reducir movimiento» se muestra quieto, sin animaciones.

type Props = {
  text: string
  src: string
  /** Si es video, el póster se usa como imagen (background-clip no admite video). */
  mediaType?: 'image' | 'video'
  poster?: string
  fillScale?: number
  parallax?: number
  reveal?: 'rise' | 'fade' | 'none'
  trigger?: 'view' | 'load'
  spotlight?: boolean
  spotlightRadius?: number
  outline?: boolean
  outlineWidth?: number
  outlineColor?: string
  tint?: boolean
  tintColor?: string
  duration?: number
  stagger?: number
  drift?: number
  hoverZoom?: number
  align?: 'left' | 'center' | 'right'
  brightness?: number
  saturation?: number
  grayscale?: boolean
  weight?: number
  tracking?: number
  lineHeight?: number
  /** Tamaño de letra como fracción del ancho del contenedor (0.115 = 11,5 %). */
  textScale?: number
  className?: string
}

export default function MaskedHeading({
  text, src, mediaType = 'image', poster, fillScale = 1.25, parallax = 26, reveal = 'rise', trigger = 'view',
  spotlight = true, spotlightRadius = 200, outline = false, outlineWidth = 1, outlineColor = '#ffffff',
  tint = true, tintColor = '#0929e7', duration = 1.1, stagger = 0.09, drift = 10, hoverZoom = 0.06, align = 'center',
  brightness = 1, saturation = 2, grayscale = false, weight = 800, tracking = -0.04, lineHeight = 1.06, textScale = 0.115,
  className = '',
}: Props) {
  const raiz = useRef<HTMLDivElement>(null)
  const titulo = useRef<HTMLHeadingElement>(null)
  const [visto, setVisto] = useState(trigger === 'load')
  const imagen = mediaType === 'video' ? poster ?? src : src

  // Revelar al entrar en pantalla
  useEffect(() => {
    if (trigger !== 'view' || visto) return
    const el = raiz.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setVisto(true); io.disconnect() } }, { threshold: 0.35 })
    io.observe(el)
    return () => io.disconnect()
  }, [trigger, visto])

  // Medir: tamaño del título y posición de cada letra, para que la imagen sea una sola a través de todas.
  useEffect(() => {
    const h = titulo.current
    if (!h) return
    const medir = () => {
      const w = h.offsetWidth
      const alto = h.offsetHeight
      h.style.setProperty('--mh-w', `${w}px`)
      h.style.setProperty('--mh-h', `${alto}px`)
      h.querySelectorAll<HTMLSpanElement>('.mh-l').forEach((l) => {
        l.style.setProperty('--x', `${l.offsetLeft}px`)
        l.style.setProperty('--y', `${l.offsetTop}px`)
      })
    }
    medir()
    const ro = new ResizeObserver(medir)
    ro.observe(h)
    document.fonts?.ready.then(medir).catch(() => {})
    return () => ro.disconnect()
  }, [text])

  // Parallax con el scroll y spotlight con el mouse
  useEffect(() => {
    const el = raiz.current
    const h = titulo.current
    if (!el || !h || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let cuadro = 0
    const scroll = () => {
      cancelAnimationFrame(cuadro)
      cuadro = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect()
        const p = Math.max(-1, Math.min(1, (r.top + r.height / 2 - innerHeight / 2) / innerHeight))
        h.style.setProperty('--mh-par', `${(p * parallax).toFixed(1)}px`)
      })
    }
    const mover = (e: PointerEvent) => {
      const r = h.getBoundingClientRect()
      h.style.setProperty('--mx', `${e.clientX - r.left}px`)
      h.style.setProperty('--my', `${e.clientY - r.top}px`)
      h.style.setProperty('--mh-luz', '1')
    }
    const salir = () => h.style.setProperty('--mh-luz', '0')
    scroll()
    addEventListener('scroll', scroll, { passive: true })
    if (spotlight) { el.addEventListener('pointermove', mover); el.addEventListener('pointerleave', salir) }
    return () => {
      cancelAnimationFrame(cuadro)
      removeEventListener('scroll', scroll)
      el.removeEventListener('pointermove', mover)
      el.removeEventListener('pointerleave', salir)
    }
  }, [parallax, spotlight])

  const filtro = `brightness(${brightness}) saturate(${saturation})${grayscale ? ' grayscale(1)' : ''}`
  const estilo = {
    '--mh-img': `url("${imagen}")`,
    '--mh-fill': fillScale,
    '--mh-zoom': hoverZoom,
    '--mh-drift': `${drift}px`,
    '--mh-dur': `${duration}s`,
    '--mh-r': `${spotlightRadius}px`,
    '--mh-tinte': tint ? tintColor : 'transparent',
    '--mh-filtro': filtro,
    '--mh-borde': outline ? `${outlineWidth}px ${outlineColor}` : '0 transparent',
    fontSize: `${textScale * 100}cqw`,
    fontWeight: weight,
    letterSpacing: `${tracking}em`,
    lineHeight,
    textAlign: align,
  } as CSSProperties

  const palabras = text.split(' ')
  let i = 0
  return (
    <div ref={raiz} className={`mh ${className}`} data-reveal={reveal} data-visto={visto || reveal === 'none' ? '' : undefined} data-luz={spotlight ? '' : undefined}>
      <h2 ref={titulo} className="mh-titulo" style={estilo} aria-label={text}>
        {palabras.map((p, n) => (
          <span key={n} className="mh-palabra" aria-hidden>
            {[...p].map((letra) => {
              const k = i++
              return <span key={k} className="mh-l" data-l={letra} style={{ '--i': k, '--mh-stg': `${stagger}s` } as CSSProperties}>{letra}</span>
            })}
            {n < palabras.length - 1 && ' '}
          </span>
        ))}
      </h2>
    </div>
  )
}
