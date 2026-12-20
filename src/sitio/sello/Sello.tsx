import { lazy, Suspense, useEffect, useRef, type CSSProperties, type Ref } from 'react'
import { CENTRO, FIGURAS, PERSONA, PERSONAS, prefiereQuieto, RADIO_ORIGINAL } from './datos'
import './sello.css'

// La máquina de escribir usa GSAP: se descarga solo cuando se usa marca="escribir" (hoy nadie la usa).
const TextType = lazy(() => import('./TextType'))

/**
 * Sello institucional: anillos de texto, abrazo de 6 personas y SIGTRASALUD · LIMA NORTE.
 * - variante "animado": aparece, late, gira y anima las letras.
 * - variante "mini": solo aros y abrazo, quieto (cabecera, pie, favicon).
 * - abrazo "personas": 6 personas en cadena en sentido horario (pantalla de bienvenida) en vez de las 10 figuras.
 * - marca "crecer": cada letra de SIGTRASALUD crece de la S a la D y regresa; "escribir": máquina de escribir.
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
  abrazo?: 'figuras' | 'personas'
  marca?: 'escribir' | 'crecer'
}

export default function Sello({ variante = 'animado', tema = 'claro', className = '', style, abrazoRef, abrazo = 'personas', marca = 'crecer' }: Props) {
  const personas = abrazo === 'personas'
  const marcaRef = useRef<HTMLSpanElement>(null)
  const animado = variante === 'animado'
  const rueda = useRef<HTMLDivElement>(null)
  const raiz = useRef<HTMLDivElement>(null)
  const radio = animado ? 0.25 : 0.4

  // Abrazo: florece, late en ola y gira. Se pausa cuando el sello no está en pantalla.
  useEffect(() => {
    const r = rueda.current
    if (!animado || !r) return
    const todas = [...r.querySelectorAll('img')]
    // En el abrazo de personas la última imagen es la copia que cierra la cadena: copia el estado de la primera.
    const cierre = personas ? todas.pop() : undefined
    const imgs = todas
    const ini = personas ? PASO * (PERSONAS.length - 1) + FLORECER : INICIO_OLA
    const pintar = (t: number) => {
      imgs.forEach((im, i) => {
        const p = 1 - Math.pow(1 - Math.min(1, Math.max(0, (t - i * PASO) / FLORECER)), 3)
        let escala = 0.45 + 0.55 * p
        let brillo = 0
        const tl = t - ini
        if (tl >= 0) {
          const x = ((((tl - i * PASO) % CICLO) + CICLO) % CICLO) / LATIDO
          if (x < 1) {
            brillo = 0.5 - 0.5 * Math.cos(2 * Math.PI * x)
            escala = 1 + 0.22 * brillo
          }
        }
        im.style.opacity = String(p)
        im.style.transform = personas ? `rotate(${(i * 360) / PERSONAS.length}deg) scale(${escala})` : `scale(${escala})`
        if (!personas) im.style.zIndex = brillo > 0 ? '2' : '1'
        im.style.filter = brillo > 0.001 ? `saturate(${1 + 0.9 * brillo}) brightness(${1 + 0.054 * brillo})` : 'none'
      })
      if (cierre) {
        cierre.style.opacity = imgs[0].style.opacity
        cierre.style.transform = imgs[0].style.transform
        cierre.style.filter = imgs[0].style.filter
      }
      r.style.transform = `rotate(${(360 / VUELTA) * Math.max(0, t - ini) % 360}deg)`
    }
    if (prefiereQuieto()) {
      pintar(ini - 0.01)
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
  }, [animado, personas])

  // SIGTRASALUD (marca "crecer"): cada letra crece de la S a la D y regresa.
  useEffect(() => {
    const m = marcaRef.current
    if (!animado || marca !== 'crecer' || !m || prefiereQuieto()) return
    const letras = [...m.children] as HTMLElement[]
    const n = letras.length
    const ms = 200
    const dur = 380
    const pasos = 2 * (n - 1)
    const total = pasos * ms + dur
    const anims = letras.map((l, i) => {
      const picos = [i]
      if (i > 0 && i < n - 1) picos.push(pasos - i)
      const fr: Keyframe[] = [{ transform: 'scale(1)', offset: 0 }]
      picos.forEach((p) => {
        const a = p * ms
        fr.push({ transform: 'scale(1)', offset: a / total }, { transform: 'scale(1.6)', offset: (a + dur / 2) / total }, { transform: 'scale(1)', offset: (a + dur) / total })
      })
      fr.push({ transform: 'scale(1)', offset: 1 })
      return l.animate(fr, { duration: total, iterations: Infinity })
    })
    return () => anims.forEach((a) => a.cancel())
  }, [animado, marca])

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
          {personas ? (
            <>
              {PERSONAS.map((src, i) => <ImgPersona key={src} src={src} i={i} radio={radio} animado={animado} />)}
              {/* copia de la primera persona (mitad izquierda) encima de la última: cierra la cadena */}
              <ImgPersona src={PERSONAS[0]} i={0} radio={radio} animado={animado} cierre />
            </>
          ) : FIGURAS.map((f) => {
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
          {marca === 'crecer' ? (
            <span className="sello-marca" ref={marcaRef}>
              {[...'SIGTRASALUD'].map((l, i) => <span key={i}>{l}</span>)}
            </span>
          ) : (
            /* SIGTRASALUD se escribe y se borra como en una máquina de escribir (TextType de React Bits) */
            <Suspense fallback={<span className="sello-marca">SIGTRASALUD</span>}>
            <TextType
              as="span"
              className="sello-marca"
              text={['SIGTRASALUD']}
              typingSpeed={75}
              pauseDuration={1500}
              deletingSpeed={50}
              deleteMode="backspace"
              typeEffect="fade"
              mistakes={0.2}
              cursorStyle="bar"
              cursorGlide
              showCursor
            />
            </Suspense>
          )}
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

/** Una persona del abrazo, en su lugar del círculo (cadena en sentido horario: cada una encima de la anterior). */
function ImgPersona({ src, i, radio, animado, cierre = false }: { src: string; i: number; radio: number; animado: boolean; cierre?: boolean }) {
  const a = (i * 2 * Math.PI) / PERSONAS.length
  const w = radio * PERSONA.ancho * 100
  const h = w * PERSONA.proporcion
  const d = radio * PERSONA.distancia * 100
  return (
    <img
      src={src}
      alt=""
      draggable={false}
      style={{
        left: `${50 + Math.sin(a) * d - w / 2}%`,
        top: `${50 - Math.cos(a) * d - h / 2}%`,
        width: `${w}%`,
        height: `${h}%`,
        transformOrigin: '50% 50%',
        transform: `rotate(${(i * 360) / PERSONAS.length}deg)`,
        zIndex: cierre ? PERSONAS.length + 1 : i + 1,
        clipPath: cierre ? 'inset(0 50% 0 0)' : undefined,
        opacity: animado ? 0 : 1,
      }}
    />
  )
}
