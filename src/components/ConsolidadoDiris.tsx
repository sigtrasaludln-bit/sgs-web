import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { Aviso, Boton, Cargando, Dialogo, Tarjeta } from './ui'
import { useMensaje } from './Toasts'
import { api, mensajeDeError } from '../lib/api'
import { useAuth } from '../lib/auth'
import { anioActual, enSoles, fechaHora, MESES_LARGOS } from '../lib/formato'

type MesConsolidado = {
  mes: number; afiliados: number | null; montoNombrados: number | null; montoCas: number | null; observacion: string | null
  actualizadoPor: string | null; actualizadoEn: string | null; cambios: number; cerrado: boolean
  aportesRegistrados: number; esperadoNombrados: number; esperadoCas: number
  tesoreriaNombrados: number; tesoreriaCas: number; tesoreriaSinRegimen: number
}
type Consolidado = { anio: number; meses: MesConsolidado[] }
type Cambio = { id: number; fecha: string; usuario: string | null; antes: string | null; despues: string; motivo: string | null }
type Datos = { afiliados: number | null; nombrados: number | null; cas: number | null; observacion: string | null }

const MES_CORTO = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Set', 'Oct', 'Nov', 'Dic']
const r2 = (n: number) => Math.round(n * 100) / 100
const tieneDatos = (m: MesConsolidado) => m.afiliados !== null || m.montoNombrados !== null || m.montoCas !== null
const totalDiris = (m: MesConsolidado) => (m.montoNombrados === null && m.montoCas === null ? null : r2((m.montoNombrados ?? 0) + (m.montoCas ?? 0)))

/**
 * Consolidado de aportaciones DIRIS por año (el cuadro de la Secretaría General): afiliados y lo que pagó la DIRIS
 * por nombrados y por CAS. La SG lo edita mes por mes (con motivo si corrige un dato); al lado se ve lo registrado
 * en Tesorería y lo esperado por los aportes, para ubicar dónde está la diferencia.
 */
export default function ConsolidadoDiris() {
  const { tiene } = useAuth()
  const puedeEditar = tiene('CIERRE_MENSUAL:EDITAR')
  const anios = useQuery({ queryKey: ['consolidado-anios'], queryFn: () => api<number[]>('/api/consolidado/anios') })
  const [anio, setAnio] = useState(anioActual())
  const datos = useQuery({ queryKey: ['consolidado', anio], queryFn: () => api<Consolidado>(`/api/consolidado/${anio}`) })
  const [editando, setEditando] = useState<MesConsolidado | null>(null)
  const [historial, setHistorial] = useState<number | null>(null)

  const lista = Array.from(new Set([...(anios.data ?? []), anioActual()])).sort((a, b) => b - a)
  const meses = datos.data?.meses ?? []
  const conDatos = meses.filter(tieneDatos)
  const suma = (f: (m: MesConsolidado) => number | null) => r2(meses.reduce((s, m) => s + (f(m) ?? 0), 0))
  const tot = {
    nombrados: suma((m) => m.montoNombrados), cas: suma((m) => m.montoCas), diris: suma(totalDiris),
    tesoreria: suma((m) => m.tesoreriaNombrados + m.tesoreriaCas + m.tesoreriaSinRegimen),
    esperado: suma((m) => (tieneDatos(m) || m.aportesRegistrados ? m.esperadoNombrados + m.esperadoCas : 0)),
  }

  return (
    <Tarjeta titulo="Consolidado de aportaciones DIRIS"
      accion={
        <div role="tablist" aria-label="Año" className="flex flex-wrap gap-1">
          {lista.map((a) => (
            <button key={a} type="button" role="tab" aria-selected={a === anio} onClick={() => setAnio(a)}
              className={`rounded-lg px-3 py-1 text-sm font-semibold ${a === anio ? 'bg-marca-700 text-white' : 'text-slate-600 ring-1 ring-inset ring-slate-200 hover:bg-slate-50'}`}>{a}</button>
          ))}
        </div>
      }>
      <p className="mb-4 text-sm text-slate-600">
        Lo que reporta y paga la DIRIS cada mes, separado en nombrados (DL 276) y CAS (DL 1057).
        {puedeEditar ? ' Pulsa un mes para ingresar o corregir sus datos; cada corrección queda en el historial con su motivo.' : ' Lo ingresa la Secretaría General.'}
        {' '}Las columnas de la derecha comparan con lo registrado en Tesorería y con lo esperado según los aportes.
      </p>
      {datos.isPending ? <Cargando /> : datos.isError ? <Aviso>{mensajeDeError(datos.error)}</Aviso> : (
        <>
          <div className="-mx-5 overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="text-xs uppercase tracking-wide text-slate-500">
                <tr className="text-right">
                  <th className="px-5 py-2 text-left">Mes</th>
                  <th className="px-2 py-2">Afiliados</th>
                  <th className="px-2 py-2"><span className="rounded bg-sky-100 px-1.5 py-0.5 text-sky-800">Nombrado</span></th>
                  <th className="px-2 py-2"><span className="rounded bg-lime-100 px-1.5 py-0.5 text-lime-800">CAS</span></th>
                  <th className="px-2 py-2">Total DIRIS</th>
                  <th className="px-2 py-2">En Tesorería</th>
                  <th className="px-2 py-2">Según aportes</th>
                  <th className="px-5 py-2"><span className="sr-only">Acciones</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {meses.map((m) => {
                  const total = totalDiris(m)
                  const tes = r2(m.tesoreriaNombrados + m.tesoreriaCas + m.tesoreriaSinRegimen)
                  const esp = r2(m.esperadoNombrados + m.esperadoCas)
                  const vacio = !tieneDatos(m) && !tes && !m.aportesRegistrados
                  const editable = puedeEditar && !m.cerrado
                  return (
                    <tr key={m.mes} className={vacio ? 'text-slate-400' : ''}>
                      <td className="whitespace-nowrap px-5 py-2.5 font-medium text-slate-800">
                        {MES_CORTO[m.mes - 1]}-{String(anio).slice(2)}
                        {m.cerrado && <span className="ml-1.5 text-xs" title="Mes cerrado">🔒</span>}
                        {m.observacion && <span className="block max-w-48 truncate text-xs font-normal text-slate-500" title={m.observacion}>{m.observacion}</span>}
                      </td>
                      <td className="tabular px-2 py-2.5 text-right font-semibold">{m.afiliados ?? '—'}</td>
                      <td className="tabular px-2 py-2.5 text-right">{m.montoNombrados === null ? '—' : enSoles(m.montoNombrados)}</td>
                      <td className="tabular px-2 py-2.5 text-right">{m.montoCas === null ? '—' : enSoles(m.montoCas)}</td>
                      <td className="tabular px-2 py-2.5 text-right font-semibold text-slate-900">{total === null ? '—' : enSoles(total)}</td>
                      <td className="tabular px-2 py-2.5 text-right"><Comparado valor={tes} contra={total} vacio="Sin depósito" /></td>
                      <td className="tabular px-2 py-2.5 text-right"><Comparado valor={m.aportesRegistrados ? esp : null} contra={total} vacio="Sin aportes" /></td>
                      <td className="whitespace-nowrap px-5 py-2.5 text-right">
                        {editable && <Boton variante="fantasma" onClick={() => setEditando(m)}>{tieneDatos(m) ? 'Editar' : 'Ingresar'}</Boton>}
                        {m.cambios > 1 && (
                          <button type="button" onClick={() => setHistorial(m.mes)} className="ml-1 text-xs font-medium text-marca-700 hover:underline">
                            {m.cambios - 1} {m.cambios === 2 ? 'corrección' : 'correcciones'}
                          </button>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
              <tfoot className="border-t-2 border-slate-200 font-semibold text-slate-900">
                <tr className="text-right">
                  <td className="px-5 py-2.5 text-left">Total {anio}</td>
                  <td className="px-2 py-2.5 text-xs font-normal text-slate-500">{conDatos.length} {conDatos.length === 1 ? 'mes' : 'meses'}</td>
                  <td className="tabular px-2 py-2.5">{enSoles(tot.nombrados)}</td>
                  <td className="tabular px-2 py-2.5">{enSoles(tot.cas)}</td>
                  <td className="tabular px-2 py-2.5">{enSoles(tot.diris)}</td>
                  <td className="tabular px-2 py-2.5"><Comparado valor={tot.tesoreria} contra={tot.diris || null} vacio="—" /></td>
                  <td className="tabular px-2 py-2.5"><Comparado valor={tot.esperado || null} contra={tot.diris || null} vacio="—" /></td>
                  <td className="px-5 py-2.5" />
                </tr>
              </tfoot>
            </table>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
            <span><b className="text-emerald-700">✓</b> igual al consolidado</span>
            <span><b className="text-red-700">−</b> menos que el consolidado</span>
            <span><b className="text-amber-700">+</b> más que el consolidado</span>
            <button type="button" className="ml-auto font-medium text-marca-700 hover:underline" onClick={() => exportar(anio, meses)}>Descargar en Excel (CSV)</button>
          </div>
        </>
      )}

      <Dialogo abierto={!!editando} titulo={editando ? `${MESES_LARGOS[editando.mes - 1]} ${anio}` : ''} alCerrar={() => setEditando(null)}>
        {editando && <EditarMes anio={anio} m={editando} alTerminar={() => setEditando(null)} />}
      </Dialogo>
      <Dialogo abierto={historial !== null} titulo={historial ? `Historial de ${MESES_LARGOS[historial - 1]} ${anio}` : ''} alCerrar={() => setHistorial(null)}>
        {historial && <Historial anio={anio} mes={historial} />}
      </Dialogo>
    </Tarjeta>
  )
}

/** Valor comparado con el consolidado: verde si es igual, rojo si falta, ámbar si sobra. */
function Comparado({ valor, contra, vacio }: { valor: number | null; contra: number | null; vacio: string }) {
  if (valor === null || (valor === 0 && contra === null)) return <span className="text-xs text-slate-400">{vacio}</span>
  if (contra === null) return <span className="text-slate-600">{enSoles(valor)}</span>
  const dif = r2(valor - contra)
  if (dif === 0) return <span className="text-emerald-700">✓ {enSoles(valor)}</span>
  return (
    <span className={dif < 0 ? 'text-red-700' : 'text-amber-700'}>
      {enSoles(valor)}
      <span className="block text-xs">{dif < 0 ? '−' : '+'}{enSoles(Math.abs(dif))}</span>
    </span>
  )
}

function EditarMes({ anio, m, alTerminar }: { anio: number; m: MesConsolidado; alTerminar: () => void }) {
  const qc = useQueryClient()
  const setMensaje = useMensaje()
  const txt = (n: number | null) => (n === null ? '' : String(n))
  const [afiliados, setAfiliados] = useState(txt(m.afiliados))
  const [nombrados, setNombrados] = useState(txt(m.montoNombrados))
  const [cas, setCas] = useState(txt(m.montoCas))
  const [observacion, setObservacion] = useState(m.observacion ?? '')
  const [motivo, setMotivo] = useState('')
  const [error, setError] = useState<string | null>(null)

  const num = (s: string) => (s.trim() === '' ? null : Number(s.replace(',', '.')))
  const nAf = num(afiliados), nNo = num(nombrados), nCas = num(cas)
  const invalido = [nAf, nNo, nCas].some((n) => n !== null && (Number.isNaN(n) || n < 0)) || (nAf !== null && !Number.isInteger(nAf))
    || [nNo, nCas].some((n) => n !== null && Math.round(n * 100) !== n * 100)
  // Corregir un dato ya ingresado pide motivo (queda en el historial)
  const corrige = tieneDatos(m) && (nAf !== m.afiliados || nNo !== m.montoNombrados || nCas !== m.montoCas)
  const total = nNo === null && nCas === null ? null : r2((nNo ?? 0) + (nCas ?? 0))
  const tes = { no: m.tesoreriaNombrados, cas: m.tesoreriaCas }

  const guardar = useMutation({
    mutationFn: () => api<Consolidado>(`/api/consolidado/${anio}/${m.mes}`, {
      method: 'PUT',
      body: { afiliados: nAf, montoNombrados: nNo, montoCas: nCas, observacion: observacion.trim() || null, motivo: motivo.trim() || null },
    }),
    onSuccess: (r) => {
      qc.setQueryData(['consolidado', anio], r)
      qc.invalidateQueries({ queryKey: ['consolidado-anios'] })
      setMensaje({ tipo: 'exito', texto: `${MESES_LARGOS[m.mes - 1]} ${anio} guardado en el consolidado.` })
      alTerminar()
    },
    onError: (e) => setError(mensajeDeError(e)),
  })

  function enviar(e: FormEvent) {
    e.preventDefault()
    setError(null)
    if (invalido) { setError('Revisa los números: afiliados entero y montos con hasta 2 decimales, sin negativos.'); return }
    if (corrige && motivo.trim().length < 5) { setError('Indica el motivo de la corrección.'); return }
    guardar.mutate()
  }

  const campo = 'tabular w-full rounded-lg border-0 px-3 py-2 text-right text-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-marca-600'
  const etiqueta = 'block text-xs font-semibold uppercase tracking-wide text-slate-500'
  return (
    <form onSubmit={enviar} className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="space-y-1"><span className={etiqueta}>Afiliados</span>
          <input className={campo} inputMode="numeric" value={afiliados} onChange={(e) => setAfiliados(e.target.value.replace(/\D/g, ''))} placeholder="152" autoFocus />
        </label>
        <label className="space-y-1"><span className={etiqueta}>Nombrado (S/)</span>
          <input className={campo} inputMode="decimal" value={nombrados} onChange={(e) => setNombrados(e.target.value.replace(/[^\d.,]/g, ''))} placeholder="702.00" />
        </label>
        <label className="space-y-1"><span className={etiqueta}>CAS (S/)</span>
          <input className={campo} inputMode="decimal" value={cas} onChange={(e) => setCas(e.target.value.replace(/[^\d.,]/g, ''))} placeholder="904.00" />
        </label>
      </div>
      <p className="flex justify-between rounded-lg bg-amber-50 px-3 py-2 text-sm ring-1 ring-amber-200">
        <span className="font-medium text-amber-900">Aporte total del mes</span>
        <b className="tabular text-amber-900">{total === null ? '—' : enSoles(total)}</b>
      </p>
      {(tes.no > 0 || tes.cas > 0) && (
        <p className="text-xs text-slate-500">
          En Tesorería hay registrado: nombrado {enSoles(tes.no)} · CAS {enSoles(tes.cas)}.{' '}
          <button type="button" className="font-medium text-marca-700 hover:underline" onClick={() => { setNombrados(String(tes.no)); setCas(String(tes.cas)) }}>Usar estos montos</button>
        </p>
      )}
      <label className="block space-y-1"><span className={etiqueta}>Observación (opcional, se ve en el cuadro)</span>
        <input className="w-full rounded-lg border-0 px-3 py-2 text-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-marca-600" maxLength={300}
          value={observacion} onChange={(e) => setObservacion(e.target.value)} placeholder="Ej.: incluye regularización de marzo" />
      </label>
      {corrige && (
        <label className="block space-y-1"><span className={etiqueta}>Motivo de la corrección (obligatorio)</span>
          <textarea rows={2} maxLength={300} value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Ej.: según la boleta de depósito de la DIRIS del 15/10"
            className="block w-full rounded-lg border-0 px-3 py-2 text-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-marca-600" />
          <span className="block text-xs text-slate-500">Queda en el historial del mes con tu nombre, la fecha, el dato anterior y el nuevo.</span>
        </label>
      )}
      {error && <Aviso>{error}</Aviso>}
      <div className="flex justify-end gap-2">
        <Boton type="button" variante="secundario" onClick={alTerminar}>Cancelar</Boton>
        <Boton type="submit" cargando={guardar.isPending}>Guardar</Boton>
      </div>
    </form>
  )
}

function Historial({ anio, mes }: { anio: number; mes: number }) {
  const h = useQuery({ queryKey: ['consolidado-historial', anio, mes], queryFn: () => api<Cambio[]>(`/api/consolidado/${anio}/${mes}/historial`) })
  if (h.isPending) return <Cargando />
  if (h.isError) return <Aviso>{mensajeDeError(h.error)}</Aviso>
  const leer = (s: string | null): Datos | null => (s ? JSON.parse(s) as Datos : null)
  const linea = (d: Datos | null) => d
    ? `${d.afiliados ?? '—'} afiliados · Nombrado ${d.nombrados === null ? '—' : enSoles(d.nombrados)} · CAS ${d.cas === null ? '—' : enSoles(d.cas)}`
    : 'Sin datos'
  return (
    <ol className="space-y-3">
      {h.data.map((c) => (
        <li key={c.id} className="rounded-lg bg-slate-50 p-3 text-sm ring-1 ring-slate-200">
          <p className="text-xs text-slate-500">{fechaHora(c.fecha)}{c.usuario ? ` · ${c.usuario}` : ''}</p>
          {c.antes && <p className="text-slate-500 line-through">{linea(leer(c.antes))}</p>}
          <p className="font-medium text-slate-900">{linea(leer(c.despues))}</p>
          {c.motivo && <p className="mt-1 text-slate-700">Motivo: {c.motivo}</p>}
        </li>
      ))}
    </ol>
  )
}

/** Descarga el cuadro del año como CSV (se abre en Excel). */
function exportar(anio: number, meses: MesConsolidado[]) {
  const filas = [['Mes', 'Afiliados', 'Nombrado', 'CAS', 'Aporte total', 'En Tesorería', 'Según aportes', 'Observación']]
  for (const m of meses) {
    const total = totalDiris(m)
    filas.push([`${MES_CORTO[m.mes - 1]}-${String(anio).slice(2)}`, m.afiliados?.toString() ?? '', m.montoNombrados?.toFixed(2) ?? '', m.montoCas?.toFixed(2) ?? '',
      total?.toFixed(2) ?? '', r2(m.tesoreriaNombrados + m.tesoreriaCas + m.tesoreriaSinRegimen).toFixed(2),
      m.aportesRegistrados ? r2(m.esperadoNombrados + m.esperadoCas).toFixed(2) : '', m.observacion ?? ''])
  }
  const csv = '\uFEFF' + filas.map((f) => f.map((c) => `"${c.replace(/"/g, '""')}"`).join(';')).join('\r\n')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  a.download = `consolidado-diris-${anio}.csv`
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
