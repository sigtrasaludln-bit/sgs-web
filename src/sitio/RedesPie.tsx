import { TODAS_LAS_REDES } from './redes'

/**
 * Redes sociales al final de todas las páginas (pie).
 * Se muestran las cinco. Una red sin enlace en contenido.ts se ve igual, pero no se puede pulsar
 * (no lleva a la portada general de la red); al poner su enlace, se activa sola.
 */
export default function RedesPie() {
  return (
    <div className="redes-pie">
      <p className="redes-pie-texto">Síguenos en nuestras redes y entérate de todo</p>
      <ul className="redes-pie-lista">
        {TODAS_LAS_REDES.map((r) => {
          const icono = <svg viewBox="0 0 24 24" aria-hidden><path d={r.d} /></svg>
          return (
            <li key={r.nombre}>
              {r.href
                ? <a className={`red-pie ${r.clase}`} href={r.href} target="_blank" rel="noopener noreferrer" aria-label={`${r.nombre} de SIGTRASALUD Lima Norte (se abre en otra pestaña)`}>{icono}</a>
                : <span className={`red-pie red-pie-pronto ${r.clase}`} role="img" aria-label={`${r.nombre}: muy pronto`} title={`${r.nombre}: muy pronto`}>{icono}</span>}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
