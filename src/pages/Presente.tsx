import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { FiltroLista } from '../components/FiltroLista'
import { useToast } from '../components/Toasts'
import { Aviso, Boton, Cargando, Cifra, Dialogo, Encabezado, Insignia, Selector, Tarjeta, Vacio } from '../components/ui'
import { api, descargar, mensajeDeError } from '../lib/api'
import { useAuth } from '../lib/auth'
import { anioActual, documento, enSoles, fecha, fechaHora, MESES } from '../lib/formato'
import type { EstadoPresente, MesPresente, Presente as FilaPresente, ResumenPresente } from '../lib/tipos'

type Filtro = EstadoPresente | 'TODOS' | 'POR_ENTREGAR' | 'ENTREGADOS'
const FILTROS: { valor: Filtro; texto: string }[] = [
  { valor: 'TODOS', texto: 'Todos' },
  { valor: 'ACREDITA', texto: 'Acreditan' },
  { valor: 'DEBE', texto: 'Deben' },
  { valor: 'NO_RECIBE', texto: 'No reciben' },
  { valor: 'POR_ENTREGAR', texto: 'Por entregar' },
  { valor: 'ENTREGADOS', texto: 'Entregados' },
]

function pasaFiltro(p: FilaPresente, f: Filtro): boolean {
  if (f === 'TODOS') return true
  if (f === 'POR_ENTREGAR') return p.estado === 'ACREDITA' && !p.entrega
  if (f === 'ENTREGADOS') return !!p.entrega
  return p.estado === f
}

const CELDA: Record<MesPresente['situacion'], string> = {
  CUMPLIDO: 'bg-emerald-50 text-emerald-800',
  EXONERADO: 'bg-sky-50 text-sky-800',
  PENDIENTE: 'bg-amber-100 text-amber-900',
  SIN_REGISTRO: 'bg-red-50 text-red-700',
}

function textoCelda(m: MesPresente): string {
  if (m.situacion === 'EXONERADO') return 'EXO'
  if (m.situacion === 'SIN_REGISTRO') return '—'
  return m.codigo ?? ''
}

export default function Presente() {
  const { tiene } = useAuth()
  const [anio, setAnio] = useState(anioActual())
  const [filtro, setFiltro] = useState<Filtro>('TODOS')
  const [eessSel, setEessSel] = useState<string[]>([])
  const [entregar, setEntregar] = useState<FilaPresente | null>(null)
  const [anular, setAnular] = useState<FilaPresente | null>(null)
  const puedeEntregar = tiene('PRESENTE_ENTREGA:EDITAR')
  const [texto, setTexto] = useState('')
  const [exonerar, setExonerar] = useState<FilaPresente | null>(null)
  const [descargando, setDescargando] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const resumen = useQuery({ queryKey: ['presente-resumen', anio], queryFn: () => api<ResumenPresente>(`/api/presente/${anio}/resumen`) })
  const lista = useQuery({ queryKey: ['presente-lista', anio], queryFn: () => api<FilaPresente[]>(`/api/presente/${anio}`) })

  const opcionesEess = useMemo(() => {
    const conteo = new Map<string, number>()
    for (const p of lista.data ?? []) conteo.set(p.establecimiento, (conteo.get(p.establecimiento) ?? 0) + 1)
    return [...conteo.entries()].map(([nombre, cantidad]) => ({ valor: nombre, texto: nombre, cantidad })).sort((a, b) => a.texto.localeCompare(b.texto, 'es'))
  }, [lista.data])

  const filas = useMemo(() => {
    const t = texto.trim().toUpperCase()
    const eess = new Set(eessSel)
    return (lista.data ?? []).filter(
      (p) => pasaFiltro(p, filtro) && (eess.size === 0 || eess.has(p.establecimiento))
        && (!t || p.dni.includes(t) || p.nombreCompleto.includes(t) || p.establecimiento.includes(t)),
    )
  }, [lista.data, filtro, texto, eessSel])

  async function bajarExcel() {
    setError(null)
    setDescargando(true)
    try {
      const sufijo = filtro === 'TODOS' ? '' : `?estado=${filtro}`
      await descargar(`/api/exportar/presente/${anio}${sufijo}`, `presente_navideno_${anio}.xlsx`)
    } catch (e) {
      setError(mensajeDeError(e))
    } finally {
      setDescargando(false)
    }
  }

  const r = resumen.data
  const meses = r ? Array.from({ length: r.mesFin - r.mesInicio + 1 }, (_, i) => r.mesInicio + i) : []

  return (
    <>
      <Encabezado
        titulo="Presente Navideño"
        descripcion="Para acreditar, todos los meses del período deben estar cumplidos o exonerados. Cada mes pendiente o sin registro suma S/ 2.30."
        acciones={
          <>
            <Selector aria-label="Año" value={anio} onChange={(e) => setAnio(Number(e.target.value))}>
              {[anioActual(), anioActual() - 1, anioActual() - 2].map((a) => <option key={a} value={a}>{a}</option>)}
            </Selector>
            <Link to={`/panel/presente/firmas?anio=${anio}${eessSel.length ? `&eess=${encodeURIComponent(eessSel.join('|'))}` : ''}`}
              className="inline-flex items-center rounded-lg bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-sm ring-1 ring-inset ring-slate-300 hover:bg-slate-50">
              Lista de firmas
            </Link>
            {tiene('EXPORTAR_REPORTES:VER') && (
              <Boton variante="secundario" onClick={bajarExcel} cargando={descargando}>Descargar Excel</Boton>
            )}
          </>
        }
      />

      {error && <div className="mb-4"><Aviso>{error}</Aviso></div>}
      {resumen.error && <div className="mb-4"><Aviso>{mensajeDeError(resumen.error)}</Aviso></div>}

      {r && (
        <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Cifra etiqueta="Afiliados" valor={r.afiliados} detalle={`Período ${MESES[r.mesInicio - 1]}–${MESES[r.mesFin - 1]}`} />
          <Cifra etiqueta="Acreditan" valor={r.acreditan} tono="bien" />
          <Cifra etiqueta="Deben" valor={r.deben} tono={r.deben ? 'alerta' : 'neutro'} detalle={r.noReciben ? `${r.noReciben} no reciben (desafiliados)` : undefined} />
          <Cifra etiqueta="Entregados" valor={`${r.entregados} / ${r.entregados + r.porEntregar}`} tono={r.porEntregar ? 'neutro' : 'bien'}
            detalle={`Faltan recoger ${r.porEntregar} · Por regularizar ${enSoles(r.deudaTotal)}`} />
        </div>
      )}

      <Tarjeta
        titulo={
          <div role="tablist" aria-label="Filtrar por estado" className="flex flex-wrap gap-1">
            {FILTROS.map((f) => (
              <button
                key={f.valor}
                role="tab"
                aria-selected={filtro === f.valor}
                onClick={() => setFiltro(f.valor)}
                className={`rounded-md px-3 py-1.5 text-sm font-medium ${filtro === f.valor ? 'bg-marca-700 text-white' : 'text-slate-600 hover:bg-slate-100'}`}
              >
                {f.texto}
              </button>
            ))}
          </div>
        }
        accion={
          <div className="flex flex-wrap items-center gap-2">
          <FiltroLista etiqueta="EESS" todos="Todos los EESS" opciones={opcionesEess} seleccion={eessSel} alCambiar={setEessSel} />
          <input
            type="search"
            placeholder="Buscar documento, nombre o EESS"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            aria-label="Buscar"
            className="w-56 rounded-lg border-0 px-3 py-2 text-sm shadow-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-marca-600"
          />
          </div>
        }
      >
        {lista.isLoading && <Cargando />}
        {lista.error && <Aviso>{mensajeDeError(lista.error)}</Aviso>}
        {lista.data && filas.length === 0 && <Vacio>No hay afiliados con ese filtro.</Vacio>}
        {filas.length > 0 && (
          <div className="-mx-5 overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="text-left text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-2">Afiliado</th>
                  <th className="px-2 py-2">Estado</th>
                  <th className="px-2 py-2 text-right">Deuda</th>
                  {meses.map((m) => <th key={m} className="px-1 py-2 text-center">{MESES[m - 1]}</th>)}
                  <th className="px-2 py-2">Entrega</th>
                  <th className="px-5 py-2"><span className="sr-only">Acciones</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filas.map((p) => (
                  <tr key={p.afiliadoId} className="hover:bg-slate-50/60">
                    <td className="px-5 py-2">
                      <span className="block font-medium text-slate-800">{p.nombreCompleto}</span>
                      <span className="block text-xs text-slate-500">{documento(p.dni)} · {p.establecimiento}</span>
                    </td>
                    <td className="px-2 py-2"><Insignia valor={p.estado} /></td>
                    <td className="tabular px-2 py-2 text-right">{p.deuda > 0 ? enSoles(p.deuda) : '—'}</td>
                    {p.meses.map((m) => (
                      <td key={m.mes} className="px-0.5 py-2 text-center">
                        <span title={m.situacion} className={`tabular inline-block min-w-10 rounded px-1 py-0.5 text-xs font-medium ${CELDA[m.situacion]}`}>
                          {textoCelda(m)}
                        </span>
                      </td>
                    ))}
                    <td className="whitespace-nowrap px-2 py-2 text-xs">
                      {p.entrega ? (
                        <span className="text-emerald-700" title={`${fechaHora(p.entrega.fecha)}${p.entrega.entregadoPor ? ` · registró ${p.entrega.entregadoPor}` : ''}`}>
                          ✓ {fecha(p.entrega.fecha.slice(0, 10))}{p.entrega.recibidoPor ? ` · recogió ${p.entrega.recibidoPor}` : ''}
                        </span>
                      ) : p.estado === 'ACREDITA' ? <span className="text-slate-400">Pendiente</span> : null}
                    </td>
                    <td className="whitespace-nowrap px-5 py-2 text-right">
                      {puedeEntregar && p.estado === 'ACREDITA' && !p.entrega && <Boton variante="fantasma" onClick={() => setEntregar(p)}>Entregar</Boton>}
                      {puedeEntregar && p.entrega && <Boton variante="fantasma" className="text-slate-500" onClick={() => setAnular(p)}>Anular entrega</Boton>}
                      {tiene('EXONERACIONES:EDITAR') && p.estado === 'DEBE' && <Boton variante="fantasma" onClick={() => setExonerar(p)}>Exonerar</Boton>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="mt-4 text-xs text-slate-500">
          Leyenda: código pagado (12, 10, 62, P2.3) · <span className="rounded bg-amber-100 px-1">2.3</span> regularización pendiente ·{' '}
          <span className="rounded bg-red-50 px-1 text-red-700">—</span> sin registro · <span className="rounded bg-sky-50 px-1 text-sky-800">EXO</span> exonerado por la SG
        </p>
      </Tarjeta>

      <DialogoExonerar fila={exonerar} anio={anio} alCerrar={() => setExonerar(null)} />
      <DialogoEntregar fila={entregar} anio={anio} alCerrar={() => setEntregar(null)} />
      <DialogoAnularEntrega fila={anular} anio={anio} alCerrar={() => setAnular(null)} />
    </>
  )
}

function DialogoExonerar({ fila, anio, alCerrar }: { fila: FilaPresente | null; anio: number; alCerrar: () => void }) {
  const qc = useQueryClient()
  const avisar = useToast()
  const pendientes = fila?.meses.filter((m) => m.deuda > 0).map((m) => m.mes) ?? []
  const [meses, setMeses] = useState<number[]>([])
  const [motivo, setMotivo] = useState('')
  const [error, setError] = useState<string | null>(null)

  const guardar = useMutation({
    mutationFn: () => api('/api/exoneraciones', { method: 'POST', body: { afiliadoId: fila?.afiliadoId, anio, meses, motivo } }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['presente-lista', anio] })
      qc.invalidateQueries({ queryKey: ['presente-resumen', anio] })
      qc.invalidateQueries({ queryKey: ['presente-afiliado'] })
      avisar({ tipo: 'exito', titulo: `${meses.length} mes(es) exonerado(s)`, detalle: fila?.nombreCompleto })
      cerrar()
    },
    onError: (e) => setError(mensajeDeError(e)),
  })

  function cerrar() {
    setMeses([])
    setMotivo('')
    setError(null)
    alCerrar()
  }

  function enviar(e: FormEvent) {
    e.preventDefault()
    guardar.mutate()
  }

  return (
    <Dialogo abierto={fila !== null} titulo="Exonerar meses" alCerrar={cerrar}>
      {fila && (
        <form onSubmit={enviar} className="space-y-4">
          <p className="text-sm text-slate-600">
            {fila.nombreCompleto} ({documento(fila.dni)}). Elige los meses que la Secretaría General exonera. Quedará registrado en la auditoría.
          </p>
          {error && <Aviso>{error}</Aviso>}
          <fieldset>
            <legend className="mb-2 text-sm font-medium text-slate-700">Meses pendientes</legend>
            <div className="flex flex-wrap gap-2">
              {pendientes.map((m) => (
                <label key={m} className={`cursor-pointer rounded-md px-3 py-1.5 text-sm ring-1 ${meses.includes(m) ? 'bg-marca-700 text-white ring-marca-700' : 'ring-slate-300 hover:bg-slate-50'}`}>
                  <input
                    type="checkbox"
                    className="sr-only"
                    checked={meses.includes(m)}
                    onChange={() => setMeses((a) => (a.includes(m) ? a.filter((x) => x !== m) : [...a, m]))}
                  />
                  {MESES[m - 1]}
                </label>
              ))}
            </div>
          </fieldset>
          <div>
            <label htmlFor="motivo-exo" className="mb-1 block text-sm font-medium text-slate-700">Motivo</label>
            <textarea
              id="motivo-exo"
              rows={3}
              maxLength={200}
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              placeholder="Ej.: licencia sin goce aprobada por la SG"
              className="block w-full rounded-lg border-0 px-3 py-2 text-sm shadow-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-marca-600"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Boton type="button" variante="secundario" onClick={cerrar}>Cancelar</Boton>
            <Boton type="submit" cargando={guardar.isPending} disabled={meses.length === 0 || motivo.trim().length < 5}>Exonerar</Boton>
          </div>
        </form>
      )}
    </Dialogo>
  )
}

function useRefrescarPresente(anio: number) {
  const qc = useQueryClient()
  return () => {
    qc.invalidateQueries({ queryKey: ['presente-lista', anio] })
    qc.invalidateQueries({ queryKey: ['presente-resumen', anio] })
    qc.invalidateQueries({ queryKey: ['presente-afiliado'] })
  }
}

function DialogoEntregar({ fila, anio, alCerrar }: { fila: FilaPresente | null; anio: number; alCerrar: () => void }) {
  const refrescar = useRefrescarPresente(anio)
  const avisar = useToast()
  const [otraPersona, setOtraPersona] = useState(false)
  const [recibidoPor, setRecibidoPor] = useState('')
  const [observacion, setObservacion] = useState('')
  const [error, setError] = useState<string | null>(null)

  function cerrar() {
    setOtraPersona(false); setRecibidoPor(''); setObservacion(''); setError(null)
    alCerrar()
  }
  const guardar = useMutation({
    mutationFn: () => api(`/api/presente/${anio}/afiliado/${fila?.afiliadoId}/entrega`, {
      method: 'POST',
      body: { recibidoPor: otraPersona ? recibidoPor.trim() : null, observacion: observacion.trim() || null },
    }),
    onSuccess: () => {
      const f = fila!
      refrescar()
      avisar({
        tipo: 'info',
        titulo: 'Presente entregado',
        detalle: f.nombreCompleto,
        deshacer: async () => {
          await api(`/api/presente/${anio}/afiliado/${f.afiliadoId}/entrega/anular`, { method: 'POST', body: { motivo: 'Deshecho desde el aviso, justo después de registrarla' } })
          refrescar()
        },
      })
      cerrar()
    },
    onError: (e) => setError(mensajeDeError(e)),
  })

  return (
    <Dialogo abierto={fila !== null} titulo="Registrar entrega del presente" alCerrar={cerrar}>
      {fila && (
        <form onSubmit={(e) => { e.preventDefault(); setError(null); guardar.mutate() }} className="space-y-4">
          <p className="text-sm text-slate-700">
            <strong>{fila.nombreCompleto}</strong> · {documento(fila.dni)} · {fila.establecimiento}
          </p>
          <p className="text-sm text-slate-500">Verifica el documento de identidad de quien recoge antes de confirmar.</p>
          {error && <Aviso>{error}</Aviso>}
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={otraPersona} onChange={(e) => setOtraPersona(e.target.checked)} className="rounded border-slate-300" />
            Lo recoge otra persona
          </label>
          {otraPersona && (
            <div>
              <label htmlFor="recibido-por" className="mb-1 block text-sm font-medium text-slate-700">Nombre y documento de quien recoge</label>
              <input id="recibido-por" maxLength={150} value={recibidoPor} onChange={(e) => setRecibidoPor(e.target.value)} placeholder="Ej.: PÉREZ ROJAS, LUIS · DNI 12345678"
                className="block w-full rounded-lg border-0 px-3 py-2 text-sm shadow-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-marca-600" />
            </div>
          )}
          <div>
            <label htmlFor="obs-entrega" className="mb-1 block text-sm font-medium text-slate-700">Observación (opcional)</label>
            <input id="obs-entrega" maxLength={300} value={observacion} onChange={(e) => setObservacion(e.target.value)}
              className="block w-full rounded-lg border-0 px-3 py-2 text-sm shadow-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-marca-600" />
          </div>
          <div className="flex justify-end gap-2">
            <Boton type="button" variante="secundario" onClick={cerrar}>Cancelar</Boton>
            <Boton type="submit" cargando={guardar.isPending} disabled={otraPersona && recibidoPor.trim().length < 5}>Confirmar entrega</Boton>
          </div>
        </form>
      )}
    </Dialogo>
  )
}

function DialogoAnularEntrega({ fila, anio, alCerrar }: { fila: FilaPresente | null; anio: number; alCerrar: () => void }) {
  const refrescar = useRefrescarPresente(anio)
  const avisar = useToast()
  const [motivo, setMotivo] = useState('')
  const [error, setError] = useState<string | null>(null)
  function cerrar() { setMotivo(''); setError(null); alCerrar() }
  const guardar = useMutation({
    mutationFn: () => api(`/api/presente/${anio}/afiliado/${fila?.afiliadoId}/entrega/anular`, { method: 'POST', body: { motivo: motivo.trim() } }),
    onSuccess: () => { avisar({ tipo: 'exito', titulo: 'Entrega anulada', detalle: fila?.nombreCompleto }); refrescar(); cerrar() },
    onError: (e) => setError(mensajeDeError(e)),
  })
  return (
    <Dialogo abierto={fila !== null} titulo="Anular entrega" alCerrar={cerrar}>
      {fila && (
        <form onSubmit={(e) => { e.preventDefault(); setError(null); guardar.mutate() }} className="space-y-4">
          <p className="text-sm text-slate-600">
            Solo si se registró por error. {fila.nombreCompleto} volverá a figurar como pendiente de recoger. El motivo queda en la auditoría.
          </p>
          {error && <Aviso>{error}</Aviso>}
          <input aria-label="Motivo" maxLength={300} value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Motivo" autoFocus
            className="block w-full rounded-lg border-0 px-3 py-2 text-sm shadow-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-marca-600" />
          <div className="flex justify-end gap-2">
            <Boton type="button" variante="secundario" onClick={cerrar}>Cancelar</Boton>
            <Boton type="submit" variante="peligro" cargando={guardar.isPending} disabled={motivo.trim().length < 5}>Anular entrega</Boton>
          </div>
        </form>
      )}
    </Dialogo>
  )
}
