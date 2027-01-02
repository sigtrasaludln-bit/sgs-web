/*
 * Segundo aprobador de los gastos de la Secretaría General (permiso GASTOS_SG, V40).
 * La SG no puede aprobar lo suyo; sus gastos operativos los revisa el cargo con este permiso (por defecto la Sub Secretaría
 * General). Aquí solo aparecen los gastos que registró la SG: el permiso no da acceso al resto de Tesorería.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { api, mensajeDeError } from '../lib/api'
import { enSoles, fecha, fechaHora, hoyLima } from '../lib/formato'
import { quien, revision, verboRevision } from '../lib/quien'
import type { Movimiento } from '../lib/tipos'
import { useMensaje } from './Toasts'
import { Aviso, Boton, Cargando, Cifra, Dialogo, Insignia, Tarjeta } from './ui'
import VistaComprobante from './VistaComprobante'

/** Mes («2027-01») de una fecha y hora, en hora de Lima. */
const hoyLimaDe = (iso: string) => new Date(Date.parse(iso) - 5 * 3600_000).toISOString().slice(0, 7)

export default function RevisionGastosSG() {
  const qc = useQueryClient()
  const setMensaje = useMensaje()
  const [viendo, setViendo] = useState<Movimiento | null>(null)
  const [observando, setObservando] = useState<Movimiento | null>(null)
  const gastos = useQuery({ queryKey: ['movimientos', 'gastos-sg'], queryFn: () => api<Movimiento[]>('/api/tesoreria/movimientos/gastos-sg') })
  const refrescar = () => {
    qc.invalidateQueries({ queryKey: ['movimientos'] })
    qc.invalidateQueries({ queryKey: ['tesoreria-resumen'] })
  }
  const aprobar = useMutation({
    mutationFn: (m: Movimiento) => api<Movimiento>(`/api/tesoreria/movimientos/${m.id}/aprobar`, { method: 'PATCH' }),
    onSuccess: (m) => { setMensaje({ tipo: 'exito', texto: `Gasto #${m.id} de la Secretaría General aprobado.` }); refrescar() },
    onError: (e) => setMensaje({ tipo: 'error', texto: mensajeDeError(e) }),
  })

  const lista = gastos.data ?? []
  const porRevisar = lista.filter((m) => m.estado === 'REGISTRADO')
  const observados = lista.filter((m) => m.estado === 'OBSERVADO')
  const revisados = lista.filter((m) => m.estado === 'APROBADO' || m.estado === 'ANULADO')
  const mes = hoyLima().slice(0, 7)
  const revisadosMes = revisados.filter((m) => m.revisadoEn && hoyLimaDe(m.revisadoEn) === mes).length

  return (
    <section className="mb-8" aria-labelledby="gastos-sg">
      <h2 id="gastos-sg" className="mb-3 text-base font-semibold text-slate-900">Gastos de la Secretaría General</h2>
      <p className="-mt-2 mb-4 text-sm text-slate-500">Tu cargo revisa los gastos operativos que registra la SG, porque nadie aprueba lo que registró.</p>
      <div className="mb-4 grid gap-4 sm:grid-cols-3">
        <Cifra etiqueta="Por revisar" valor={gastos.data ? porRevisar.length : '…'} tono={porRevisar.length ? 'alerta' : 'neutro'}
          detalle={gastos.data ? enSoles(porRevisar.reduce((t, m) => t + Number(m.monto), 0)) : undefined} />
        <Cifra etiqueta="Observados" valor={gastos.data ? observados.length : '…'} detalle="Esperan la corrección de la SG" tono={observados.length ? 'mal' : 'neutro'} />
        <Cifra etiqueta="Revisados este mes" valor={gastos.data ? revisadosMes : '…'} tono="bien" />
      </div>

      <Tarjeta titulo="Por revisar">
        {gastos.isLoading && <Cargando />}
        {gastos.error && <Aviso>{mensajeDeError(gastos.error)}</Aviso>}
        {gastos.data && porRevisar.length === 0 && <p className="py-4 text-center text-sm text-slate-500">✓ No hay gastos de la Secretaría General por revisar.</p>}
        {porRevisar.length > 0 && (
          <ul className="-my-5 divide-y divide-slate-100">
            {porRevisar.map((m) => {
              const sinComprobante = m.tipo === 'EGRESO' && !m.tieneComprobante
              return (
                <li key={m.id} className="flex flex-wrap items-center gap-3 py-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2"><b className="font-medium text-slate-900">{m.descripcion || m.categoria}</b><Insignia valor={m.estado} /></div>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {fecha(m.fecha)} · {m.categoria}{m.numeroComprobante ? ` · N.° ${m.numeroComprobante}` : ''} · Registrado por {quien(m.registradoPorNombre, m.registradoPorCargo)} el {fechaHora(m.registradoEn)}
                    </p>
                    {m.observacion && <p className="mt-1 text-xs text-slate-400"><span className="font-medium">Corregido.</span> Observación anterior: {m.observacion}</p>}
                  </div>
                  <span className="tabular whitespace-nowrap font-semibold text-rose-700">− {enSoles(m.monto)}</span>
                  <div className="flex flex-wrap gap-1">
                    {m.tieneComprobante
                      ? <Boton variante="secundario" onClick={() => setViendo(m)}>📎 Ver comprobante</Boton>
                      : <span className="self-center text-xs text-red-600">Sin comprobante</span>}
                    <Boton variante="secundario" onClick={() => setObservando(m)}>Observar</Boton>
                    <span title={sinComprobante ? 'Falta el comprobante: obsérvalo para que la SG lo adjunte.' : undefined}>
                      <Boton disabled={sinComprobante} cargando={aprobar.isPending && aprobar.variables?.id === m.id} onClick={() => aprobar.mutate(m)}>Aprobar</Boton>
                    </span>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </Tarjeta>

      {revisados.length > 0 && (
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer text-slate-600">Revisados en los últimos 90 días ({revisados.length})</summary>
          <ul className="mt-2 divide-y divide-slate-100 rounded-lg ring-1 ring-slate-200">
            {revisados.map((m) => (
              <li key={m.id} className="flex flex-wrap items-center gap-2 px-3 py-2">
                <span className="min-w-0 flex-1">{fecha(m.fecha)} · {m.descripcion || m.categoria}</span>
                <Insignia valor={m.estado} />
                {revision(m) && <span className="text-xs text-slate-500">{verboRevision(m)}: {revision(m)}</span>}
                <span className="tabular whitespace-nowrap text-slate-700">{enSoles(m.monto)}</span>
              </li>
            ))}
          </ul>
        </details>
      )}

      <VistaComprobante movimiento={viendo} alCerrar={() => setViendo(null)} />
      <DialogoObservar m={observando} alCerrar={() => setObservando(null)} alGuardar={(m) => { setMensaje({ tipo: 'exito', texto: `Gasto #${m.id} observado: la SG verá el motivo.` }); refrescar() }} />
    </section>
  )
}

function DialogoObservar({ m, alCerrar, alGuardar }: { m: Movimiento | null; alCerrar: () => void; alGuardar: (m: Movimiento) => void }) {
  const [motivo, setMotivo] = useState('')
  const [error, setError] = useState<string | null>(null)
  const enviar = useMutation({
    mutationFn: () => api<Movimiento>(`/api/tesoreria/movimientos/${m?.id}/observar`, { method: 'PATCH', body: { motivo } }),
    onSuccess: (r) => { alGuardar(r); cerrar() },
    onError: (e) => setError(mensajeDeError(e)),
  })
  function cerrar() { setMotivo(''); setError(null); alCerrar() }
  return (
    <Dialogo abierto={m !== null} titulo="Observar gasto de la Secretaría General" alCerrar={cerrar}>
      {m && (
        <form onSubmit={(e) => { e.preventDefault(); enviar.mutate() }} className="space-y-4">
          <p className="text-sm text-slate-600">#{m.id} · {m.categoria} · {enSoles(m.monto)}. La SG verá la observación, lo corregirá y lo reenviará.</p>
          {error && <Aviso>{error}</Aviso>}
          <div>
            <label htmlFor="motivo-sg" className="mb-1 block text-sm font-medium text-slate-700">Motivo</label>
            <textarea id="motivo-sg" rows={3} maxLength={300} value={motivo} onChange={(e) => setMotivo(e.target.value)} autoFocus
              className="block w-full rounded-lg border-0 px-3 py-2 text-sm shadow-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-marca-600" />
          </div>
          <div className="flex justify-end gap-2">
            <Boton type="button" variante="secundario" onClick={cerrar}>Cancelar</Boton>
            <Boton type="submit" cargando={enviar.isPending} disabled={motivo.trim().length < 5}>Observar</Boton>
          </div>
        </form>
      )}
    </Dialogo>
  )
}
