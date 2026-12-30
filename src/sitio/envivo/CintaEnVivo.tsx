import { Link } from 'react-router'
/** Opción A: cinta de aviso arriba de todo el sitio público, solo si hay una transmisión en vivo o próxima. */
import { fechaTransmision, resolver, useReloj, useTransmisiones, type TransmisionesPublicas } from './datos'

/** `datos`: el panel la usa como vista previa con sus propios datos. */
export default function CintaEnVivo({ datos }: { datos?: TransmisionesPublicas }) {
  const q = useTransmisiones(!datos)
  const ahora = useReloj(30_000, q.data && !datos ? { ahora: q.data.ahora, recibido: q.dataUpdatedAt } : undefined)
  const { actual, cinta } = resolver(datos ?? q.data, ahora)
  if (!actual || !cinta) return null
  const vivo = actual.estado === 'EN_VIVO'
  return (
    <div className={`cinta-envivo print:hidden ${vivo ? 'vivo' : 'programada'}`} role="status">
      {vivo ? (
        <>
          <span className="punto-vivo" aria-hidden />
          <span className="min-w-0"><b>EN VIVO:</b> {actual.titulo}</span>
          <Link to="/#envivo" tabIndex={datos ? -1 : undefined}>Ver ahora <span aria-hidden>↓</span></Link>
        </>
      ) : (
        <>
          <span className="min-w-0"><span aria-hidden>📅 </span><b>{actual.titulo}</b> · {fechaTransmision(actual.inicio)}</span>
          <Link to="/#envivo" tabIndex={datos ? -1 : undefined}>Ver detalles <span aria-hidden>↓</span></Link>
        </>
      )}
    </div>
  )
}
