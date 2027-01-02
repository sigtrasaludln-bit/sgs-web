import { useEffect, useState, type CSSProperties } from 'react'
import { Link } from 'react-router'
import { MESES, MESES_LARGOS } from '../lib/formato'
import { claseBrillo } from './brilloClases'
import { SITIO } from './contenido'
import { anioCampania, diasHasta, diaYMes, faseDelPresente, fechasDe, INICIO_ENTREGA, mesActual, rangoEntrega, type Fase } from './presente'
import './tarjeta-presente.css'

/**
 * Tarjeta del Presente Navideño en la portada: un regalo envuelto, con el año en la etiqueta.
 * - De enero a octubre: el calendario de aportes, sin montos ni fechas (los aprueba la Junta Directiva cada año).
 * - Desde el 1 de noviembre: la campaña. Si el año ya tiene fechas en contenido.ts, muestra plazos y días que faltan.
 */
export default function TarjetaPresente({ quieto }: { quieto: boolean }) {
  const [ahora, setAhora] = useState(() => Date.now())
  useEffect(() => {
    const id = window.setInterval(() => setAhora(Date.now()), 60_000)
    return () => window.clearInterval(id)
  }, [])

  const fase = faseDelPresente(ahora)
  const anio = anioCampania(ahora)
  const fechas = fechasDe(anio)
  const conFechas = fechas && (fase === 'regulariza' || fase === 'espera' || fase === 'entrega')
  const dias = diasHasta(INICIO_ENTREGA, ahora)

  const texto: Record<Fase, string> = {
    aporta: 'Tu regalo de diciembre se arma mes a mes. Mantén tus aportes al día y nosotros nos encargamos del resto.',
    anuncio: 'La campaña ya está abierta. Muy pronto publicaremos aquí las fechas de entrega.',
    regulariza: '¿Te falta algún mes? Todavía estás a tiempo de ponerte al día.',
    espera: 'Ya casi es momento de recoger tu presente.',
    entrega: 'La entrega está en curso. Acércate a recoger tu presente.',
    terminada: `La entrega terminó. ¡Gracias por ser parte del sindicato! Nos vemos en diciembre de ${anio + 1}.`,
  }

  return (
    <article className={`tp ${quieto ? '' : 'tp-viva'}`}>
      <Envoltura anio={anio} />
      <div className="tp-cuerpo">
        <p className="tp-ceja">Beneficio para afiliados</p>
        <h3>{SITIO.presente.titulo} {anio}</h3>
        <p className="tp-texto">{texto[fase]}</p>

        {conFechas ? (
          <>
            {fase !== 'entrega' && (
              <p className="tp-faltan">{dias === 1 ? 'Falta' : 'Faltan'} <b>{dias}</b> {dias === 1 ? 'día' : 'días'} para la entrega</p>
            )}
            <dl className="tp-datos">
              <div><dt>Ponte al día</dt><dd>Hasta el {diaYMes(fechas.limiteRegularizacion)}</dd></div>
              <div><dt>Recoge</dt><dd>{rangoEntrega()}</dd></div>
              <div><dt>Lleva</dt><dd>Tu DNI o CE</dd></div>
            </dl>
          </>
        ) : fase !== 'terminada' && <Recorrido mes={mesActual(ahora)} />}

        {fase === 'aporta' && (
          <div className="tp-nota">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><rect x="3.5" y="5" width="17" height="15.5" rx="3" /><path d="M3.5 10h17M8 3v4M16 3v4" /></svg>
            <p><b>La campaña se abre el 1 de noviembre</b> La Junta Directiva definirá los montos y las fechas de este año.</p>
          </div>
        )}

        {fase === 'aporta'
          ? <a href="#afiliate" className={claseBrillo('solido', false, 'tp-boton')}>Afíliate al sindicato <span className="flecha-mov" aria-hidden>→</span></a>
          : <Link to="/consulta" className={claseBrillo('solido', false, 'tp-boton')}>Consulta si te corresponde <span className="flecha-mov" aria-hidden>→</span></Link>}
      </div>
    </article>
  )
}

/** El camino del año: once meses de aporte y el regalo al final. Muestra por qué mes vamos; no los aportes de la persona. */
function Recorrido({ mes }: { mes: number }) {
  const aportando = mes < 12
  return (
    <div className="tp-ruta" style={{ '--avance': Math.min(mes, 11.6) } as CSSProperties}>
      <p className="tp-vamos">
        <b>{aportando ? `Vamos en ${MESES_LARGOS[mes - 1].toLowerCase()}` : '¡Llegó diciembre!'}</b>
        <span>{aportando ? `Mes ${mes} de 11` : 'Mes de tu presente'}</span>
      </p>
      <ol aria-hidden>
        {MESES.slice(0, 11).map((m, i) => (
          <li key={m} className={i + 1 === mes ? 'tp-hoy' : i + 1 < mes ? 'tp-pasado' : ''}>
            <i /><span>{m[0]}<em>{m.slice(1)}</em></span>
          </li>
        ))}
        <li className="tp-meta">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" strokeLinecap="round"><path d="M4.5 11.5h15V20h-15zM3 7.5h18v4H3zM12 7.5V20M12 7.5c-2-5.5-7.5-4.5-5.5-1.3.8 1.3 3.3 1.3 5.5 1.3Zm0 0c2-5.5 7.5-4.5 5.5-1.3-.8 1.3-3.3 1.3-5.5 1.3Z" /></svg>
          <span>D<em>ic</em></span>
        </li>
      </ol>
    </div>
  )
}

/** Media lazada y media cola del moño; la otra mitad es su reflejo. */
function MedioMono() {
  return (
    <>
      <path d="M414 130C406 168 388 196 364 224l25-3 12 24c22-32 32-72 29-113Z" fill="url(#tp-cola)" />
      <path d="M414 134C408 168 392 198 374 221" fill="none" stroke="#f7d154" strokeWidth="1.5" opacity=".75" />
      <path d="M410 110C386 56 318 36 300 70c-14 30 34 72 110 58Z" fill="url(#tp-lazada)" />
      <path d="M404 115C378 82 334 64 320 80c-10 16 32 42 84 42Z" fill="url(#tp-hueco)" />
      <path d="M408 110C384 60 320 42 303 72" fill="none" stroke="#f7d154" strokeWidth="1.5" opacity=".85" />
      <path d="M407 126c-26 3-52-1-72-11M408 122c-18 0-34-3-48-8" fill="none" stroke="#062f6b" strokeWidth="1.6" strokeLinecap="round" opacity=".45" />
      <path d="M398 94C380 70 350 56 330 58" fill="none" stroke="#a9d3ff" strokeWidth="3" strokeLinecap="round" opacity=".55" />
    </>
  )
}

/** Papel dorado con cinta azul satinada; el año va en la etiqueta que cuelga del moño. Las colas caen sobre la tarjeta. */
function Envoltura({ anio }: { anio: number }) {
  return (
    <svg className="tp-papel" viewBox="0 0 540 220" role="img" aria-label={`Regalo del ${anio}`}>
      <defs>
        <linearGradient id="tp-oro" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f8cf62" /><stop offset=".55" stopColor="#ecb02b" /><stop offset="1" stopColor="#d79414" /></linearGradient>
        <linearGradient id="tp-satin-v" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stopColor="#083d82" /><stop offset=".32" stopColor="#1f78d1" /><stop offset=".6" stopColor="#0b4da2" /><stop offset="1" stopColor="#073470" /></linearGradient>
        <linearGradient id="tp-satin-h" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#083d82" /><stop offset=".32" stopColor="#1f78d1" /><stop offset=".6" stopColor="#0b4da2" /><stop offset="1" stopColor="#073470" /></linearGradient>
        <linearGradient id="tp-lazada" x1="0" y1="0" x2=".7" y2="1"><stop offset="0" stopColor="#3f9bf0" /><stop offset=".5" stopColor="#1a6cc4" /><stop offset="1" stopColor="#0a438f" /></linearGradient>
        <linearGradient id="tp-hueco" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#0c4a9b" /><stop offset="1" stopColor="#05224f" /></linearGradient>
        <linearGradient id="tp-cola" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#06306c" /><stop offset=".4" stopColor="#0f5bb0" /><stop offset="1" stopColor="#1f78d1" /></linearGradient>
        <linearGradient id="tp-etq" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" /><stop offset="1" stopColor="#eaf1f9" /></linearGradient>
        <filter id="tp-sombra" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="6" stdDeviation="6" floodColor="#4a2f00" floodOpacity=".38" /></filter>
        <pattern id="tp-motivo" width="72" height="72" patternUnits="userSpaceOnUse" patternTransform="rotate(14)">
          <path d="M18 7c1.5 7.5 3.5 9.5 11 11-7.5 1.5-9.5 3.5-11 11-1.5-7.5-3.5-9.5-11-11 7.5-1.5 9.5-3.5 11-11Z" fill="#fff3c4" opacity=".75" />
          <path d="M54 46c.9 4.5 2.1 5.7 6.6 6.6-4.5.9-5.7 2.1-6.6 6.6-.9-4.5-2.1-5.7-6.6-6.6 4.5-.9 5.7-2.1 6.6-6.6Z" fill="#fff3c4" opacity=".6" />
          <circle cx="54" cy="16" r="2" fill="#fff" opacity=".7" /><circle cx="20" cy="54" r="2" fill="#a96f06" opacity=".35" />
        </pattern>
        <clipPath id="tp-cintas"><path d="M392 0h50v220h-50zM0 96h540v44H0z" /></clipPath>
      </defs>
      <rect width="540" height="220" fill="url(#tp-oro)" />
      <rect width="540" height="220" fill="url(#tp-motivo)" />
      <path d="M0 0h300L120 220H0z" fill="#fff" opacity=".09" />
      {/* Cintas satinadas con filo dorado */}
      <g filter="url(#tp-sombra)">
        <path d="M0 96h540v44H0z" fill="url(#tp-satin-h)" />
        <path d="M392 0h50v220h-50z" fill="url(#tp-satin-v)" />
      </g>
      <path d="M0 100.5h392M442 100.5h98M0 135.5h392M442 135.5h98M396.5 0v220M437.5 0v220" stroke="#f7d154" strokeWidth="1.5" opacity=".8" />
      <g clipPath="url(#tp-cintas)"><path className="tp-brillo" d="M-120 0h70L-130 220h-70z" fill="#fff" opacity=".35" /></g>
      {/* Etiqueta con el año: cuelga de un cordón dorado */}
      <g className="tp-etiqueta">
        <path d="M417 118C382 78 322 74 285 102" fill="none" stroke="#7a5200" strokeWidth="3.5" opacity=".35" transform="translate(1 3)" />
        <path d="M417 118C382 78 322 74 285 102" fill="none" stroke="#fff3c4" strokeWidth="2.5" />
        <g transform="rotate(-5 165 112)" filter="url(#tp-sombra)">
          <path d="M46 48h208c5 0 9 1.5 12.5 4.5l29 25c4 3.5 6 7.5 6 12.5v44c0 5-2 9-6 12.5l-29 25c-3.5 3-7.5 4.5-12.5 4.5H46a14 14 0 0 1-14-14V62a14 14 0 0 1 14-14Z" fill="url(#tp-etq)" />
          <path d="M48 56h204c4 0 7 1 9.5 3.5l27 23c3 2.5 4.5 5.5 4.5 9.5v40c0 4-1.5 7-4.5 9.5l-27 23c-2.5 2.5-5.5 3.5-9.5 3.5H48a8 8 0 0 1-8-8V64a8 8 0 0 1 8-8Z" fill="none" stroke="#e6a817" strokeWidth="1.5" />
          <circle cx="276" cy="112" r="9.5" fill="#e6a817" /><circle cx="276" cy="112" r="5" fill="#8a5c00" />
          <text x="58" y="86" fontSize="15.5" fontWeight="600" fill="#0b4da2">Para ti, de tu sindicato</text>
          <text x="55" y="150" fontSize="70" fontWeight="800" letterSpacing="-3" fill="#061e54">{anio}</text>
        </g>
        <path d="M285 102C281 104 278 107 276 111" fill="none" stroke="#fff3c4" strokeWidth="2.5" strokeLinecap="round" />
      </g>
      {/* Moño */}
      <g filter="url(#tp-sombra)">
        <MedioMono />
        <g transform="translate(834 0) scale(-1 1)"><MedioMono /></g>
        <path d="M403 102c8-5 20-5 28 0 4 11 4 23 0 34-8 5-20 5-28 0-4-11-4-23 0-34Z" fill="url(#tp-satin-v)" />
        <path d="M403 102c8-5 20-5 28 0M403 136c8 5 20 5 28 0" fill="none" stroke="#f7d154" strokeWidth="1.5" />
        <path d="M411 104c-2 10-2 20 0 30M422 103c2 10 2 21 0 32" fill="none" stroke="#062f6b" strokeWidth="1.4" opacity=".45" strokeLinecap="round" />
      </g>
    </svg>
  )
}
