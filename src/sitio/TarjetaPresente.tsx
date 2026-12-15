import { useEffect, useState, type CSSProperties } from 'react'
import { Link } from 'react-router'
import { claseBrillo } from './brilloClases'
import { SITIO } from './contenido'
import { diaYMes, faltan, faseDelPresente, INICIO_ENTREGA, PUNTOS_PRESENTE, rangoEntrega } from './presente'

/** Tarjeta del Presente Navideño en la portada: cuenta regresiva, los tres pasos del año y el acceso a la consulta. */
export default function TarjetaPresente({ quieto }: { quieto: boolean }) {
  const p = SITIO.presente
  const [ahora, setAhora] = useState(() => Date.now())
  const fase = faseDelPresente(ahora)

  useEffect(() => {
    if (fase === 'terminada') return
    const id = window.setInterval(() => setAhora(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [fase])

  const t = faltan(INICIO_ENTREGA, ahora)
  const dos = (n: number) => String(n).padStart(2, '0')
  // Estado de cada paso: hecho, actual o pendiente.
  const pasos: { titulo: string; detalle: string; estado: 'hecho' | 'ahora' | 'luego' }[] = [
    { titulo: 'Aportas', detalle: `Enero a noviembre · S/ ${p.cuotaMensual} al mes`, estado: 'hecho' },
    {
      titulo: 'Regularizas',
      detalle: `Hasta el ${diaYMes(p.entrega.limiteRegularizacion)} · S/ ${p.regularizacionMes.toFixed(2)} por mes`,
      estado: fase === 'regulariza' ? 'ahora' : 'hecho',
    },
    { titulo: 'Recoges', detalle: rangoEntrega(), estado: fase === 'terminada' ? 'hecho' : fase === 'regulariza' ? 'luego' : 'ahora' },
  ]
  const avance = { regulariza: '50%', espera: '100%', entrega: '100%', terminada: '100%' }[fase]

  return (
    <div className="tarjeta-presente relative isolate overflow-hidden rounded-2xl p-7 text-[#E6EEF8] shadow-[0_20px_40px_-20px_rgba(6,30,84,.6)] sm:p-8">
      {!quieto && PUNTOS_PRESENTE.map(([x, y, d]) => (
        <i key={`${x}-${y}`} className="punto-presente" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${d}s` }} aria-hidden />
      ))}
      {!quieto && <Nieve />}
      <Regalo quieto={quieto} />

      <p className="text-sm font-semibold uppercase tracking-wider text-oro-300">Beneficio para afiliados</p>
      <h3 className="mt-1 max-w-[70%] text-2xl font-bold text-white sm:text-3xl">{p.titulo} {p.entrega.anio}</h3>
      <p className="mt-3 max-w-[75%] text-sm text-marca-100">
        {fase === 'terminada'
          ? `La entrega ${p.entrega.anio} terminó. ¡Gracias! La próxima será en diciembre de ${p.entrega.anio + 1}.`
          : <>Entrega del <strong className="text-white">{rangoEntrega()}</strong>, en tu establecimiento. Lleva tu DNI o CE.</>}
      </p>

      {(fase === 'regulariza' || fase === 'espera') && (
        <>
          <div className="mt-5 grid grid-cols-4 gap-2" role="timer" aria-label={`Faltan ${t.dias} días y ${t.horas} horas para la entrega`}>
            {[[t.dias, 'días'], [dos(t.horas), 'horas'], [dos(t.min), 'min'], [dos(t.seg), 'seg']].map(([v, l]) => (
              <div key={l} className="rounded-xl border border-oro-300/35 bg-white/[.07] px-1 py-3 text-center">
                <b className="tabular block text-3xl leading-none text-oro-300">{v}</b>
                <span className="mt-1 block text-[11px] uppercase tracking-wider text-[#A9BCD6]">{l}</span>
              </div>
            ))}
          </div>
          <p className="mt-2 text-xs text-[#A9BCD6]">para el inicio de la entrega</p>
        </>
      )}
      {fase === 'entrega' && (
        <p className="mt-5 rounded-xl border border-oro-300/40 bg-white/[.07] px-4 py-3 text-sm font-semibold text-oro-300">
          🎁 La entrega está en curso hasta el {diaYMes(p.entrega.fin)}. Acércate a tu establecimiento.
        </p>
      )}

      <ol className="linea-presente relative mt-7 grid gap-4 sm:grid-cols-3 sm:gap-0" style={{ '--avance': avance } as CSSProperties}>
        {pasos.map((x, i) => (
          <li key={x.titulo} className="paso-li relative grid grid-cols-[56px_1fr] items-center gap-3 sm:block sm:px-1 sm:text-center">
            <span className={`paso-presente paso-${x.estado} relative z-[1] grid place-items-center rounded-full text-lg font-extrabold sm:mx-auto sm:mb-2`}>
              {x.estado === 'hecho' ? '✓' : i + 1}
            </span>
            <span>
              <b className="block text-sm text-white">{x.titulo}</b>
              <small className="text-xs text-[#A9BCD6]">{x.detalle}</small>
            </span>
          </li>
        ))}
      </ol>

      <Link to="/consulta" className={claseBrillo('oro', false, 'mt-7')}>
        Consulta si te corresponde <span className="flecha-mov" aria-hidden>→</span>
      </Link>
      <p className="mt-3 text-xs text-[#A9BCD6]">Los casos especiales los evalúa la Secretaría General.</p>
    </div>
  )
}

// Copos de nieve en posiciones fijas (mismo resultado en cada carga): x %, tamaño px, opacidad, duración s, retraso s, vaivén px.
let semilla = 7
const azar = () => (semilla = (semilla * 9301 + 49297) % 233280) / 233280
const COPOS = Array.from({ length: 26 }, (_, i) => {
  const estrella = i % 2 === 0
  return {
    estrella,
    x: +(azar() * 100).toFixed(1),
    t: +(estrella ? 9 + azar() * 9 : 2 + azar() * 4).toFixed(1),
    o: +(0.45 + azar() * 0.5).toFixed(2),
    d: +(7 + azar() * 7).toFixed(1),
    r: +(azar() * 14).toFixed(1),
    v: Math.round(azar() * 40 - 20),
  }
})

/** Nieve que cae detrás del texto de la tarjeta. */
function Nieve() {
  return (
    <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden>
      {COPOS.map((c, i) => (
        <i
          key={i}
          className={`copo-nieve ${c.estrella ? 'copo-estrella' : ''}`}
          style={{ '--x': `${c.x}%`, '--t': `${c.t}px`, '--o': c.o, '--d': `${c.d}s`, '--r': `-${c.r}s`, '--v': `${c.v}px` } as CSSProperties}
        >
          {c.estrella ? '❄' : null}
        </i>
      ))}
    </div>
  )
}

/** Caja de regalo que tiembla cada pocos segundos, como si algo se moviera adentro, y junta nieve en la tapa. */
function Regalo({ quieto }: { quieto: boolean }) {
  return (
    <svg viewBox="0 0 220 220" aria-hidden className="absolute right-4 top-4 w-24 overflow-visible drop-shadow-[0_14px_22px_rgba(0,0,0,.35)] sm:w-28">
      <defs>
        <linearGradient id="rp-caja" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1D7AD6" /><stop offset="1" stopColor="#0B4DA2" /></linearGradient>
        <linearGradient id="rp-tapa" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3A93E8" /><stop offset="1" stopColor="#1D7AD6" /></linearGradient>
        <linearGradient id="rp-cinta" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#F7D154" /><stop offset="1" stopColor="#E6A817" /></linearGradient>
      </defs>
      <g className={quieto ? '' : 'regalo-tiembla'}>
        <rect x="40" y="98" width="140" height="102" rx="10" fill="url(#rp-caja)" />
        <rect x="30" y="76" width="160" height="32" rx="8" fill="url(#rp-tapa)" />
        <rect x="100" y="76" width="20" height="124" fill="url(#rp-cinta)" />
        <path d="M110 76c-10-26-46-38-52-20-6 17 26 22 52 20Z" fill="url(#rp-cinta)" />
        <path d="M110 76c10-26 46-38 52-20 6 17-26 22-52 20Z" fill="url(#rp-cinta)" />
        <circle cx="110" cy="76" r="9" fill="#E6A817" />
        <path
          className={quieto ? '' : 'monton-nieve'}
          d="M32 80c6-10 18-8 26-12 10-5 20 2 30-2 8-3 14-6 22-4 10 3 16 0 26-3 10-2 20 4 28 3 12-1 18 6 22 18H32z"
          fill="#F4F8FF"
        />
        <circle cx="110" cy="152" r="22" fill="#061E54" stroke="#F7D154" strokeWidth="3" />
        <text x="110" y="158" textAnchor="middle" fontSize="15" fontWeight="800" fill="#F7D154" fontFamily="system-ui">SGS</text>
      </g>
    </svg>
  )
}
