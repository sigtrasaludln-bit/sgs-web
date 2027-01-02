import { useEffect, useState } from 'react'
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
        ) : fase !== 'terminada' && <Calendario mes={mesActual(ahora)} />}

        {fase === 'aporta' && (
          <p className="tp-nota">La Junta Directiva definirá los montos y las fechas de este año. La campaña se abre el <b>1 de noviembre</b>.</p>
        )}

        {fase === 'aporta'
          ? <a href="#afiliate" className={claseBrillo('solido', false, 'tp-boton')}>Afíliate al sindicato <span className="flecha-mov" aria-hidden>→</span></a>
          : <Link to="/consulta" className={claseBrillo('solido', false, 'tp-boton')}>Consulta si te corresponde <span className="flecha-mov" aria-hidden>→</span></Link>}
      </div>
    </article>
  )
}

/** Los 11 meses de aporte y el regalo de diciembre. Muestra por qué mes vamos; no los aportes de la persona. */
function Calendario({ mes }: { mes: number }) {
  return (
    <>
      <p className="sr-only">Se aporta de enero a noviembre y se recibe en diciembre. Estamos en {MESES_LARGOS[mes - 1].toLowerCase()}.</p>
      <ol className="tp-meses" aria-hidden>
        {MESES.map((m, i) => (
          <li key={m} className={i === 11 ? 'tp-dic' : i + 1 === mes ? 'tp-hoy' : i + 1 < mes ? 'tp-pasado' : ''}>
            {i === 11 && <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round"><path d="M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7c-2-5-7-4-5-1 .7 1 3 1 5 1Zm0 0c2-5 7-4 5-1-.7 1-3 1-5 1Z" /></svg>}
            {m}
          </li>
        ))}
      </ol>
    </>
  )
}

/** Papel dorado con lazo azul; el año va en la etiqueta que cuelga del moño. */
function Envoltura({ anio }: { anio: number }) {
  return (
    <svg className="tp-papel" viewBox="0 0 540 210" role="img" aria-label={`Regalo del ${anio}`}>
      <defs>
        <pattern id="tp-motivo" width="54" height="54" patternUnits="userSpaceOnUse" patternTransform="rotate(12)">
          <path d="M14 6l2.2 5.8L22 14l-5.8 2.2L14 22l-2.2-5.8L6 14l5.8-2.2z" fill="#fbe08a" />
          <circle cx="41" cy="41" r="3" fill="#fff" opacity=".65" />
        </pattern>
      </defs>
      <rect width="540" height="210" fill="#eab02c" />
      <rect width="540" height="210" fill="url(#tp-motivo)" />
      {/* Lazo: cinta vertical y horizontal */}
      <path d="M394 0h46v210h-46z" fill="#0b4da2" />
      <path d="M0 92h540v40H0z" fill="#0b4da2" />
      <path d="M401 0v210M433 0v210M0 98h540M0 126h540" stroke="#7db8f2" strokeWidth="1.5" opacity=".7" />
      {/* Etiqueta con el año */}
      <g className="tp-etiqueta">
        <path d="M404 112C360 84 330 82 292 92" fill="none" stroke="#061e54" strokeWidth="2.5" />
        <g transform="rotate(-5 170 105)">
          <path d="M52 50h212l42 34v42l-42 34H52a12 12 0 0 1-12-12V62a12 12 0 0 1 12-12Z" fill="#061e54" opacity=".22" transform="translate(4 6)" />
          <path d="M52 50h212l42 34v42l-42 34H52a12 12 0 0 1-12-12V62a12 12 0 0 1 12-12Z" fill="#fff" />
          <circle cx="282" cy="105" r="8" fill="#eab02c" stroke="#061e54" strokeWidth="2.5" />
          <text x="62" y="84" fontSize="15" fontWeight="700" fill="#0b4da2">Para ti, en diciembre</text>
          <text x="60" y="143" fontSize="64" fontWeight="800" letterSpacing="-2" fill="#061e54">{anio}</text>
        </g>
      </g>
      {/* Moño */}
      <g className="tp-mono">
        <path d="M410 120l-34 74 22-6 12 18 20-72z" fill="#083d82" />
        <path d="M424 120l34 74-22-6-12 18-20-72z" fill="#0b4da2" />
        <path d="M417 112C392 54 318 50 326 96c6 36 62 34 91 16Z" fill="#1d7ad6" />
        <path d="M417 112c25-58 99-62 91-16-6 36-62 34-91 16Z" fill="#1d7ad6" />
        <path d="M411 110c-22-30-60-38-62-16-1 18 36 22 62 16Zm12 0c22-30 60-38 62-16 1 18-36 22-62 16Z" fill="#083d82" />
        <rect x="399" y="94" width="36" height="36" rx="11" fill="#0b4da2" stroke="#7db8f2" strokeWidth="1.5" />
      </g>
    </svg>
  )
}
