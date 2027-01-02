import type { CSSProperties } from 'react'
import { SITIO } from './contenido'
import Sello from './sello/Sello'
import './quienes-somos.css'

const d = (n: number) => ({ '--d': n }) as CSSProperties

/**
 * Presentación del sindicato: la frase, a quiénes representa y su registro.
 * La pieza central une los dos regímenes laborales con el abrazo del sello. Textos: contenido.ts → quienesSomos.
 */
export default function QuienesSomos() {
  const q = SITIO.quienesSomos
  const [antes, resaltado, despues] = q.frase
  return (
    <div className="qs">
      <p className="qs-ceja revela">Quiénes somos</p>
      <h2 className="revela" style={d(1)}>{antes} <mark>{resaltado}</mark> {despues}</h2>
      <p className="qs-texto revela" style={d(2)}>{q.texto}</p>

      <figure className="qs-union revela" style={d(3)}>
        <ul>
          {q.regimenes.map((r) => (
            <li key={r.nombre}><b>{r.nombre}</b><span>{r.ley}</span></li>
          ))}
        </ul>
        <span className="qs-sello" aria-hidden><Sello variante="mini" className="w-full" /></span>
        <figcaption>Dos regímenes, una sola voz</figcaption>
      </figure>

      {q.registro && (
        <a href="#documentos" className="qs-registro revela" style={d(4)}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 3l2.3 1.7 2.8-.1 .8 2.7 2.3 1.6-.9 2.7.9 2.7-2.3 1.6-.8 2.7-2.8-.1L12 20.2l-2.3-1.7-2.8.1-.8-2.7-2.3-1.6.9-2.7-.9-2.7 2.3-1.6.8-2.7 2.8.1z" /><path d="M8.7 11.7l2.3 2.3 4.3-4.5" /></svg>
          <span><b>{q.registro.titulo}</b><small>{q.registro.detalle}</small></span>
          <span className="qs-ver">Ver documentos <i className="flecha-mov" aria-hidden>→</i></span>
        </a>
      )}
    </div>
  )
}
