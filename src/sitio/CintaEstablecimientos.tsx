import { useQuery } from '@tanstack/react-query'
import { establecimientosPublicos } from './publico'

/**
 * Dos cintas cruzadas con los nombres de los establecimientos de salud (dorada encima, azul debajo, en sentidos
 * opuestos): cruzan la pantalla de lado a lado sobre el borde de la portada, con los bordes difuminados. Los nombres salen del catálogo del sistema (Catálogos → Establecimientos, solo activos),
 * así que se actualiza sola. Se pausa al pasar el mouse y se queda quieta si el equipo pide menos movimiento.
 */
export default function CintaEstablecimientos({ nombres: dados, enLinea = false, quieto = false }: {
  /** Nombres ya preparados (si no, se piden al catálogo) */
  nombres?: string[]
  /** Dentro de una sección, con su propia altura (si no, montada sobre el borde de la sección anterior) */
  enLinea?: boolean
  /** Sin movimiento (el sitio pidió menos animación) */
  quieto?: boolean
}) {
  const catalogo = useQuery({ queryKey: ['publico-establecimientos'], queryFn: establecimientosPublicos, retry: false, staleTime: 3_600_000, enabled: !dados })
  const nombres = dados ?? catalogo.data ?? []
  if (nombres.length < 3) return null

  // Una vuelta completa: ~3,5 s por nombre, para que se lea con calma
  const duracion = `${Math.max(30, nombres.length * 3.5)}s`
  const tramo = (lista: string[], clave: string) => (
    <div key={clave} className="ce-pista" aria-hidden style={{ animationDuration: duracion }}>
      {[...lista, ...lista].map((n, i) => (
        <span key={i} className="ce-item">{n}<i aria-hidden>✦</i></span>
      ))}
    </div>
  )
  // La cinta azul va en orden inverso, para que no se lean los mismos nombres uno sobre otro
  const inverso = [...nombres].reverse()
  return (
    <div className={`ce-banda${enLinea ? ' ce-enlinea' : ''}${quieto ? ' ce-quieta' : ''}`}>
      <p className="sr-only">Establecimientos de salud de la DIRIS Lima Norte: {nombres.join(', ')}.</p>
      <div className="ce-cinta ce-azul">{tramo(inverso, 'a')}{tramo(inverso, 'b')}</div>
      <div className="ce-cinta ce-oro">{tramo(nombres, 'a')}{tramo(nombres, 'b')}</div>
    </div>
  )
}
