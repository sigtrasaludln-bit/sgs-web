import { REDES, SOLO_WHATSAPP } from './redes'

/**
 * Redes sociales al final de todas las páginas (pie). Solo aparecen las que tienen enlace en contenido.ts;
 * mientras no haya ninguna, el bloque no se muestra.
 */
export default function RedesPie() {
  if (!REDES.length) return null
  return (
    <div className="redes-pie">
      <p className="redes-pie-texto">{SOLO_WHATSAPP ? 'Escríbenos por WhatsApp y entérate de todo' : 'Síguenos en nuestras redes y entérate de todo'}</p>
      <ul className="redes-pie-lista">
        {REDES.map((r) => (
          <li key={r.nombre}>
            <a className={`red-pie ${r.clase}`} href={r.href} target="_blank" rel="noopener noreferrer" aria-label={`${r.nombre} de SIGTRASALUD Lima Norte (se abre en otra pestaña)`}>
              <svg viewBox="0 0 24 24" aria-hidden><path d={r.d} /></svg>
            </a>
          </li>
        ))}
      </ul>
    </div>
  )
}
