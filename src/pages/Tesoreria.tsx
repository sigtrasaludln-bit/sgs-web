import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useRef, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router'
import AvisosTesoreria from '../components/AvisosTesoreria'
import BandejaRevision from '../components/BandejaRevision'
import CategoriasTesoreria from '../components/CategoriasTesoreria'
import ConsolidadoDiris from '../components/ConsolidadoDiris'
import RevisionGastosSG from '../components/RevisionGastosSG'
import type { DepositoPrecarga } from '../components/ControlMensual'
import TableroTesoreria from '../components/TableroTesoreria'
import VistaComprobante from '../components/VistaComprobante'
import { Aviso, Boton, Campo, Cargando, Cifra, Dialogo, Encabezado, Insignia, Selector, Tarjeta, Vacio } from '../components/ui'
import { useMensaje } from '../components/Toasts'
import { api, descargar, mensajeDeError } from '../lib/api'
import { useAuth } from '../lib/auth'
import { registro, revision, verboRevision } from '../lib/quien'
import { textoLoRevisa, useRevisoresGastosSg } from '../lib/revisoresGastosSg'
import { anioActual, enSoles, fecha, hoyLima, MESES_LARGOS } from '../lib/formato'
import type { Categoria, Conciliacion, Movimiento, MovimientoRequest, Regimen, ResumenTesoreria, SaldoInicial } from '../lib/tipos'

const REGIMENES: { valor: Regimen; nombre: string }[] = [
  { valor: 'DL 276', nombre: 'Nombrado (DL 276)' },
  { valor: 'DL 1057', nombre: 'CAS (DL 1057)' },
]
const NOMBRE_CORTO: Record<Regimen, string> = { 'DL 276': 'Nombrado', 'DL 1057': 'CAS' }

type Accion = { tipo: 'observar' | 'anular'; movimiento: Movimiento }

export default function Tesoreria() {
  const { tiene } = useAuth()
  // Quien no ve toda la Tesorería pero puede registrar gastos del personal (GASTOS:EDITAR): solo «Mis gastos»
  if (!tiene('TESORERIA:VER')) return <MisGastos />
  return <TesoreriaCompleta />
}

function TesoreriaCompleta() {
  const { tiene } = useAuth()
  const qc = useQueryClient()
  const puedeEditar = tiene('TESORERIA:EDITAR')
  const puedeAprobar = tiene('TESORERIA:APROBAR')
  // Ve la Tesorería sin poder registrar todo: registra y corrige solo sus gastos operativos (movilidad, alimentación…)
  const soloGastos = !puedeEditar && tiene('GASTOS:EDITAR')
  // Lo que registra quien aprueba (la SG) lo revisa el cargo con «Revisar gastos de la SG»
  const revisores = useRevisoresGastosSg(puedeAprobar)
  const [params, setParams] = useSearchParams()
  const estado = params.get('estado') ?? ''
  const tipo = params.get('tipo') ?? ''
  const categoriaId = params.get('categoria') ? Number(params.get('categoria')) : null
  // Lista normal o bandeja de revisión (solo para quien aprueba)
  const [vista, setVista] = useState<'lista' | 'bandeja'>('lista')
  const [desde, setDesde] = useState(`${anioActual()}-01-01`)
  const [hasta, setHasta] = useState(hoyLima())
  const [formulario, setFormulario] = useState<Movimiento | 'nuevo' | DepositoPrecarga | null>(null)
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
            {(puedeEditar || soloGastos) && <Boton onClick={() => setFormulario('nuevo')}>{puedeEditar ? '+ Nuevo movimiento' : '+ Registrar gasto'}</Boton>}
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

      {/* Segundo aprobador: los gastos que registró la Secretaría General */}
      {tiene('GASTOS_SG:APROBAR') && !puedeAprobar && <RevisionGastosSG />}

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
              notaPropio={textoLoRevisa(revisores)}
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
                        <p className="mt-1 text-xs text-slate-500">
                          Registró: <span className="font-medium text-slate-700">{registro(m)}</span>
                          {revision(m) && <> · {verboRevision(m)}: <span className="font-medium text-slate-700">{revision(m)}</span></>}
                        </p>
                        {m.depositoAdicional && (
                          <p className="mt-1 text-xs text-amber-800"><span className="mr-1 rounded-md bg-amber-100 px-1.5 py-0.5 font-semibold">Depósito adicional</span>{m.motivoAdicional}</p>
                        )}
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
                        {(puedeEditar || (soloGastos && m.propio)) && enRevision && (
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
                          {(puedeEditar || (soloGastos && m.propio)) && enRevision && <Boton variante="fantasma" onClick={() => setFormulario(m)}>Corregir</Boton>}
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
                            {m.propio ? textoLoRevisa(revisores) : 'Falta el comprobante para aprobar.'}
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

      {/* Consolidado DIRIS + control mensual (3 pasos, cierre del mes). Reemplaza a «Conciliación DIRIS» y «Cierre mensual». */}
      <div id="control-mensual" className="mt-8">
        <ConsolidadoDiris alCambiar={refrescar} alRegistrarDeposito={(p) => setFormulario(p)} />
      </div>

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
        soloGastos={soloGastos}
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

/**
 * «Mis gastos operativos»: para quien no ve toda la Tesorería (GASTOS:EDITAR sin TESORERIA:VER).
 * Registra egresos de movilidad, alimentación y similares, adjunta el comprobante y corrige lo observado.
 * No ve saldos ni movimientos de otros; la Secretaría General aprueba.
 */
function MisGastos() {
  const { tiene } = useAuth()
  const qc = useQueryClient()
  const setMensaje = useMensaje()
  const archivoRef = useRef<HTMLInputElement>(null)
  const [paraComprobante, setParaComprobante] = useState<Movimiento | null>(null)
  const [formulario, setFormulario] = useState<Movimiento | 'nuevo' | null>(null)
  const [viendo, setViendo] = useState<Movimiento | null>(null)
  const mios = useQuery({ queryKey: ['movimientos', 'mios'], queryFn: () => api<Movimiento[]>('/api/tesoreria/movimientos/mios') })
  const refrescar = () => qc.invalidateQueries({ queryKey: ['movimientos'] })
  const subir = useMutation({
    mutationFn: ({ m, archivo }: { m: Movimiento; archivo: File }) => {
      const datos = new FormData()
      datos.append('archivo', archivo)
      return api<Movimiento>(`/api/tesoreria/movimientos/${m.id}/comprobante`, { method: 'POST', body: datos })
    },
    onSuccess: (m) => { setMensaje({ tipo: 'exito', texto: `Comprobante adjuntado al gasto #${m.id}.` }); refrescar() },
    onError: (e) => setMensaje({ tipo: 'error', texto: mensajeDeError(e) }),
  })

  const lista = mios.data ?? []
  const anio = String(anioActual())
  const suma = (l: Movimiento[]) => l.reduce((t, m) => t + Number(m.monto), 0)
  const enRevision = lista.filter((m) => m.estado === 'REGISTRADO')
  const observados = lista.filter((m) => m.estado === 'OBSERVADO')
  const aprobados = lista.filter((m) => m.estado === 'APROBADO' && m.fecha.startsWith(anio))
  const sinComprobante = lista.filter((m) => (m.estado === 'REGISTRADO' || m.estado === 'OBSERVADO') && faltaComprobante(m))

  return (
    <>
      <Encabezado
        titulo="Mis gastos operativos"
        descripcion="Registra tus gastos de movilidad, alimentación y similares. La Secretaría General los revisa y los aprueba con su comprobante."
        acciones={<Boton onClick={() => setFormulario('nuevo')}>+ Registrar gasto</Boton>}
      />
      {tiene('GASTOS_SG:APROBAR') && <RevisionGastosSG />}
      {observados.length > 0 && <div className="mb-4"><Aviso>Tienes {observados.length} gasto{observados.length === 1 ? '' : 's'} observado{observados.length === 1 ? '' : 's'}: lee la observación, corrígelo y vuelve a enviarlo.</Aviso></div>}
      {sinComprobante.length > 0 && <div className="mb-4"><Aviso tipo="info">Falta el comprobante en {sinComprobante.length} gasto{sinComprobante.length === 1 ? '' : 's'}: sin él la Secretaría General no puede aprobarlo.</Aviso></div>}

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Cifra etiqueta="En revisión" valor={mios.data ? enSoles(suma(enRevision)) : '…'} detalle={`${enRevision.length} por aprobar`} tono={enRevision.length ? 'alerta' : 'neutro'} />
        <Cifra etiqueta="Observados" valor={mios.data ? observados.length : '…'} detalle="Corrígelos y reenvíalos" tono={observados.length ? 'mal' : 'neutro'} />
        <Cifra etiqueta={`Aprobados en ${anio}`} valor={mios.data ? enSoles(suma(aprobados)) : '…'} detalle={`${aprobados.length} gasto${aprobados.length === 1 ? '' : 's'}`} tono="bien" />
      </div>

      <Tarjeta titulo="Mis registros">
        {mios.isLoading && <Cargando />}
        {mios.error && <Aviso>{mensajeDeError(mios.error)}</Aviso>}
        {mios.data?.length === 0 && <Vacio>Aún no registras gastos. Usa «+ Registrar gasto» y luego adjunta la boleta o recibo.</Vacio>}
        {!!lista.length && (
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
                {lista.map((m) => {
                  const enRev = m.estado === 'REGISTRADO' || m.estado === 'OBSERVADO'
                  return (
                    <tr key={m.id} className={m.estado === 'ANULADO' ? 'text-slate-400' : ''}>
                      <td className="tabular whitespace-nowrap px-5 py-3 align-top">{fecha(m.fecha)}<span className="block text-xs text-slate-400">#{m.id}</span></td>
                      <td className="px-2 py-3 align-top">
                        <span className="font-medium text-slate-800">{m.categoria}</span>
                        <p className="mt-1 text-slate-600">{m.descripcion}</p>
                        {m.numeroComprobante && <p className="text-xs text-slate-400">N.° {m.numeroComprobante}</p>}
                      </td>
                      <td className={`tabular whitespace-nowrap px-2 py-3 text-right align-top font-medium ${m.tipo === 'EGRESO' ? 'text-rose-700' : 'text-emerald-700'}`}>{m.tipo === 'EGRESO' ? '−' : '+'} {enSoles(m.monto)}</td>
                      <td className="px-2 py-3 align-top"><Insignia valor={m.estado} /><NotaEstado m={m} />{revision(m) && <p className="mt-1 max-w-56 text-xs text-slate-500">{verboRevision(m)}: {revision(m)}</p>}</td>
                      <td className="whitespace-nowrap px-2 py-3 align-top">
                        {m.tieneComprobante
                          ? <button onClick={() => setViendo(m)} className="text-sm font-medium text-marca-700 hover:underline">👁 Ver</button>
                          : <span className={`text-xs ${m.tipo === 'EGRESO' ? 'text-red-600' : 'text-slate-400'}`}>{m.tipo === 'EGRESO' ? 'Falta' : 'Opcional'}</span>}
                        {enRev && (
                          <button onClick={() => { setParaComprobante(m); archivoRef.current?.click() }} disabled={subir.isPending}
                            className="ml-3 text-sm font-medium text-marca-700 hover:underline disabled:opacity-50">
                            {m.tieneComprobante ? 'Cambiar' : 'Adjuntar'}
                          </button>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3 text-right align-top">
                        {enRev && m.tipo === 'EGRESO' && <Boton variante="fantasma" onClick={() => setFormulario(m)}>Corregir</Boton>}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </Tarjeta>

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
        soloGastos
        alCerrar={() => setFormulario(null)}
        alGuardar={(m, nuevo) => {
          setMensaje({ tipo: 'exito', texto: nuevo ? `Gasto #${m.id} registrado. Adjunta el comprobante para que la Secretaría General pueda aprobarlo.` : `Gasto #${m.id} corregido y enviado otra vez a revisión.` })
          refrescar()
        }}
      />
      <VistaComprobante movimiento={viendo} alCerrar={() => setViendo(null)} />
    </>
  )
}

/**
 * Aviso de depósito DIRIS repetido: ya hay otro (no anulado) para el mismo mes de planilla y régimen.
 * Si es el mismo registrado dos veces, se cancela; si es otro (reintegro, complemento), se confirma con motivo.
 * El servidor aplica la misma regla.
 */
function AvisoDepositoRepetido({ otros, periodoAnio, periodoMes, regimen, monto, esperado, aportes, adicional, setAdicional, motivo, setMotivo }: {
  otros: Movimiento[]; periodoAnio: number; periodoMes: number; regimen: Regimen; monto: number
  esperado: number | null; aportes: number | null
  adicional: boolean; setAdicional: (v: boolean) => void; motivo: string; setMotivo: (v: string) => void
}) {
  const depositado = otros.reduce((t, o) => t + Number(o.monto), 0) + monto
  const planilla = `${MESES_LARGOS[periodoMes - 1].toLowerCase()} ${periodoAnio} · ${NOMBRE_CORTO[regimen]}`
  const ids = otros.map((o) => `#${o.id}`).join(', ')
  return (
    <div className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-amber-300" role="alert">
      <p className="flex items-center gap-2 font-semibold">⚠️ Ya hay {otros.length === 1 ? 'un depósito' : `${otros.length} depósitos`} de la DIRIS para la planilla de {planilla}</p>
      <ul className="mt-2 space-y-1.5">
        {otros.map((o) => (
          <li key={o.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg bg-white px-3 py-2 text-slate-800 ring-1 ring-amber-200">
            <b>#{o.id}</b><span>Depositado el {fecha(o.fecha)}</span><Insignia valor={o.estado} />
            <span className="tabular ml-auto font-semibold">{enSoles(o.monto)}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3">Si guardas este también, la conciliación de ese mes quedaría así:</p>
      <div className="mt-2 grid grid-cols-3 gap-2">
        <div className="rounded-lg bg-white px-3 py-2 ring-1 ring-amber-200"><small className="block text-xs">Esperado{aportes != null ? ` (${aportes} aporte${aportes === 1 ? '' : 's'} ${NOMBRE_CORTO[regimen]})` : ''}</small><b className="tabular text-slate-900">{esperado != null ? enSoles(esperado) : '—'}</b></div>
        <div className="rounded-lg bg-white px-3 py-2 ring-1 ring-amber-200"><small className="block text-xs">Depositado (con este)</small><b className="tabular text-slate-900">{enSoles(depositado)}</b></div>
        <div className="rounded-lg bg-white px-3 py-2 ring-1 ring-amber-200"><small className="block text-xs">Diferencia</small><b className="tabular text-red-700">{esperado != null ? `${depositado - esperado >= 0 ? '+' : '−'} ${enSoles(Math.abs(depositado - esperado))}` : '—'}</b></div>
      </div>
      <p className="mt-3">¿Es el mismo depósito registrado dos veces? Cancela. Si de verdad es otro depósito (un reintegro o complemento de la DIRIS), confírmalo:</p>
      <label className="mt-2 flex items-start gap-2 font-medium text-slate-900">
        <input type="checkbox" checked={adicional} onChange={(e) => setAdicional(e.target.checked)} className="mt-0.5 size-4 accent-marca-700" />
        Sí, es un depósito adicional de la DIRIS, distinto de {ids}
      </label>
      {adicional && (
        <textarea rows={2} maxLength={300} value={motivo} onChange={(e) => setMotivo(e.target.value)} autoFocus aria-label="Motivo del depósito adicional"
          placeholder="Explica por qué (obligatorio). Ej.: la DIRIS depositó aparte los descuentos de 3 afiliados que faltaron en el reporte de planilla."
          className="mt-2 block w-full rounded-lg border-0 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-marca-600" />
      )}
    </div>
  )
}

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

function FormularioMovimiento({ movimiento, soloGastos = false, alCerrar, alGuardar }: {
  /** 'nuevo', un movimiento a corregir, o un depósito de la DIRIS ya escrito desde el control mensual */
  movimiento: Movimiento | 'nuevo' | DepositoPrecarga | null
  /** Solo las categorías de gastos operativos del personal (quien no tiene TESORERIA:EDITAR) */
  soloGastos?: boolean
  alCerrar: () => void
  alGuardar: (m: Movimiento, nuevo: boolean) => void
}) {
  const abierto = movimiento !== null
  const existente = movimiento && movimiento !== 'nuevo' && 'id' in movimiento ? movimiento : null
  const precarga = movimiento && movimiento !== 'nuevo' && !('id' in movimiento) ? movimiento : null
  return (
    <Dialogo abierto={abierto} titulo={existente ? `Corregir ${soloGastos ? 'gasto' : 'movimiento'} #${existente.id}` : precarga ? 'Registrar depósito de la DIRIS' : soloGastos ? 'Registrar gasto operativo' : 'Nuevo movimiento'} alCerrar={alCerrar}>
      <ContenidoFormulario key={existente?.id ?? (precarga ? `${precarga.periodoAnio}-${precarga.periodoMes}-${precarga.regimen}` : 'nuevo')}
        existente={existente} precarga={precarga} soloGastos={soloGastos} alCerrar={alCerrar} alGuardar={alGuardar} />
    </Dialogo>
  )
}

function ContenidoFormulario({ existente, precarga, soloGastos, alCerrar, alGuardar }: {
  existente: Movimiento | null
  precarga: DepositoPrecarga | null
  soloGastos: boolean
  alCerrar: () => void
  alGuardar: (m: Movimiento, nuevo: boolean) => void
}) {
  const categorias = useQuery({ queryKey: ['categorias'], queryFn: () => api<Categoria[]>('/api/tesoreria/categorias'), staleTime: 300_000 })
  const [categoriaElegida, setCategoriaId] = useState<number | ''>(existente?.categoriaId ?? '')
  // Depósito desde el control mensual: la categoría de cuotas por planilla, sin tener que elegirla
  const categoriaId = categoriaElegida !== '' ? categoriaElegida
    : precarga ? categorias.data?.find((c) => c.esCuotaPlanilla && c.activo)?.id ?? '' : ''
  const [fechaMov, setFechaMov] = useState(existente?.fecha ?? hoyLima())
  const [monto, setMonto] = useState(existente ? String(existente.monto) : precarga ? precarga.monto.toFixed(2) : '')
  const [descripcion, setDescripcion] = useState(existente?.descripcion ?? precarga?.descripcion ?? '')
  const [numero, setNumero] = useState(existente?.numeroComprobante ?? '')
  const [periodoAnio, setPeriodoAnio] = useState(existente?.periodoAnio ?? precarga?.periodoAnio ?? anioActual())
  const [periodoMes, setPeriodoMes] = useState(existente?.periodoMes ?? precarga?.periodoMes ?? Math.max(1, Number(hoyLima().slice(5, 7)) - 1))
  const [regimen, setRegimen] = useState<Regimen | ''>(existente?.regimen ?? precarga?.regimen ?? '')
  const [error, setError] = useState<string | null>(null)
  // Depósito DIRIS repetido: si ya hay otro para ese mes de planilla y régimen, se confirma como adicional con motivo
  const [adicional, setAdicional] = useState(existente?.depositoAdicional ?? false)
  const [motivoAdicional, setMotivoAdicional] = useState(existente?.motivoAdicional ?? '')

  const categoria = categorias.data?.find((c) => c.id === categoriaId)
  const esDeposito = !!categoria?.esCuotaPlanilla && !!regimen
  const yaRegistrados = useQuery({
    queryKey: ['depositos-diris', periodoAnio, periodoMes, regimen],
    queryFn: () => api<Movimiento[]>(`/api/tesoreria/depositos-diris?anio=${periodoAnio}&mes=${periodoMes}&regimen=${encodeURIComponent(regimen)}`),
    enabled: esDeposito,
  })
  const otros = esDeposito ? (yaRegistrados.data ?? []).filter((o) => o.id !== existente?.id) : []
  const repetido = otros.length > 0
  const conciliacion = useQuery({
    queryKey: ['conciliacion', periodoAnio, periodoMes],
    queryFn: () => api<Conciliacion>(`/api/tesoreria/conciliacion/${periodoAnio}/${periodoMes}`),
    enabled: repetido, retry: false,
  })
  const delRegimen = conciliacion.data?.porRegimen?.find((r) => r.regimen === regimen)
  const faltaConfirmar = repetido && !(adicional && motivoAdicional.trim().length >= 10)
  const visibles = (categorias.data ?? []).filter((c) => (c.activo || c.id === existente?.categoriaId)
    && (!soloGastos || (c.tipo === 'EGRESO' && c.gastoPersonal)))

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
      depositoAdicional: repetido ? adicional : null,
      motivoAdicional: repetido && adicional ? motivoAdicional.trim() : null,
    })
  }

  if (categorias.isLoading) return <Cargando />

  return (
    <form onSubmit={enviar} className="space-y-4">
      {existente?.observacion && existente.estado === 'OBSERVADO' && <Aviso tipo="info">Observación de la SG: {existente.observacion}</Aviso>}
      {soloGastos && !existente && <Aviso tipo="info">Registra tus gastos de <b>movilidad, alimentación</b> y similares. Quedan en revisión: la Secretaría General los aprueba cuando adjuntas el comprobante (boleta, recibo o foto).</Aviso>}
      {precarga && <Aviso tipo="info">Datos tomados del control mensual. Revisa el monto con la boleta, pon la <b>fecha del depósito</b> y el <b>N.° de operación</b>. Queda en revisión de la Secretaría General.</Aviso>}
      {error && <Aviso>{error}</Aviso>}
      <Selector etiqueta="Categoría" name="categoria" value={categoriaId} onChange={(e) => setCategoriaId(e.target.value ? Number(e.target.value) : '')} required>
        <option value="">Elige…</option>
        {!soloGastos && (
          <optgroup label="Ingresos">
            {visibles.filter((c) => c.tipo === 'INGRESO').map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
          </optgroup>
        )}
        <optgroup label={soloGastos ? 'Gastos operativos' : 'Egresos'}>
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
      {repetido && (
        <AvisoDepositoRepetido otros={otros} periodoAnio={periodoAnio} periodoMes={periodoMes} regimen={regimen as Regimen}
          monto={Number(monto.replace(',', '.')) || 0} esperado={delRegimen ? delRegimen.esperado : null} aportes={delRegimen?.aportes ?? null}
          adicional={adicional} setAdicional={setAdicional} motivo={motivoAdicional} setMotivo={setMotivoAdicional} />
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
        <Boton type="submit" cargando={guardar.isPending} disabled={faltaConfirmar}>{existente ? 'Guardar y reenviar' : 'Registrar'}</Boton>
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
