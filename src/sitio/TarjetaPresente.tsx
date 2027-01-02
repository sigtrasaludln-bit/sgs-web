import { useEffect, useState, type CSSProperties } from 'react'
import { Link } from 'react-router'
import { MESES, MESES_LARGOS } from '../lib/formato'
import { claseBrillo } from './brilloClases'
import { SITIO } from './contenido'
import Envoltura from './Envoltura'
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
