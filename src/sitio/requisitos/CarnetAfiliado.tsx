/*
 * Carnet de afiliado (vista previa) de «¿Puedo afiliarme?».
 * Fondo de seguridad (guilloche), chip, holograma, foto, campos con ícono, microtexto y código de barras.
 * Se muestra de frente; al pasar el puntero se inclina un poco en 3D, con un reflejo que se mueve («reducir movimiento»: quieto).
 * Todo se mide en unidades del ancho del carnet (cqw), así se ve igual en celular y en computadora.
 */
import { useEffect, useRef, type PointerEvent, type ReactNode } from 'react'
import logo from '../convenios/img/sigtrasalud.webp'
import fotoHombre from './img/afiliado-hombre.webp'
import fotoMujer from './img/afiliado-mujer.webp'

/** undefined = sin responder · '' = no cumple · texto = lo que se escribe en el carnet */
type Respuesta = string | undefined

const ANIO = new Date().getFullYear()

// Fondo de seguridad: ondas entrelazadas (posiciones fijas, se calculan una vez)
const GUILLOCHE = Array.from({ length: 14 }, (_, k) => {
  const fase = k * 0.45
  const amp = 7 + (k % 4) * 2.2
  let d = ''
  for (let x = 0; x <= 400; x += 8) {
    const y = 126 + Math.sin(x / 38 + fase) * amp * 3 + Math.sin(x / 13 + fase * 2) * amp * 0.6 + (k - 7) * 9
    d += `${x === 0 ? 'M' : 'L'}${x} ${y.toFixed(1)}`
  }
  return d
})
const ROSETA = Array.from({ length: 24 }, (_, k) => k * 15)

// Código de barras decorativo (anchos fijos a partir de una semilla)
const BARRAS = (() => {
  let s = 20240223
  const r = () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648)
  const out: { x: number; w: number }[] = []
  let x = 0
  while (x < 96) { const w = 0.6 + Math.floor(r() * 3) * 0.7; out.push({ x, w }); x += w + 0.6 + Math.floor(r() * 2) * 0.8 }
  return out
})()

const ICONOS: Record<string, ReactNode> = {
  condicion: <><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18" /></>,
  establecimiento: <><path d="M4 21V8l8-5 8 5v13" /><path d="M10 21v-5h4v5M12 8v4M10 10h4" /></>,
  documento: <><rect x="3" y="5" width="18" height="14" rx="2" /><circle cx="9" cy="11" r="2" /><path d="M15 10h3M15 14h3M6 16c.5-1.5 1.7-2 3-2s2.5.5 3 2" /></>,
}

/** Foto del afiliado: silueta de hombre y de mujer que se alternan cada 2.5 s (bucle infinito, solo CSS). */
function Siluetas() {
  return (
    <>
      <img className="cr-persona" src={fotoHombre} alt="" loading="lazy" decoding="async" draggable={false} />
      <img className="cr-persona mujer" src={fotoMujer} alt="" loading="lazy" decoding="async" draggable={false} />
    </>
  )
}

function Campo({ id, etiqueta, valor, siNo }: { id: string; etiqueta: string; valor: Respuesta; siNo: string }) {
  const estado = valor === undefined ? 'vacio' : valor ? 'ok' : 'mal'
  return (
    <div className={`cr-campo ${estado}`}>
      <span className="cr-ico" aria-hidden>
        <svg viewBox="0 0 24 24">{ICONOS[id]}</svg>
        {estado !== 'vacio' && (
          <span className={`cr-marca ${estado}`}>
            <svg viewBox="0 0 24 24">{estado === 'ok' ? <path d="m5 12 5 5 9-10" /> : <path d="M7 7l10 10M17 7 7 17" />}</svg>
          </span>
        )}
      </span>
      <div className="cr-dato">
        <small>{etiqueta}</small>
        {valor === undefined ? <i className="cr-vacio" /> : <b key={valor || siNo} className="cr-nuevo" title={valor || siNo}>{valor || siNo}</b>}
      </div>
    </div>
  )
}

/**
 * Sello de goma circular que cae al completar los 3 requisitos: «¡Puedes afiliarte!» (dorado) o «Falta N requisitos» (rosado).
 * Anillo doble con texto alrededor y tinta gastada (filtro SVG de ruido).
 */
function Sello({ faltan }: { faltan: number }) {
  const ok = faltan === 0
  const lineas = ok ? ['¡PUEDES', 'AFILIARTE!'] : [`FALTA ${faltan}`, faltan === 1 ? 'REQUISITO' : 'REQUISITOS']
  return (
    <span className={`cr-sello ${ok ? 'ok' : 'falta'}`} aria-hidden>
      <svg viewBox="0 0 200 200" fill="none" stroke="currentColor">
        <defs>
          {/* Tinta gastada: huecos y bordes irregulares como un sello de goma real */}
          <filter id="cr-tinta" x="-10%" y="-10%" width="120%" height="120%">
            <feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="3" seed="4" result="ruido" />
            <feColorMatrix in="ruido" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.2 1.95" result="huecos" />
            <feComposite in="SourceGraphic" in2="huecos" operator="in" result="gastado" />
            <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="9" result="onda" />
            <feDisplacementMap in="gastado" in2="onda" scale="3" xChannelSelector="R" yChannelSelector="G" />
          </filter>
          <path id="cr-arco" d="M100 100m-68 0a68 68 0 1 1 136 0a68 68 0 1 1-136 0" />
        </defs>
        <circle cx="100" cy="100" r="95" fill="#061e54" fillOpacity=".72" stroke="none" />
        <circle className="cr-sello-mancha" cx="100" cy="100" r="96" fill="currentColor" stroke="none" />
        <g filter="url(#cr-tinta)">
          <circle cx="100" cy="100" r="93" strokeWidth="7" />
          <circle cx="100" cy="100" r="83" strokeWidth="2" />
          <circle cx="100" cy="100" r="49" strokeWidth="2" />
          <text fontSize="14.5" fontWeight="800" letterSpacing="2.2" fill="currentColor" stroke="none">
            <textPath href="#cr-arco">{`SIGTRASALUD · LIMA NORTE · AFILIACIÓN ${ANIO} · ★ ·`}</textPath>
          </text>
          <path d="M22 100l4-3 4 3-4 3zM170 100l4-3 4 3-4 3z" fill="currentColor" stroke="none" />
          <rect x="18" y="80" width="164" height="40" rx="3" fill="#061e54" fillOpacity=".55" strokeWidth="3" />
          {lineas.map((l, i) => (
            <text key={i} x="100" y={97 + i * 18} textAnchor="middle" fontSize="16" fontWeight="900" letterSpacing="1.5" fill="currentColor" stroke="none">{l}</text>
          ))}
          {ok ? <path d="M88 63l8 8 16-17" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
            : <path d="M90 54l20 18M110 54 90 72" strokeWidth="5" strokeLinecap="round" />}
          <path d="M100 138l3 6 6 .8-4.5 4.2 1.1 6.4-5.6-3-5.6 3 1.1-6.4-4.5-4.2 6-.8z" fill="currentColor" stroke="none" />
        </g>
      </svg>
    </span>
  )
}

export default function CarnetAfiliado({ condicion, eess, documento }: { condicion: Respuesta; eess: Respuesta; documento: Respuesta }) {
  const ref = useRef<HTMLDivElement>(null)
  const respuestas = [condicion, eess, documento]
  const apto = respuestas.every((r) => r)
  const llenos = respuestas.filter((r) => r !== undefined).length
  const faltan = respuestas.filter((r) => !r).length
  // Clave del sello: cambia cuando cae uno nuevo (completo / faltan N), así la animación se repite
  const claveSello = llenos === 3 ? `s${faltan}` : ''

  // Al caer el sello, el carnet se sacude con el golpe (propiedad translate: no pisa la inclinación 3D)
  useEffect(() => {
    const el = ref.current
    if (!claveSello || !el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const a = el.animate([{ translate: '0 0' }, { translate: '.6cqw .5cqw' }, { translate: '-.3cqw -.2cqw' }, { translate: '0 0' }],
      { duration: 350, delay: 400, easing: 'ease' })
    return () => a.cancel()
  }, [claveSello])

  // Inclinación 3D y reflejo que siguen al puntero
  function mover(e: PointerEvent<HTMLDivElement>) {
    const el = ref.current
    if (!el || e.pointerType === 'touch') return
    const r = el.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width
    const y = (e.clientY - r.top) / r.height
    el.style.setProperty('--rx', `${(0.5 - y) * 6}deg`)
    el.style.setProperty('--ry', `${(x - 0.5) * 8}deg`)
    el.style.setProperty('--gx', `${x * 100}%`)
    el.style.setProperty('--gy', `${y * 100}%`)
    el.classList.add('activo')
  }
  function soltar() {
    const el = ref.current
    if (!el) return
    ;['--rx', '--ry', '--gx', '--gy'].forEach((v) => el.style.removeProperty(v))
    el.classList.remove('activo')
  }

  return (
    <div className="cr-caja" onPointerMove={mover} onPointerLeave={soltar}>
      <div ref={ref} className={`cr ${apto ? 'apto' : ''}`} data-llenos={llenos} role="img"
        aria-label={`Tu carnet de afiliado (vista previa): ${llenos} de 3 datos completos`}>
        {/* Fondo de seguridad */}
        <svg className="cr-guilloche" viewBox="0 0 400 252" preserveAspectRatio="none" aria-hidden>
          {GUILLOCHE.map((d, i) => <path key={i} d={d} />)}
          <g transform="translate(318 150)">
            {ROSETA.map((a) => <ellipse key={a} rx="58" ry="17" transform={`rotate(${a})`} />)}
          </g>
        </svg>
        <img className="cr-marca-agua" src={logo} alt="" loading="lazy" aria-hidden />
        <span className="cr-reflejo" aria-hidden />

        {/* Cabecera */}
        <div className="cr-cab">
          <img className="cr-logo" src={logo} alt="" loading="lazy" />
          <div className="cr-nombre">
            <b>SIGTRASALUD</b>
            <small>Sindicato General de Trabajadores de Salud · DIRIS Lima Norte</small>
          </div>
          <span className="cr-chip" aria-hidden>
            <svg viewBox="0 0 40 30"><path d="M0 10h12M0 20h12M28 10h12M28 20h12M12 0v30M28 0v30M12 15h16" /></svg>
          </span>
          <span className="cr-ondas" aria-hidden>
            <svg viewBox="0 0 24 24"><path d="M8.5 7.5a6 6 0 0 1 0 9M12 5a10 10 0 0 1 0 14M15.5 2.5a14 14 0 0 1 0 19" /></svg>
          </span>
        </div>

        {/* Foto y datos */}
        <div className="cr-cuerpo">
          <div className="cr-foto" aria-hidden>
            <Siluetas />
            <span>Afiliado</span>
          </div>
          <div className="cr-campos">
            <Campo id="condicion" etiqueta="Condición laboral" valor={condicion} siNo="Otra condición" />
            <Campo id="establecimiento" etiqueta="Establecimiento" valor={eess} siNo="No está en la lista" />
            <Campo id="documento" etiqueta="Documento" valor={documento} siNo="Sin documento" />
          </div>
        </div>

        {/* Pie: microtexto, número, vigencia y código */}
        <div className="cr-micro" aria-hidden>{'SIGTRASALUD · LIMA NORTE · UNIDOS POR NUESTROS DERECHOS · '.repeat(4)}</div>
        <div className="cr-pie">
          <div><small>N.° de afiliado</small><b>{apto ? 'Por asignar' : '•••• ••••'}</b></div>
          <div><small>Vigencia</small><b>{ANIO}</b></div>
          <span className="cr-holo" aria-hidden><img src={logo} alt="" loading="lazy" /></span>
          <svg className="cr-barras" viewBox="0 0 96 14" preserveAspectRatio="none" aria-hidden>
            {BARRAS.map((b, i) => <rect key={i} x={b.x} y="0" width={b.w} height="14" />)}
          </svg>
        </div>

        {claveSello && <Sello key={claveSello} faltan={faltan} />}
      </div>
    </div>
  )
}
