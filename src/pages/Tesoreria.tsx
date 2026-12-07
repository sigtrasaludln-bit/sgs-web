import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useRef, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router'
import { Aviso, Boton, Campo, Cargando, Cifra, Dialogo, Encabezado, Insignia, Selector, Tarjeta, Vacio } from '../components/ui'
import { api, descargar, mensajeDeError } from '../lib/api'
import { useAuth } from '../lib/auth'
import { anioActual, enSoles, fecha, hoyLima, MESES_LARGOS } from '../lib/formato'
import type { Categoria, Conciliacion, Movimiento, MovimientoRequest, ResumenTesoreria } from '../lib/tipos'

type Accion = { tipo: 'observar' | 'anular'; movimiento: Movimiento }

export default function Tesoreria() {
  const { tiene } = useAuth()
  const qc = useQueryClient()
  const puedeEditar = tiene('TESORERIA:EDITAR')
  const puedeAprobar = tiene('TESORERIA:APROBAR')
  const [params, setParams] = useSearchParams()
  const estado = params.get('estado') ?? ''
  const tipo = params.get('tipo') ?? ''
  const [desde, setDesde] = useState(`${anioActual()}-01-01`)
  const [hasta, setHasta] = useState(hoyLima())
  const [formulario, setFormulario] = useState<Movimiento | 'nuevo' | null>(null)
  const [accion, setAccion] = useState<Accion | null>(null)
  const [mensaje, setMensaje] = useState<{ tipo: 'error' | 'exito'; texto: string } | null>(null)
  const archivoRef = useRef<HTMLInputElement>(null)
  const [paraComprobante, setParaComprobante] = useState<Movimiento | null>(null)

  const filtro = new URLSearchParams({ desde, hasta, ...(estado && { estado }), ...(tipo && { tipo }) }).toString()
  const movimientos = useQuery({ queryKey: ['movimientos', filtro], queryFn: () => api<Movimiento[]>(`/api/tesoreria/movimientos?${filtro}`) })
  const resumen = useQuery({
    queryKey: ['tesoreria-resumen', desde, hasta],
    queryFn: () => api<ResumenTesoreria>(`/api/tesoreria/resumen?desde=${desde}&hasta=${hasta}`),
  })

  function refrescar() {
    qc.invalidateQueries({ queryKey: ['movimientos'] })
    qc.invalidateQueries({ queryKey: ['tesoreria-resumen'] })
    qc.invalidateQueries({ queryKey: ['conciliacion'] })
  }

  const aprobar = useMutation({
    mutationFn: (m: Movimiento) => api<Movimiento>(`/api/tesoreria/movimientos/${m.id}/aprobar`, { method: 'PATCH' }),
    onSuccess: (m) => { setMensaje({ tipo: 'exito', texto: `Movimiento #${m.id} aprobado.` }); refrescar() },
    onError: (e) => setMensaje({ tipo: 'error', texto: mensajeDeError(e) }),
  })

  const subir = useMutation({
    mutationFn: ({ m, archivo }: { m: Movimiento; archivo: File }) => {
      const datos = new FormData()
      datos.append('archivo', archivo)
      return api<Movimiento>(`/api/tesoreria/movimientos/${m.id}/comprobante`, { method: 'POST', body: datos })
    },
    onSuccess: (m) => { setMensaje({ tipo: 'exito', texto: `Comprobante adjuntado al movimiento #${m.id}.` }); refrescar() },
    onError: (e) => setMensaje({ tipo: 'error', texto: mensajeDeError(e) }),
  })

  function elegirArchivo(m: Movimiento) {
    setParaComprobante(m)
    archivoRef.current?.click()
  }

  async function verComprobante(m: Movimiento) {
    try {
      await descargar(`/api/tesoreria/movimientos/${m.id}/comprobante`, `comprobante_${m.id}`)
    } catch (e) {
      setMensaje({ tipo: 'error', texto: mensajeDeError(e) })
    }
  }

  function cambiarFiltro(clave: string, valor: string) {
    const p = new URLSearchParams(params)
    if (valor) p.set(clave, valor)
    else p.delete(clave)
    setParams(p, { replace: true })
  }

  const r = resumen.data

  return (
    <>
      <Encabezado
        titulo="Tesorería"
        descripcion="Economía registra; la Secretaría General aprueba, observa o anula. El saldo solo cuenta lo aprobado."
        acciones={puedeEditar && <Boton onClick={() => setFormulario('nuevo')}>+ Nuevo movimiento</Boton>}
      />

      {mensaje && <div className="mb-4"><Aviso tipo={mensaje.tipo}>{mensaje.texto}</Aviso></div>}

      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Cifra etiqueta="Ingresos aprobados" valor={r ? enSoles(r.ingresos) : '…'} />
        <Cifra etiqueta="Egresos aprobados" valor={r ? enSoles(r.egresos) : '…'} />
        <Cifra etiqueta="Saldo del período" valor={r ? enSoles(r.saldo) : '…'} tono={r && r.saldo < 0 ? 'mal' : 'bien'} />
        <Cifra
          etiqueta="En revisión"
          valor={r ? r.pendientesDeRevision : '…'}
          detalle={r ? `${enSoles(r.montoPendiente)}${r.observados ? ` · ${r.observados} observado(s)` : ''}` : undefined}
          tono={r?.pendientesDeRevision ? 'alerta' : 'neutro'}
        />
      </div>

      <Tarjeta
        titulo="Movimientos"
        accion={
          <div className="flex flex-wrap items-end gap-2">
            <Campo etiqueta="Desde" type="date" name="desde" value={desde} max={hasta} onChange={(e) => setDesde(e.target.value)} />
            <Campo etiqueta="Hasta" type="date" name="hasta" value={hasta} min={desde} onChange={(e) => setHasta(e.target.value)} />
            <Selector etiqueta="Tipo" name="tipo" value={tipo} onChange={(e) => cambiarFiltro('tipo', e.target.value)}>
              <option value="">Todos</option>
              <option value="INGRESO">Ingresos</option>
              <option value="EGRESO">Egresos</option>
            </Selector>
            <Selector etiqueta="Estado" name="estado" value={estado} onChange={(e) => cambiarFiltro('estado', e.target.value)}>
              <option value="">Todos</option>
              <option value="REGISTRADO">Por revisar</option>
              <option value="OBSERVADO">Observados</option>
              <option value="APROBADO">Aprobados</option>
              <option value="ANULADO">Anulados</option>
            </Selector>
          </div>
        }
      >
        {movimientos.isLoading && <Cargando />}
        {movimientos.error && <Aviso>{mensajeDeError(movimientos.error)}</Aviso>}
        {movimientos.data?.length === 0 && <Vacio>No hay movimientos con estos filtros.</Vacio>}
        {!!movimientos.data?.length && (
          <div className="-mx-5 overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="text-left text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-2">Fecha</th>
                  <th className="px-2 py-2">Detalle</th>
                  <th className="px-2 py-2 text-right">Monto</th>
                  <th className="px-2 py-2">Estado</th>
                  <th className="px-2 py-2">Comprobante</th>
                  <th className="px-5 py-2 text-right"><span className="sr-only">Acciones</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {movimientos.data.map((m) => {
                  const enRevision = m.estado === 'REGISTRADO' || m.estado === 'OBSERVADO'
                  return (
                    <tr key={m.id} className={m.estado === 'ANULADO' ? 'text-slate-400' : ''}>
                      <td className="tabular whitespace-nowrap px-5 py-3 align-top">{fecha(m.fecha)}<span className="block text-xs text-slate-400">#{m.id}</span></td>
                      <td className="px-2 py-3 align-top">
                        <div className="flex items-center gap-2"><Insignia valor={m.tipo} /><span className="font-medium text-slate-800">{m.categoria}</span></div>
                        <p className="mt-1 text-slate-600">{m.descripcion}</p>
                        <p className="text-xs text-slate-400">
                          {[
                            m.numeroComprobante && `N.° ${m.numeroComprobante}`,
                            m.periodoMes && m.periodoAnio && `Planilla ${MESES_LARGOS[m.periodoMes - 1]} ${m.periodoAnio}`,
                          ].filter(Boolean).join(' · ')}
                        </p>
                      </td>
                      <td className={`tabular whitespace-nowrap px-2 py-3 text-right align-top font-medium ${m.tipo === 'EGRESO' ? 'text-rose-700' : 'text-emerald-700'}`}>
                        {m.tipo === 'EGRESO' ? '−' : '+'} {enSoles(m.monto)}
                      </td>
                      <td className="px-2 py-3 align-top">
                        <Insignia valor={m.estado} />
                        {m.observacion && <p className="mt-1 max-w-56 text-xs text-amber-800">{m.observacion}</p>}
                      </td>
                      <td className="whitespace-nowrap px-2 py-3 align-top">
                        {m.tieneComprobante
                          ? <button onClick={() => verComprobante(m)} className="text-sm font-medium text-marca-700 hover:underline">Ver</button>
                          : <span className={`text-xs ${m.tipo === 'EGRESO' ? 'text-red-600' : 'text-slate-400'}`}>{m.tipo === 'EGRESO' ? 'Falta' : 'Opcional'}</span>}
                        {puedeEditar && enRevision && (
                          <button
                            onClick={() => elegirArchivo(m)}
                            disabled={subir.isPending}
                            className="ml-3 text-sm font-medium text-marca-700 hover:underline disabled:opacity-50"
                          >
                            {m.tieneComprobante ? 'Cambiar' : 'Adjuntar'}
                          </button>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3 text-right align-top">
                        <div className="flex justify-end gap-1">
                          {puedeEditar && enRevision && <Boton variante="fantasma" onClick={() => setFormulario(m)}>Corregir</Boton>}
                          {puedeAprobar && m.estado === 'REGISTRADO' && (
                            <>
                              <Boton variante="fantasma" cargando={aprobar.isPending && aprobar.variables?.id === m.id} onClick={() => aprobar.mutate(m)}>Aprobar</Boton>
                              <Boton variante="fantasma" onClick={() => setAccion({ tipo: 'observar', movimiento: m })}>Observar</Boton>
                            </>
                          )}
                          {puedeAprobar && m.estado !== 'ANULADO' && (
                            <Boton variante="fantasma" className="text-red-700 hover:bg-red-50" onClick={() => setAccion({ tipo: 'anular', movimiento: m })}>Anular</Boton>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </Tarjeta>

      {tiene('APORTES:VER') && <div className="mt-8"><ConciliacionDiris /></div>}

      <input
        ref={archivoRef}
        type="file"
        accept="application/pdf,image/jpeg,image/png"
        className="hidden"
        onChange={(e) => {
          const archivo = e.target.files?.[0]
          if (archivo && paraComprobante) subir.mutate({ m: paraComprobante, archivo })
          e.target.value = ''
        }}
      />

      <FormularioMovimiento
        movimiento={formulario}
        alCerrar={() => setFormulario(null)}
        alGuardar={(m, nuevo) => {
          setMensaje({ tipo: 'exito', texto: nuevo ? `Movimiento #${m.id} registrado. Queda en revisión de la Secretaría General.` : `Movimiento #${m.id} corregido y enviado otra vez a revisión.` })
          refrescar()
        }}
      />
      <DialogoMotivo
        accion={accion}
        alCerrar={() => setAccion(null)}
        alGuardar={(m) => {
          setMensaje({ tipo: 'exito', texto: `Movimiento #${m.id} ${m.estado === 'ANULADO' ? 'anulado' : 'observado'}.` })
          refrescar()
        }}
      />
    </>
  )
}

function FormularioMovimiento({ movimiento, alCerrar, alGuardar }: {
  movimiento: Movimiento | 'nuevo' | null
  alCerrar: () => void
  alGuardar: (m: Movimiento, nuevo: boolean) => void
}) {
  const abierto = movimiento !== null
  const existente = movimiento && movimiento !== 'nuevo' ? movimiento : null
  return (
    <Dialogo abierto={abierto} titulo={existente ? `Corregir movimiento #${existente.id}` : 'Nuevo movimiento'} alCerrar={alCerrar}>
      <ContenidoFormulario key={existente?.id ?? 'nuevo'} existente={existente} alCerrar={alCerrar} alGuardar={alGuardar} />
    </Dialogo>
  )
}

function ContenidoFormulario({ existente, alCerrar, alGuardar }: {
  existente: Movimiento | null
  alCerrar: () => void
  alGuardar: (m: Movimiento, nuevo: boolean) => void
}) {
  const categorias = useQuery({ queryKey: ['categorias'], queryFn: () => api<Categoria[]>('/api/tesoreria/categorias'), staleTime: 300_000 })
  const [categoriaId, setCategoriaId] = useState<number | ''>(existente?.categoriaId ?? '')
  const [fechaMov, setFechaMov] = useState(existente?.fecha ?? hoyLima())
  const [monto, setMonto] = useState(existente ? String(existente.monto) : '')
  const [descripcion, setDescripcion] = useState(existente?.descripcion ?? '')
  const [numero, setNumero] = useState(existente?.numeroComprobante ?? '')
  const [periodoAnio, setPeriodoAnio] = useState(existente?.periodoAnio ?? anioActual())
  const [periodoMes, setPeriodoMes] = useState(existente?.periodoMes ?? Math.max(1, Number(hoyLima().slice(5, 7)) - 1))
  const [error, setError] = useState<string | null>(null)

  const categoria = categorias.data?.find((c) => c.id === categoriaId)
  const visibles = (categorias.data ?? []).filter((c) => c.activo || c.id === existente?.categoriaId)

  const guardar = useMutation({
    mutationFn: (datos: MovimientoRequest) =>
      existente
        ? api<Movimiento>(`/api/tesoreria/movimientos/${existente.id}`, { method: 'PUT', body: datos })
        : api<Movimiento>('/api/tesoreria/movimientos', { method: 'POST', body: datos }),
    onSuccess: (m) => { alGuardar(m, !existente); alCerrar() },
    onError: (e) => setError(mensajeDeError(e)),
  })

  function enviar(e: FormEvent) {
    e.preventDefault()
    setError(null)
    const valor = Number(monto.replace(',', '.'))
    if (!categoriaId || !(valor > 0) || !descripcion.trim()) {
      setError('Completa la categoría, un monto mayor que 0 y la descripción.')
      return
    }
    guardar.mutate({
      categoriaId,
      fecha: fechaMov,
      monto: Math.round(valor * 100) / 100,
      descripcion: descripcion.trim(),
      numeroComprobante: numero.trim() || null,
      periodoAnio: categoria?.esCuotaPlanilla ? periodoAnio : null,
      periodoMes: categoria?.esCuotaPlanilla ? periodoMes : null,
    })
  }

  if (categorias.isLoading) return <Cargando />

  return (
    <form onSubmit={enviar} className="space-y-4">
      {existente?.observacion && existente.estado === 'OBSERVADO' && <Aviso tipo="info">Observación de la SG: {existente.observacion}</Aviso>}
      {error && <Aviso>{error}</Aviso>}
      <Selector etiqueta="Categoría" name="categoria" value={categoriaId} onChange={(e) => setCategoriaId(e.target.value ? Number(e.target.value) : '')} required>
        <option value="">Elige…</option>
        <optgroup label="Ingresos">
          {visibles.filter((c) => c.tipo === 'INGRESO').map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
        </optgroup>
        <optgroup label="Egresos">
          {visibles.filter((c) => c.tipo === 'EGRESO').map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
        </optgroup>
      </Selector>
      {categoria?.esCuotaPlanilla && (
        <div className="grid grid-cols-2 gap-3 rounded-lg bg-slate-50 p-3 ring-1 ring-slate-200">
          <Selector etiqueta="Mes de planilla" name="periodoMes" value={periodoMes} onChange={(e) => setPeriodoMes(Number(e.target.value))}>
            {MESES_LARGOS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
          </Selector>
          <Campo etiqueta="Año" name="periodoAnio" type="number" min={2024} max={2100} value={periodoAnio} onChange={(e) => setPeriodoAnio(Number(e.target.value))} />
          <p className="col-span-2 text-xs text-slate-500">Se compara con los aportes registrados de ese mes en la conciliación.</p>
        </div>
      )}
      <div className="grid grid-cols-2 gap-3">
        <Campo etiqueta="Fecha" name="fecha" type="date" max={hoyLima()} value={fechaMov} onChange={(e) => setFechaMov(e.target.value)} required />
        <Campo etiqueta="Monto (S/)" name="monto" inputMode="decimal" placeholder="0.00" value={monto} onChange={(e) => setMonto(e.target.value)} required />
      </div>
      <Campo etiqueta="Descripción" name="descripcion" maxLength={300} value={descripcion} onChange={(e) => setDescripcion(e.target.value)} required />
      <Campo etiqueta="N.° de comprobante (opcional)" name="numero" maxLength={40} placeholder="Ej.: B001-123" value={numero} onChange={(e) => setNumero(e.target.value)} />
      {categoria?.tipo === 'EGRESO' && !existente?.tieneComprobante && (
        <p className="text-xs text-slate-500">Después de guardar, adjunta la foto o PDF del comprobante: sin él la SG no puede aprobar el egreso.</p>
      )}
      <div className="flex justify-end gap-2">
        <Boton type="button" variante="secundario" onClick={alCerrar}>Cancelar</Boton>
        <Boton type="submit" cargando={guardar.isPending}>{existente ? 'Guardar y reenviar' : 'Registrar'}</Boton>
      </div>
    </form>
  )
}

function DialogoMotivo({ accion, alCerrar, alGuardar }: { accion: Accion | null; alCerrar: () => void; alGuardar: (m: Movimiento) => void }) {
  const [motivo, setMotivo] = useState('')
  const [error, setError] = useState<string | null>(null)

  const enviar = useMutation({
    mutationFn: () => api<Movimiento>(`/api/tesoreria/movimientos/${accion?.movimiento.id}/${accion?.tipo}`, { method: 'PATCH', body: { motivo } }),
    onSuccess: (m) => { alGuardar(m); cerrar() },
    onError: (e) => setError(mensajeDeError(e)),
  })

  function cerrar() {
    setMotivo('')
    setError(null)
    alCerrar()
  }

  const anular = accion?.tipo === 'anular'
  return (
    <Dialogo abierto={accion !== null} titulo={anular ? 'Anular movimiento' : 'Observar movimiento'} alCerrar={cerrar}>
      {accion && (
        <form onSubmit={(e) => { e.preventDefault(); enviar.mutate() }} className="space-y-4">
          <p className="text-sm text-slate-600">
            #{accion.movimiento.id} · {accion.movimiento.categoria} · {enSoles(accion.movimiento.monto)}.{' '}
            {anular ? 'El movimiento no se borra: queda a la vista como anulado, con su motivo.' : 'Economía verá la observación, corregirá y lo reenviará.'}
          </p>
          {error && <Aviso>{error}</Aviso>}
          <div>
            <label htmlFor="motivo" className="mb-1 block text-sm font-medium text-slate-700">Motivo</label>
            <textarea
              id="motivo"
              rows={3}
              maxLength={300}
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              className="block w-full rounded-lg border-0 px-3 py-2 text-sm shadow-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-marca-600"
              autoFocus
            />
          </div>
          <div className="flex justify-end gap-2">
            <Boton type="button" variante="secundario" onClick={cerrar}>Cancelar</Boton>
            <Boton type="submit" variante={anular ? 'peligro' : 'primario'} cargando={enviar.isPending} disabled={motivo.trim().length < 5}>
              {anular ? 'Anular' : 'Observar'}
            </Boton>
          </div>
        </form>
      )}
    </Dialogo>
  )
}

function ConciliacionDiris() {
  const ahora = hoyLima()
  const [anio, setAnio] = useState(anioActual())
  const [mes, setMes] = useState(Math.max(1, Number(ahora.slice(5, 7)) - 1))
  const c = useQuery({ queryKey: ['conciliacion', anio, mes], queryFn: () => api<Conciliacion>(`/api/tesoreria/conciliacion/${anio}/${mes}`) })

  return (
    <Tarjeta
      titulo="Conciliación del depósito DIRIS"
      accion={
        <div className="flex gap-2">
          <Selector aria-label="Mes" value={mes} onChange={(e) => setMes(Number(e.target.value))}>
            {MESES_LARGOS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
          </Selector>
          <Selector aria-label="Año" value={anio} onChange={(e) => setAnio(Number(e.target.value))}>
            {[anioActual(), anioActual() - 1].map((a) => <option key={a} value={a}>{a}</option>)}
          </Selector>
        </div>
      }
    >
      {c.isLoading && <Cargando />}
      {c.error && <Aviso>{mensajeDeError(c.error)}</Aviso>}
      {c.data && (
        <div className="flex flex-wrap items-center gap-x-8 gap-y-3 text-sm">
          <Insignia valor={c.data.situacion} />
          <div><span className="text-slate-500">Esperado</span><p className="tabular font-semibold">{enSoles(c.data.esperado)}</p><span className="text-xs text-slate-400">{c.data.aportesRegistrados} aportes registrados</span></div>
          <div><span className="text-slate-500">Depositado</span><p className="tabular font-semibold">{enSoles(c.data.depositado)}</p></div>
          <div>
            <span className="text-slate-500">Diferencia</span>
            <p className={`tabular font-semibold ${c.data.diferencia < 0 ? 'text-red-700' : c.data.diferencia > 0 ? 'text-amber-700' : 'text-emerald-700'}`}>{enSoles(c.data.diferencia)}</p>
          </div>
        </div>
      )}
    </Tarjeta>
  )
}
