/*
 * Avisos de Tesorería: lo que está pendiente, arriba de todo.
 * Solo aparece lo que aplica (si no hay nada pendiente, no se muestra nada).
 */
import { useQuery } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { api } from '../lib/api'
import { enSoles, hoyLima, MESES_LARGOS } from '../lib/formato'
import type { Conciliacion, Movimiento } from '../lib/tipos'

type Tono = 'azul' | 'rojo' | 'ambar'
const TONOS: Record<Tono, string> = {
  azul: 'bg-blue-50 text-blue-900 ring-blue-200 [&_.ic]:bg-blue-700',
  rojo: 'bg-red-50 text-red-900 ring-red-200 [&_.ic]:bg-red-600',
  ambar: 'bg-amber-50 text-amber-900 ring-amber-200 [&_.ic]:bg-amber-500',
}

function Aviso({ tono, titulo, children }: { tono: Tono; titulo: string; children?: ReactNode }) {
  return (
    <div className={`flex items-start gap-2.5 rounded-xl px-3.5 py-3 text-sm ring-1 ${TONOS[tono]}`}>
      <span className="ic grid size-6 flex-none place-items-center rounded-lg text-xs font-extrabold text-white" aria-hidden>!</span>
      <div className="min-w-0"><b className="block font-semibold">{titulo}</b>{children}</div>
    </div>
  )
}

const enlace = 'font-semibold underline underline-offset-2'

export default function AvisosTesoreria({ pendientes, revisa, faltaSaldoInicial, verConciliacion, puedeRegistrar, alRevisar, alDefinirSaldo, alRegistrar }: {
  /** Movimientos por revisar (REGISTRADO) */
  pendientes: Movimiento[]
  /** Quien revisa (TESORERIA:APROBAR) ve el aviso para revisar; Economía ve los egresos sin comprobante */
  revisa: boolean
  faltaSaldoInicial: boolean
  verConciliacion: boolean
  puedeRegistrar: boolean
  alRevisar: () => void
  alDefinirSaldo: (() => void) | null
  alRegistrar: () => void
}) {
  // Conciliación del mes anterior (el depósito DIRIS de un mes llega al siguiente)
  const hoy = hoyLima()
  const [a, m] = [Number(hoy.slice(0, 4)), Number(hoy.slice(5, 7))]
  const anio = m === 1 ? a - 1 : a
  const mes = m === 1 ? 12 : m - 1
  const conc = useQuery({
    queryKey: ['conciliacion', anio, mes],
    queryFn: () => api<Conciliacion>(`/api/tesoreria/conciliacion/${anio}/${mes}`),
    enabled: verConciliacion,
  })

  const porRevisar = pendientes.filter((p) => !p.propio)
  const sinComprobante = pendientes.filter((p) => p.tipo === 'EGRESO' && !p.tieneComprobante)
  const c = conc.data
  const avisos: ReactNode[] = []

  if (revisa && porRevisar.length) {
    avisos.push(
      <Aviso key="rev" tono="azul" titulo={`${porRevisar.length} ${porRevisar.length === 1 ? 'movimiento' : 'movimientos'} por revisar · ${enSoles(porRevisar.reduce((s, p) => s + p.monto, 0))}`}>
        <button type="button" className={enlace} onClick={alRevisar}>Revisar ahora</button>
      </Aviso>,
    )
  }
  if (sinComprobante.length) {
    const uno = sinComprobante[0]
    avisos.push(
      <Aviso key="comp" tono="rojo" titulo={`${sinComprobante.length} ${sinComprobante.length === 1 ? 'egreso' : 'egresos'} sin comprobante`}>
        {sinComprobante.length === 1 ? `${uno.categoria} · ${enSoles(uno.monto)}. ` : ''}No se puede aprobar hasta adjuntarlo.
      </Aviso>,
    )
  }
  if (c && c.situacion !== 'CUADRA' && c.esperado > 0) {
    avisos.push(
      <Aviso key="diris" tono="ambar" titulo={c.situacion === 'SIN_DEPOSITO' ? `${MESES_LARGOS[mes - 1]} sin depósito DIRIS` : `El depósito DIRIS de ${MESES_LARGOS[mes - 1]} no cuadra`}>
        {c.situacion === 'SIN_DEPOSITO' ? `Se esperan ${enSoles(c.esperado)}. ` : `Diferencia: ${enSoles(c.diferencia)}. `}
        {puedeRegistrar && c.situacion === 'SIN_DEPOSITO' && <button type="button" className={enlace} onClick={alRegistrar}>Registrar depósito</button>}
      </Aviso>,
    )
  }
  if (faltaSaldoInicial) {
    avisos.push(
      <Aviso key="saldo" tono="ambar" titulo="Falta el saldo inicial">
        Sin él, el saldo no cuadra con el banco.{' '}
        {alDefinirSaldo && <button type="button" className={enlace} onClick={alDefinirSaldo}>Definir</button>}
      </Aviso>,
    )
  }

  if (!avisos.length) return null
  return <div className="mb-5 grid gap-2.5 sm:grid-cols-2 xl:grid-cols-4" role="region" aria-label="Pendientes de Tesorería">{avisos}</div>
}
