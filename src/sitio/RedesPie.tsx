import type { CSSProperties } from 'react'
import { TODAS_LAS_REDES } from './redes'

/**
 * Redes sociales al final de todas las páginas (pie), con las animaciones de «Nuestra historia»:
 * flotan, un brillo las cruza, un aro late con el color de cada red y, al pasar el mouse, suben,
 * toman su color, el ícono se sacude y aparece su nombre.
 * Una red sin enlace en contenido.ts se ve igual, pero no se puede pulsar; al poner su enlace, se activa sola.
 */
export default function RedesPie() {
  return (
    <div className="redes-pie">
      <p className="redes-pie-texto">Síguenos en nuestras redes y entérate de todo</p>
      <ul className="redes-pie-lista">
        {TODAS_LAS_REDES.map((r, i) => {
          const contenido = <><svg viewBox="0 0 24 24" aria-hidden><path d={r.d} /></svg><span>{r.href ? r.nombre : `${r.nombre} · muy pronto`}</span></>
          return (
            <li key={r.nombre} style={{ '--i': i } as CSSProperties}>
              {r.href
                ? <a className={`red-pie ${r.clase}`} href={r.href} target="_blank" rel="noopener noreferrer" aria-label={`${r.nombre} de SIGTRASALUD Lima Norte (se abre en otra pestaña)`}>{contenido}</a>
                : <span className={`red-pie red-pie-pronto ${r.clase}`} role="img" aria-label={`${r.nombre}: muy pronto`}>{contenido}</span>}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
