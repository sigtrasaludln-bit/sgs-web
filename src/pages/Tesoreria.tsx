import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useRef, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router'
import AvisosTesoreria from '../components/AvisosTesoreria'
import BandejaRevision from '../components/BandejaRevision'
import CategoriasTesoreria from '../components/CategoriasTesoreria'
import ConsolidadoDiris from '../components/ConsolidadoDiris'
import TableroTesoreria from '../components/TableroTesoreria'
import VistaComprobante from '../components/VistaComprobante'
import { Aviso, Boton, Campo, Cargando, Cifra, Dialogo, Encabezado, Insignia, Selector, Tarjeta, Vacio } from '../components/ui'
import { useMensaje } from '../components/Toasts'
import { api, descargar, mensajeDeError } from '../lib/api'
import { useAuth } from '../lib/auth'
import { anioActual, enSoles, fecha, hoyLima, MESES_LARGOS } from '../lib/formato'
import type { Categoria, Conciliacion, ConciliacionRegimen, Movimiento, MovimientoRequest, Regimen, ResumenTesoreria, SaldoInicial } from '../lib/tipos'

const REGIMENES: { valor: Regimen; nombre: string }[] = [
  { valor: 'DL 276', nombre: 'Nombrado (DL 276)' },
  { valor: 'DL 1057', nombre: 'CAS (DL 1057)' },
]
const NOMBRE_CORTO: Record<Regimen, string> = { 'DL 276': 'Nombrado', 'DL 1057': 'CAS' }

type Accion = { tipo: 'observar' | 'anular'; movimiento: Movimiento }

export default function Tesoreria() {
  const { tiene } = useAuth()
  const qc = useQueryClient()
  const puedeEditar = tiene('TESORERIA:EDITAR')
  const puedeAprobar = tiene('TESORERIA:APROBAR')
  const [params, setParams] = useSearchParams()
  const estado = params.get('estado') ?? ''
  const tipo = params.get('tipo') ?? ''
  const categoriaId = params.get('categoria') ? Number(params.get('categoria')) : null
  // Lista normal o bandeja de revisión (solo para quien aprueba)
  const [vista, setVista] = useState<'lista' | 'bandeja'>('lista')
  const [desde, setDesde] = useState(`${anioActual()}-01-01`)
  const [hasta, setHasta] = useState(hoyLima())
  const [formulario, setFormulario] = useState<Movimiento | 'nuevo' | null>(null)
  const [accion, setAccion] = useState<Accion | null>(null)
  const setMensaje = useMensaje()
  const archivoRef = useRef<HTMLInputElement>(null)
  const [paraComprobante, setParaComprobante] = useState<Movimiento | null>(null)
  const [editandoSaldo, setEditandoSaldo] = useState(false)
  const [verCategorias, setVerCategorias] = useState(false)
  const [viendo, setViendo] = useState<Movimiento | null>(null)

  const filtro = new URLSearchParams({ desde, hasta, ...(estado && { estado }), ...(tipo && { tipo }), ...(categoriaId && { categoriaId: String(categoriaId) }) }).toString()
  const movimientos = useQuery({ queryKey: ['movimientos', filtro], queryFn: () => api<Movimiento[]>(`/api/tesoreria/movimientos?${filtro}`) })
  // Todo lo que espera revisión (de este año y el anterior), para los avisos y la bandeja
  const pendientes = useQuery({
    queryKey: ['movimientos', 'por-revisar'],
    queryFn: () => api<Movimiento[]>(`/api/tesoreria/movimientos?desde=${anioActual() - 1}-01-01&hasta=${anioActual()}-12-31&estado=REGISTRADO`),
  })
  const resumen = useQuery({
    queryKey: ['tesoreria-resumen', desde, hasta],
    queryFn: () => api<ResumenTesoreria>(`/api/tesoreria/resumen?desde=${desde}&hasta=${hasta}`),
  })

  function refrescar() {
    qc.invalidateQueries({ queryKey: ['cerrados'] })
    qc.invalidateQueries({ queryKey: ['movimientos'] })
    qc.invalidateQueries({ queryKey: ['tesoreria-resumen'] })
    qc.invalidateQueries({ queryKey: ['conciliacion'] })
    qc.invalidateQueries({ queryKey: ['saldo-inicial'] })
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

  // Meses cerrados de los años del filtro: sus movimientos ya no se tocan.
  const aniosFiltro = Array.from(new Set([Number(desde.slice(0, 4)), Number(hasta.slice(0, 4))]))
  const cerrados = useQuery({
    queryKey: ['cerrados', aniosFiltro.join(',')],
    queryFn: async () => {
      const r = new Set<string>()
      for (const a of aniosFiltro) (await api<number[]>(`/api/cierres/${a}/cerrados`)).forEach((m) => r.add(`${a}-${m}`))
      return r
    },
  })
  const enMesCerrado = (m: Movimiento) => {
    const [a, mes] = m.fecha.split('-').map(Number)
    return !!cerrados.data?.has(`${a}-${mes}`) || (!!m.periodoAnio && !!cerrados.data?.has(`${m.periodoAnio}-${m.periodoMes}`))
  }

  const [bajandoReporte, setBajandoReporte] = useState(false)
  async function bajarReporte() {
    setBajandoReporte(true)
    try {
      await descargar(`/api/exportar/tesoreria/${desde.slice(0, 4)}`, `tesoreria_${desde.slice(0, 4)}.xlsx`)
    } catch (e) {
      setMensaje({ tipo: 'error', texto: mensajeDeError(e) })
    } finally {
      setBajandoReporte(false)
    }
  }

  function cambiarFiltro(clave: string, valor: string) {
    const p = new URLSearchParams(params)
    if (valor) p.set(clave, valor)
    else p.delete(clave)
    setParams(p, { replace: true })
  }

  const r = resumen.data

  // Tablero: el año del filtro; un mes queda «elegido» si el rango es exactamente ese mes
  const anioTablero = Number(desde.slice(0, 4))
  const finDeMes = (a: number, m: number) => `${a}-${String(m).padStart(2, '0')}-${String(new Date(a, m, 0).getDate()).padStart(2, '0')}`
  const mesElegido = desde.slice(0, 4) === hasta.slice(0, 4) && desde.slice(5, 7) === hasta.slice(5, 7) && desde.endsWith('-01')
    && hasta === finDeMes(anioTablero, Number(desde.slice(5, 7))) ? Number(desde.slice(5, 7)) : null
  function elegirMes(m: number | null) {
    if (m) {
      setDesde(`${anioTablero}-${String(m).padStart(2, '0')}-01`)
      setHasta(finDeMes(anioTablero, m))
    } else {
      setDesde(`${anioTablero}-01-01`)
      setHasta(anioTablero === anioActual() ? hoyLima() : `${anioTablero}-12-31`)
    }
    setVista('lista')
  }
  function irABandeja() {
    setVista('bandeja')
    document.getElementById('movimientos')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <>
      <Encabezado
        titulo="Tesorería"
        descripcion="Economía registra; la Secretaría General aprueba, observa o anula. El saldo solo cuenta lo aprobado."
        acciones={
          <>
            {puedeAprobar && <Boton variante="secundario" onClick={() => setVerCategorias(true)}>🏷️ Categorías</Boton>}
            {tiene('EXPORTAR_REPORTES:VER') && <Boton variante="secundario" cargando={bajandoReporte} onClick={bajarReporte}>Reporte {desde.slice(0, 4)} (Excel)</Boton>}
            {puedeEditar && <Boton onClick={() => setFormulario('nuevo')}>+ Nuevo movimiento</Boton>}
          </>
        }
      />

      <AvisosTesoreria
        pendientes={pendientes.data ?? []}
        revisa={puedeAprobar}
        faltaSaldoInicial={!!r && r.saldoInicial === null}
        verConciliacion={tiene('APORTES:VER')}
        puedeRegistrar={puedeEditar}
        alRevisar={irABandeja}
        alDefinirSaldo={puedeAprobar ? () => setEditandoSaldo(true) : null}
        alRegistrar={() => setFormulario('nuevo')}
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <div className="sm:col-span-2 xl:col-span-1">
          <Cifra
            etiqueta="Saldo en caja"
            valor={!r ? '…' : r.saldoCaja === null ? '—' : enSoles(r.saldoCaja)}
            tono={r?.saldoCaja != null && r.saldoCaja < 0 ? 'mal' : 'neutro'}
            detalle={r && (
              <>
                {r.saldoCaja === null
                  ? `El período termina antes del saldo inicial (${fecha(r.fechaSaldoInicial!)}).`
                  : r.saldoInicial === null
                    ? <span className="text-amber-700">Falta el saldo inicial: sin él no cuadra con el banco.</span>
                    : `Al ${fecha(r.hasta)} · inicial ${enSoles(r.saldoInicial)} (${fecha(r.fechaSaldoInicial!)})`}
                {puedeAprobar && (
                  <button onClick={() => setEditandoSaldo(true)} className="ml-1 font-medium text-marca-700 hover:underline">
                    {r.saldoInicial === null ? 'Definir' : 'Cambiar'}
                  </button>
                )}
              </>
            )}
          />
        </div>
        <Cifra etiqueta="Ingresos aprobados" valor={r ? enSoles(r.ingresos) : '…'} detalle="En el período" />
        <Cifra etiqueta="Egresos aprobados" valor={r ? enSoles(r.egresos) : '…'} detalle="En el período" />
        <Cifra etiqueta="Resultado del período" valor={r ? enSoles(r.saldo) : '…'} tono={r && r.saldo < 0 ? 'mal' : 'bien'} detalle="Ingresos − egresos" />
        <Cifra
          etiqueta="En revisión"
          valor={r ? r.pendientesDeRevision : '…'}
          detalle={r ? `${enSoles(r.montoPendiente)}${r.observados ? ` · ${r.observados} observado(s)` : ''}` : undefined}
          tono={r?.pendientesDeRevision ? 'alerta' : 'neutro'}
        />
      </div>

      <TableroTesoreria anio={anioTablero} mes={mesElegido} categoriaId={categoriaId} alElegirMes={elegirMes}
        alElegirCategoria={(id) => { cambiarFiltro('categoria', id ? String(id) : ''); setVista('lista') }} />

      <span id="movimientos" className="block scroll-mt-4" />
      <Tarjeta
        titulo={puedeAprobar ? (
          <div className="flex flex-wrap items-center gap-3">
            <span>Movimientos</span>
            <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-sm font-medium" role="group" aria-label="Vista">
              <button type="button" aria-pressed={vista === 'bandeja'} onClick={() => setVista('bandeja')}
                className={`flex items-center gap-1.5 rounded-md px-3 py-1 ${vista === 'bandeja' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}`}>
                Por revisar
                {!!pendientes.data?.length && <span className="tabular grid h-[18px] min-w-[18px] place-items-center rounded-full bg-amber-500 px-1 text-[11px] text-white">{pendientes.data.length}</span>}
              </button>
              <button type="button" aria-pressed={vista === 'lista'} onClick={() => setVista('lista')}
                className={`rounded-md px-3 py-1 ${vista === 'lista' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}`}>Todos</button>
            </div>
          </div>
        ) : 'Movimientos'}
        accion={vista === 'bandeja' ? undefined : (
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
        )}
      >
        {vista === 'bandeja' ? (
          pendientes.isLoading ? <Cargando /> : (
            <BandejaRevision
              pendientes={pendientes.data ?? []}
              cerrado={enMesCerrado}
              aprobandoId={aprobar.isPending ? aprobar.variables?.id ?? null : null}
              alAprobar={(m) => aprobar.mutate(m)}
              alObservar={(m) => setAccion({ tipo: 'observar', movimiento: m })}
              alAnular={(m) => setAccion({ tipo: 'anular', movimiento: m })}
            />
          )
        ) : <>
        {categoriaId && (
          <p className="mb-3 flex flex-wrap items-center gap-2 rounded-lg bg-marca-50 px-3 py-2 text-xs text-marca-900">
            Solo la categoría <b>{movimientos.data?.[0]?.categoria ?? 'elegida'}</b>.
            <button type="button" className="font-semibold underline" onClick={() => cambiarFiltro('categoria', '')}>Quitar filtro</button>
          </p>
        )}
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
                  const cerrado = enMesCerrado(m)
                  const enRevision = !cerrado && (m.estado === 'REGISTRADO' || m.estado === 'OBSERVADO')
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
                            m.regimen && NOMBRE_CORTO[m.regimen],
                          ].filter(Boolean).join(' · ')}
                        </p>
                      </td>
                      <td className={`tabular whitespace-nowrap px-2 py-3 text-right align-top font-medium ${m.tipo === 'EGRESO' ? 'text-rose-700' : 'text-emerald-700'}`}>
                        {m.tipo === 'EGRESO' ? '−' : '+'} {enSoles(m.monto)}
                      </td>
                      <td className="px-2 py-3 align-top">
                        <Insignia valor={m.estado} />
                        {cerrado && <span className="ml-1 text-xs text-slate-500" title="Mes cerrado: ya no se modifica">🔒</span>}
                        <NotaEstado m={m} />
                      </td>
                      <td className="whitespace-nowrap px-2 py-3 align-top">
                        {m.tieneComprobante
                          ? <button onClick={() => setViendo(m)} className="text-sm font-medium text-marca-700 hover:underline" title="Ver la boleta o el recibo adjunto">👁 Ver</button>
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
                          {puedeAprobar && !cerrado && m.estado === 'REGISTRADO' && !m.propio && (
                            <>
                              <span title={faltaComprobante(m) ? 'Falta el comprobante: Economía debe adjuntarlo antes de aprobar.' : undefined}>
                                <Boton variante="fantasma" disabled={faltaComprobante(m)} cargando={aprobar.isPending && aprobar.variables?.id === m.id} onClick={() => aprobar.mutate(m)}>Aprobar</Boton>
                              </span>
                              <Boton variante="fantasma" onClick={() => setAccion({ tipo: 'observar', movimiento: m })}>Observar</Boton>
                            </>
                          )}
                          {puedeAprobar && !cerrado && m.estado !== 'ANULADO' && (
                            <Boton variante="fantasma" className="text-red-700 hover:bg-red-50" onClick={() => setAccion({ tipo: 'anular', movimiento: m })}>Anular</Boton>
                          )}
                        </div>
                        {puedeAprobar && !cerrado && m.estado === 'REGISTRADO' && (m.propio || faltaComprobante(m)) && (
                          <p className="mt-1 max-w-56 whitespace-normal text-right text-xs text-slate-500">
                            {m.propio ? 'Lo registraste tú: debe revisarlo otro miembro de la SG.' : 'Falta el comprobante para aprobar.'}
                          </p>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
        </>}
      </Tarjeta>

      <div className="mt-8"><ConsolidadoDiris /></div>
      {tiene('APORTES:VER') && <div className="mt-8"><ConciliacionDiris /></div>}
      {tiene('CIERRE_MENSUAL:VER') && <div className="mt-8"><CierreMensual alCambiar={refrescar} /></div>}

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
      <VistaComprobante movimiento={viendo} alCerrar={() => setViendo(null)} />
      <CategoriasTesoreria abierto={verCategorias} alCerrar={() => setVerCategorias(false)} />
      <DialogoSaldoInicial
        abierto={editandoSaldo}
        alCerrar={() => setEditandoSaldo(false)}
        alGuardar={(si) => {
          setMensaje({ tipo: 'exito', texto: `Saldo inicial guardado: ${enSoles(si.monto)} al ${fecha(si.fecha)}.` })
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

const faltaComprobante = (m: Movimiento) => m.tipo === 'EGRESO' && !m.tieneComprobante

/** El campo observacion guarda el motivo de la última observación o de la anulación; se rotula según el estado. */
function NotaEstado({ m }: { m: Movimiento }) {
  if (!m.observacion) return null
  if (m.estado === 'OBSERVADO') return <p className="mt-1 max-w-56 text-xs text-amber-800"><span className="font-medium">Observación:</span> {m.observacion}</p>
  if (m.estado === 'ANULADO') return <p className="mt-1 max-w-56 text-xs text-slate-500"><span className="font-medium">Motivo:</span> {m.observacion}</p>
  if (m.estado === 'REGISTRADO') {
    return <p className="mt-1 max-w-56 text-xs text-slate-400"><span className="font-medium">Corregido.</span> Observación anterior: {m.observacion}</p>
  }
  return null
}

function DialogoSaldoInicial({ abierto, alCerrar, alGuardar }: { abierto: boolean; alCerrar: () => void; alGuardar: (s: SaldoInicial) => void }) {
  return (
    <Dialogo abierto={abierto} titulo="Saldo inicial" alCerrar={alCerrar}>
      {abierto && <ContenidoSaldoInicial alCerrar={alCerrar} alGuardar={alGuardar} />}
    </Dialogo>
  )
}

function ContenidoSaldoInicial({ alCerrar, alGuardar }: { alCerrar: () => void; alGuardar: (s: SaldoInicial) => void }) {
  const actual = useQuery({
    queryKey: ['saldo-inicial'],
    queryFn: async () => (await api<SaldoInicial | undefined>('/api/tesoreria/saldo-inicial')) ?? null,
  })
  if (actual.isLoading) return <Cargando />
  return <FormularioSaldoInicial actual={actual.data ?? null} alCerrar={alCerrar} alGuardar={alGuardar} />
}

function FormularioSaldoInicial({ actual, alCerrar, alGuardar }: { actual: SaldoInicial | null; alCerrar: () => void; alGuardar: (s: SaldoInicial) => void }) {
  const [fechaSaldo, setFechaSaldo] = useState(actual?.fecha ?? `${anioActual()}-01-01`)
  const [monto, setMonto] = useState(actual ? String(actual.monto) : '')
  const [descripcion, setDescripcion] = useState(actual?.descripcion ?? '')
  const [error, setError] = useState<string | null>(null)

  const guardar = useMutation({
    mutationFn: (datos: { fecha: string; monto: number; descripcion: string | null }) =>
      api<SaldoInicial>('/api/tesoreria/saldo-inicial', { method: 'PUT', body: datos }),
    onSuccess: (si) => { alGuardar(si); alCerrar() },
    onError: (e) => setError(mensajeDeError(e)),
  })

  function enviar(e: FormEvent) {
    e.preventDefault()
    setError(null)
    const valor = Number(monto.replace(',', '.'))
    if (monto.trim() === '' || !(valor >= 0)) {
      setError('Escribe el monto (0 o más), sin separador de miles. Ej.: 1250.50')
      return
    }
    guardar.mutate({ fecha: fechaSaldo, monto: Math.round(valor * 100) / 100, descripcion: descripcion.trim() || null })
  }

  return (
    <form onSubmit={enviar} className="space-y-4">
      <p className="text-sm text-slate-600">
        Es el dinero que el sindicato tenía (caja + cuenta del banco) <strong>al empezar el día</strong> indicado.
        Desde esa fecha, el saldo en caja suma los ingresos y resta los egresos aprobados. Los movimientos con fecha
        anterior ya están incluidos en este monto y no se pueden registrar después.
      </p>
      {actual && <Aviso tipo="info">Actual: {enSoles(actual.monto)} al {fecha(actual.fecha)}. El cambio queda en la auditoría.</Aviso>}
      {error && <Aviso>{error}</Aviso>}
      <div className="grid grid-cols-2 gap-3">
        <Campo etiqueta="Al inicio del día" name="fecha" type="date" max={hoyLima()} value={fechaSaldo} onChange={(e) => setFechaSaldo(e.target.value)} required />
        <Campo etiqueta="Monto (S/)" name="monto" inputMode="decimal" placeholder="0.00" value={monto} onChange={(e) => setMonto(e.target.value)} required />
      </div>
      <Campo etiqueta="Sustento (opcional)" name="descripcion" maxLength={300} placeholder="Ej.: Saldo BBVA según estado de cuenta + caja chica" value={descripcion} onChange={(e) => setDescripcion(e.target.value)} />
      <div className="flex justify-end gap-2">
        <Boton type="button" variante="secundario" onClick={alCerrar}>Cancelar</Boton>
        <Boton type="submit" cargando={guardar.isPending}>Guardar</Boton>
      </div>
    </form>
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
  const [regimen, setRegimen] = useState<Regimen | ''>(existente?.regimen ?? '')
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
    if (categoria?.esCuotaPlanilla && !regimen) {
      setError('Indica si el depósito de la DIRIS es de nombrados o de CAS.')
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
      regimen: categoria?.esCuotaPlanilla && regimen ? regimen : null,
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
      {categoria?.descripcion && <p className="-mt-2 text-xs text-slate-500">{categoria.descripcion}</p>}
      {categoria?.esCuotaPlanilla && (
        <div className="grid grid-cols-2 gap-3 rounded-lg bg-slate-50 p-3 ring-1 ring-slate-200">
          <Selector etiqueta="Mes de planilla" name="periodoMes" value={periodoMes} onChange={(e) => setPeriodoMes(Number(e.target.value))}>
            {MESES_LARGOS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
          </Selector>
          <Campo etiqueta="Año" name="periodoAnio" type="number" min={2024} max={2100} value={periodoAnio} onChange={(e) => setPeriodoAnio(Number(e.target.value))} />
          <fieldset className="col-span-2">
            <legend className="mb-1 block text-sm font-medium text-slate-700">Régimen del depósito</legend>
            <div className="grid grid-cols-2 gap-2">
              {REGIMENES.map((r) => (
                <label key={r.valor} className={`flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm ring-1 ${regimen === r.valor ? 'bg-white font-medium text-marca-800 ring-2 ring-marca-600' : 'bg-white text-slate-700 ring-slate-300'}`}>
                  <input type="radio" name="regimen" value={r.valor} checked={regimen === r.valor} onChange={() => setRegimen(r.valor)} className="accent-marca-700" />
                  {r.nombre}
                </label>
              ))}
            </div>
          </fieldset>
          <p className="col-span-2 text-xs text-slate-500">La DIRIS deposita por separado a nombrados y a CAS: registra cada depósito con su régimen. Se compara con los aportes de ese mes de los afiliados de ese régimen.</p>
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
  const anios = useAnios()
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
            {anios.map((a) => <option key={a} value={a}>{a}</option>)}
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
            <p className={`tabular font-semibold ${colorDiferencia(c.data.diferencia)}`}>{enSoles(c.data.diferencia)}</p>
          </div>
        </div>
      )}
      {c.data && <TablaRegimen filas={c.data.porRegimen} sinRegimen={c.data.depositoSinRegimen} />}
    </Tarjeta>
  )
}

function colorDiferencia(d: number) {
  return d < 0 ? 'text-red-700' : d > 0 ? 'text-amber-700' : 'text-emerald-700'
}

/** Esperado, recibido y diferencia de nombrados y CAS por separado. */
function TablaRegimen({ filas, sinRegimen }: { filas: ConciliacionRegimen[]; sinRegimen: number }) {
  return (
    <div className="mt-4 overflow-x-auto">
      <table className="min-w-full text-sm">
        <thead className="text-left text-xs uppercase tracking-wide text-slate-500">
          <tr>
            <th className="py-2 pr-3">Régimen</th><th className="px-3 py-2 text-right">Aportes</th><th className="px-3 py-2 text-right">Esperado</th>
            <th className="px-3 py-2 text-right">Recibido</th><th className="px-3 py-2 text-right">Diferencia</th><th className="py-2 pl-3"><span className="sr-only">Situación</span></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {filas.map((f) => (
            <tr key={f.regimen}>
              <td className="py-2 pr-3 font-medium">{REGIMENES.find((r) => r.valor === f.regimen)?.nombre ?? f.regimen}</td>
              <td className="tabular px-3 py-2 text-right text-slate-600">{f.aportes}</td>
              <td className="tabular px-3 py-2 text-right">{enSoles(f.esperado)}</td>
              <td className="tabular px-3 py-2 text-right">{f.situacion === 'SIN_DEPOSITO' ? <span className="text-slate-400">—</span> : enSoles(f.depositado)}</td>
              <td className={`tabular px-3 py-2 text-right font-medium ${f.situacion === 'SIN_DEPOSITO' ? 'text-slate-400' : colorDiferencia(f.diferencia)}`}>{f.situacion === 'SIN_DEPOSITO' ? '—' : enSoles(f.diferencia)}</td>
              <td className="py-2 pl-3"><Insignia valor={f.situacion} /></td>
            </tr>
          ))}
        </tbody>
      </table>
      {sinRegimen > 0 && (
        <p className="mt-2 text-xs text-slate-500">
          Hay {enSoles(sinRegimen)} en depósitos registrados sin régimen: cuentan en el total, pero no en esta tabla. Edítalos e indica si son de nombrados o de CAS.
        </p>
      )}
    </div>
  )
}

/** Una línea por régimen para la tabla de cierres. */
function ResumenRegimen({ m }: { m: EstadoMes }) {
  return (
    <div className="space-y-1">
      {m.porRegimen.map((f) => (
        <div key={f.regimen} className="flex items-center gap-2 whitespace-nowrap">
          <span className="w-16 text-xs text-slate-500">{NOMBRE_CORTO[f.regimen]}</span>
          <Insignia valor={f.situacion} />
          <span className="tabular text-xs text-slate-500">
            {f.situacion === 'SIN_DEPOSITO' ? `esperado ${enSoles(f.esperado)}`
              : f.situacion === 'CUADRA' ? enSoles(f.depositado)
                : `${enSoles(f.depositado)} de ${enSoles(f.esperado)} (${f.diferencia > 0 ? '+' : ''}${enSoles(f.diferencia)})`}
          </span>
        </div>
      ))}
    </div>
  )
}

type EstadoMes = {
  anio: number
  mes: number
  cerrado: boolean
  cerradoEn: string | null
  cerradoPor: string | null
  observacion: string | null
  movimientosEnRevision: number
  aportesRegistrados: number
  conciliacion: Conciliacion['situacion']
  diferencia: number
  sePuedeCerrar: boolean
  motivoNoSePuede: string | null
  esperado: number
  depositado: number
  porRegimen: ConciliacionRegimen[]
}

function CierreMensual({ alCambiar }: { alCambiar: () => void }) {
  const { tiene } = useAuth()
  const qc = useQueryClient()
  const puedeCerrar = tiene('CIERRE_MENSUAL:EDITAR')
  const [anio, setAnio] = useState(anioActual())
  const anios = useAnios()
  const [accion, setAccion] = useState<{ tipo: 'cerrar' | 'reabrir'; mes: EstadoMes } | null>(null)
  const [texto, setTexto] = useState('')
  const [error, setError] = useState<string | null>(null)
  const meses = useQuery({ queryKey: ['cierres', anio], queryFn: () => api<EstadoMes[]>(`/api/cierres/${anio}`) })

  const ejecutar = useMutation({
    mutationFn: () => accion!.tipo === 'cerrar'
      ? api(`/api/cierres/${anio}/${accion!.mes.mes}`, { method: 'POST', body: { observacion: texto.trim() || null } })
      : api(`/api/cierres/${anio}/${accion!.mes.mes}/reabrir`, { method: 'POST', body: { motivo: texto.trim() } }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['cierres', anio] })
      qc.invalidateQueries({ queryKey: ['aportes'] })
      alCambiar()
      cerrar()
    },
    onError: (e) => setError(mensajeDeError(e)),
  })
  function cerrar() { setAccion(null); setTexto(''); setError(null) }
  const exigeTexto = accion?.tipo === 'reabrir' || (accion?.tipo === 'cerrar' && accion.mes.conciliacion !== 'CUADRA')

  return (
    <Tarjeta
      titulo="Cierre mensual"
      accion={<Selector aria-label="Año" value={anio} onChange={(e) => setAnio(Number(e.target.value))}>
        {anios.map((a) => <option key={a} value={a}>{a}</option>)}
      </Selector>}
    >
      <p className="mb-4 text-sm text-slate-600">
        Un mes cerrado ya no admite cambios en sus aportes (mes de planilla) ni en los movimientos con fecha en ese mes.
        Para cerrar, no debe quedar ningún movimiento del mes en revisión. Solo la Secretaría General cierra o reabre.
      </p>
      {meses.isLoading && <Cargando />}
      {meses.error && <Aviso>{mensajeDeError(meses.error)}</Aviso>}
      {!!meses.data?.length && (
        <div className="-mx-5 overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="text-left text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-2">Mes</th><th className="px-2 py-2">Estado</th><th className="px-2 py-2">En revisión</th>
                <th className="px-2 py-2">Conciliación DIRIS (recibido de lo esperado)</th><th className="px-5 py-2"><span className="sr-only">Acciones</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {meses.data.map((m) => (
                <tr key={m.mes}>
                  <td className="px-5 py-2.5 font-medium">{MESES_LARGOS[m.mes - 1]}</td>
                  <td className="px-2 py-2.5">
                    {m.cerrado
                      ? <span title={`${m.cerradoPor ?? ''}${m.observacion ? ` · ${m.observacion}` : ''}`} className="text-slate-700">🔒 Cerrado {m.cerradoEn ? fecha(m.cerradoEn.slice(0, 10)) : ''}</span>
                      : <span className="text-slate-500">Abierto</span>}
                  </td>
                  <td className={`tabular px-2 py-2.5 ${m.movimientosEnRevision ? 'font-medium text-amber-700' : 'text-slate-400'}`}>{m.movimientosEnRevision}</td>
                  <td className="px-2 py-2.5"><ResumenRegimen m={m} /></td>
                  <td className="whitespace-nowrap px-5 py-2.5 text-right">
                    {puedeCerrar && !m.cerrado && (
                      <span title={m.motivoNoSePuede ?? undefined}>
                        <Boton variante="fantasma" disabled={!m.sePuedeCerrar} onClick={() => setAccion({ tipo: 'cerrar', mes: m })}>Cerrar mes</Boton>
                      </span>
                    )}
                    {puedeCerrar && m.cerrado && <Boton variante="fantasma" className="text-slate-500" onClick={() => setAccion({ tipo: 'reabrir', mes: m })}>Reabrir</Boton>}
                    {!m.cerrado && !m.sePuedeCerrar && m.motivoNoSePuede && <p className="mt-1 max-w-64 whitespace-normal text-right text-xs text-slate-400">{m.motivoNoSePuede}</p>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Dialogo abierto={accion !== null} titulo={accion?.tipo === 'reabrir' ? 'Reabrir mes' : 'Cerrar mes'} alCerrar={cerrar}>
        {accion && (
          <form onSubmit={(e) => { e.preventDefault(); setError(null); ejecutar.mutate() }} className="space-y-4">
            <p className="text-sm text-slate-600">
              {accion.tipo === 'cerrar'
                ? `Al cerrar ${MESES_LARGOS[accion.mes.mes - 1]} ${anio}, nadie podrá cambiar sus aportes ni sus movimientos hasta que la Secretaría General lo reabra.`
                : `Al reabrir ${MESES_LARGOS[accion.mes.mes - 1]} ${anio}, se podrán volver a cambiar sus aportes y movimientos. Ciérralo de nuevo al terminar la corrección.`}
            </p>
            {accion.tipo === 'cerrar' && accion.mes.conciliacion !== 'CUADRA' && (
              <Aviso tipo="info">
                La conciliación del depósito DIRIS no cuadra:{' '}
                {accion.mes.porRegimen.filter((f) => f.situacion !== 'CUADRA').map((f) => `${NOMBRE_CORTO[f.regimen]} ${f.situacion === 'SIN_DEPOSITO' ? 'sin depósito' : enSoles(f.diferencia)}`).join(' · ')}
                {accion.mes.porRegimen.every((f) => f.situacion === 'CUADRA') && enSoles(accion.mes.diferencia)}. Explica la diferencia para cerrar.
              </Aviso>
            )}
            {error && <Aviso>{error}</Aviso>}
            <textarea aria-label={accion.tipo === 'reabrir' ? 'Motivo' : 'Observación'} rows={3} maxLength={500} value={texto} onChange={(e) => setTexto(e.target.value)}
              placeholder={accion.tipo === 'reabrir' ? 'Motivo de la reapertura' : 'Observación (opcional si la conciliación cuadra)'}
              className="block w-full rounded-lg border-0 px-3 py-2 text-sm shadow-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-marca-600" />
            <div className="flex justify-end gap-2">
              <Boton type="button" variante="secundario" onClick={cerrar}>Cancelar</Boton>
              <Boton type="submit" variante={accion.tipo === 'reabrir' ? 'peligro' : 'primario'} cargando={ejecutar.isPending} disabled={exigeTexto && texto.trim().length < 10}>
                {accion.tipo === 'reabrir' ? 'Reabrir' : 'Cerrar mes'}
              </Boton>
            </div>
          </form>
        )}
      </Dialogo>
    </Tarjeta>
  )
}

/** Años con datos (aportes, depósitos DIRIS o consolidado) y el actual, el más reciente primero. */
function useAnios(): number[] {
  const q = useQuery({ queryKey: ['consolidado-anios'], queryFn: () => api<number[]>('/api/consolidado/anios'), staleTime: 5 * 60_000 })
  return Array.from(new Set([...(q.data ?? []), anioActual(), anioActual() - 1])).sort((a, b) => b - a)
}
