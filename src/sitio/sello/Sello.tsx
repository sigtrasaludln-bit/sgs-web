import { useEffect, useRef, type CSSProperties, type Ref } from 'react'
import { CENTRO, FIGURAS, prefiereQuieto, RADIO_ORIGINAL } from './datos'
import './sello.css'

/**
 * Sello institucional: anillos de texto, abrazo de 10 figuras y SIGTRASALUD · LIMA NORTE.
 * - variante "animado": aparece, late, gira y anima las letras.
 * - variante "mini": solo aros y abrazo, quieto (cabecera, pie, favicon).
 * Con «reducir movimiento» activado en el dispositivo, todo se muestra quieto.
 */

const TEXTO_EXTERNO = 'SINDICATO GENERAL DE TRABAJADORES DE SALUD'
const TEXTO_INTERNO = 'DIRIS LIMA NORTE'

// Animación del abrazo (segundos)
const PASO = 0.15
const FLORECER = 0.55
const INICIO_OLA = PASO * (FIGURAS.length - 1) + FLORECER
const LATIDO = 0.6
const CICLO = 2.2
const VUELTA = 10

function Anillo({ texto, n, clase }: { texto: string; n: number; clase: string }) {
  return (
    <div className={`sello-anillo ${clase}`} aria-hidden>
      {[...texto].map((c, i) =>
        c === ' ' ? null : (
          <span key={i} className="sello-ranura" style={{ '--i': i, '--n': n } as CSSProperties}>
            <span className="sello-letra" style={{ '--i': i } as CSSProperties}>{c}</span>
          </span>
        ),
      )}
    </div>
  )
}

type Props = {
  variante?: 'animado' | 'mini'
  tema?: 'claro' | 'oscuro'
  className?: string
  style?: CSSProperties
  /** Contenedor del abrazo, para moverlo desde fuera (zoom de la portada). */
  abrazoRef?: Ref<HTMLDivElement>
}

export default function Sello({ variante = 'animado', tema = 'claro', className = '', style, abrazoRef }: Props) {
  const animado = variante === 'animado'
  const rueda = useRef<HTMLDivElement>(null)
  const marca = useRef<HTMLSpanElement>(null)
  const raiz = useRef<HTMLDivElement>(null)
  const radio = animado ? 0.25 : 0.4

  // Abrazo: florece, late en ola y gira. Se pausa cuando el sello no está en pantalla.
  useEffect(() => {
    const r = rueda.current
    if (!animado || !r) return
    const imgs = [...r.querySelectorAll('img')]
    const pintar = (t: number) => {
      imgs.forEach((im, i) => {
        const p = 1 - Math.pow(1 - Math.min(1, Math.max(0, (t - i * PASO) / FLORECER)), 3)
        let escala = 0.45 + 0.55 * p
        let brillo = 0
        const tl = t - INICIO_OLA
        if (tl >= 0) {
          const x = ((((tl - i * PASO) % CICLO) + CICLO) % CICLO) / LATIDO
          if (x < 1) {
            brillo = 0.5 - 0.5 * Math.cos(2 * Math.PI * x)
            escala = 1 + 0.22 * brillo
          }
        }
        im.style.opacity = String(p)
        im.style.transform = `scale(${escala})`
        im.style.zIndex = brillo > 0 ? '2' : '1'
        im.style.filter = brillo > 0.001 ? `saturate(${1 + 0.9 * brillo}) brightness(${1 + 0.054 * brillo})` : 'none'
      })
      r.style.transform = `rotate(${(360 / VUELTA) * Math.max(0, t - INICIO_OLA) % 360}deg)`
    }
    if (prefiereQuieto()) {
      pintar(INICIO_OLA - 0.01)
      return
    }
    let inicio: number | null = null
    let visible = true
    let id = 0
    const bucle = (ahora: number) => {
      if (inicio === null) inicio = ahora
      if (visible) pintar((ahora - inicio) / 1000)
      id = requestAnimationFrame(bucle)
    }
    const obs = new IntersectionObserver(([e]) => { visible = e.isIntersecting })
    if (raiz.current) obs.observe(raiz.current)
    pintar(0)
    id = requestAnimationFrame(bucle)
    return () => { cancelAnimationFrame(id); obs.disconnect() }
  }, [animado])

  // SIGTRASALUD: cada letra crece de la S a la D y regresa.
  useEffect(() => {
    const m = marca.current
    if (!animado || !m || prefiereQuieto()) return
    const letras = [...m.children] as HTMLElement[]
    const n = letras.length
    const ms = 200
    const dur = 380
    const pasos = 2 * (n - 1)
    const total = pasos * ms + dur
    const anims = letras.map((s, i) => {
      const picos = [i]
      if (i > 0 && i < n - 1) picos.push(pasos - i)
      const fr: Keyframe[] = [{ transform: 'scale(1)', offset: 0 }]
      picos.forEach((p) => {
        const a = p * ms
        fr.push({ transform: 'scale(1)', offset: a / total }, { transform: 'scale(1.6)', offset: (a + dur / 2) / total }, { transform: 'scale(1)', offset: (a + dur) / total })
      })
      fr.push({ transform: 'scale(1)', offset: 1 })
      return s.animate(fr, { duration: total, iterations: Infinity })
    })
    return () => anims.forEach((a) => a.cancel())
  }, [animado])

  return (
    <div
      ref={raiz}
      className={`sello sello-${tema} ${animado ? 'sello-animado' : 'sello-mini'} ${className}`}
      style={style}
      role="img"
      aria-label="Sello de SIGTRASALUD Lima Norte – Sindicato General de Trabajadores de Salud, DIRIS Lima Norte"
    >
      <div className="sello-borde b1" />
      <div className="sello-borde b2" />
      <div className="sello-borde b3" />
      {animado && <Anillo texto={TEXTO_EXTERNO} n={43} clase="externo" />}
      {animado && <Anillo texto={TEXTO_INTERNO} n={18} clase="interno" />}
      <div className="sello-abrazo" ref={abrazoRef} aria-hidden>
        <div className="sello-rueda" ref={rueda}>
          {FIGURAS.map((f) => {
            const k = (radio / RADIO_ORIGINAL) * 100
            return (
              <img
                key={f.src}
                src={f.src}
                alt=""
                draggable={false}
                style={{
                  left: `${50 + (f.x - CENTRO.x) * k}%`,
                  top: `${50 + (f.y - CENTRO.y) * k}%`,
                  width: `${f.w * k}%`,
                  height: `${f.h * k}%`,
                  transformOrigin: `${((f.cx - f.x) / f.w) * 100}% ${((f.cy - f.y) / f.h) * 100}%`,
                  opacity: animado ? 0 : 1,
                }}
              />
            )
          })}
        </div>
      </div>
      {animado && (
        <div className="sello-centro" aria-hidden>
          <span className="sello-marca" ref={marca}>
            {[...'SIGTRASALUD'].map((l, i) => <span key={i}>{l}</span>)}
          </span>
          <span className="sello-sub">
            {[...'LIMA NORTE'].map((l, i) => (
              <span key={i} style={{ animationDelay: `${150 + i * 55}ms` }}>{l === ' ' ? ' ' : l}</span>
            ))}
          </span>
        </div>
      )}
    </div>
  )
}
