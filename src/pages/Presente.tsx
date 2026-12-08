import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useMemo, useState, type FormEvent } from 'react'
import { Aviso, Boton, Cargando, Cifra, Dialogo, Encabezado, Insignia, Selector, Tarjeta, Vacio } from '../components/ui'
import { api, descargar, mensajeDeError } from '../lib/api'
import { useAuth } from '../lib/auth'
import { anioActual, documento, enSoles, MESES } from '../lib/formato'
import type { EstadoPresente, MesPresente, Presente as FilaPresente, ResumenPresente } from '../lib/tipos'

const FILTROS: { valor: EstadoPresente | 'TODOS'; texto: string }[] = [
  { valor: 'TODOS', texto: 'Todos' },
  { valor: 'ACREDITA', texto: 'Acreditan' },
  { valor: 'DEBE', texto: 'Deben' },
  { valor: 'NO_RECIBE', texto: 'No reciben' },
]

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
  const [filtro, setFiltro] = useState<EstadoPresente | 'TODOS'>('TODOS')
  const [texto, setTexto] = useState('')
  const [exonerar, setExonerar] = useState<FilaPresente | null>(null)
  const [descargando, setDescargando] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const resumen = useQuery({ queryKey: ['presente-resumen', anio], queryFn: () => api<ResumenPresente>(`/api/presente/${anio}/resumen`) })
  const lista = useQuery({ queryKey: ['presente-lista', anio], queryFn: () => api<FilaPresente[]>(`/api/presente/${anio}`) })

  const filas = useMemo(() => {
    const t = texto.trim().toUpperCase()
    return (lista.data ?? []).filter(
      (p) => (filtro === 'TODOS' || p.estado === filtro) && (!t || p.dni.includes(t) || p.nombreCompleto.includes(t) || p.establecimiento.includes(t)),
    )
  }, [lista.data, filtro, texto])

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
          <Cifra etiqueta="Por regularizar" valor={enSoles(r.deudaTotal)} tono={r.deudaTotal ? 'alerta' : 'neutro'} />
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
          <input
            type="search"
            placeholder="Buscar documento, nombre o EESS"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            aria-label="Buscar"
            className="w-64 rounded-lg border-0 px-3 py-1.5 text-sm shadow-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-marca-600"
          />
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
                  {tiene('EXONERACIONES:EDITAR') && <th className="px-5 py-2"><span className="sr-only">Acciones</span></th>}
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
                    {tiene('EXONERACIONES:EDITAR') && (
                      <td className="px-5 py-2 text-right">
                        {p.estado === 'DEBE' && <Boton variante="fantasma" onClick={() => setExonerar(p)}>Exonerar</Boton>}
                      </td>
                    )}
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
    </>
  )
}

function DialogoExonerar({ fila, anio, alCerrar }: { fila: FilaPresente | null; anio: number; alCerrar: () => void }) {
  const qc = useQueryClient()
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
