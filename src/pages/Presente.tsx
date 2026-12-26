import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router'
import AvanceEntrega from '../components/AvanceEntrega'
import { FiltroLista } from '../components/FiltroLista'
import { useToast } from '../components/Toasts'
import { Aviso, Boton, Cargando, Cifra, Dialogo, Encabezado, Insignia, Selector, Tarjeta, Vacio } from '../components/ui'
import { api, descargar, mensajeDeError } from '../lib/api'
import { useAuth } from '../lib/auth'
import { anioActual, documento, enSoles, fecha, fechaHora, MESES } from '../lib/formato'
import type { EstadoPresente, MesPresente, MotivoNoRecibe, Presente as FilaPresente, ReglaPresente, ResumenPresente } from '../lib/tipos'

const MOTIVOS: { valor: MotivoNoRecibe; texto: string; clase: string }[] = [
  { valor: 'DEUDA_VENCIDA', texto: 'No pagó a tiempo', clase: 'bg-amber-50 text-amber-800 ring-amber-600/20' },
  { valor: 'SIN_APORTES', texto: 'Sin aportes', clase: 'bg-red-50 text-red-700 ring-red-600/20' },
  { valor: 'AFILIACION_TARDIA', texto: 'Afiliado tarde', clase: 'bg-sky-50 text-sky-800 ring-sky-600/20' },
  { valor: 'DESAFILIADO', texto: 'Desafiliado', clase: 'bg-slate-100 text-slate-700 ring-slate-500/20' },
]

/** Se puede exonerar a quien debe, y también a quien no pagó a tiempo (la SG evalúa los casos especiales). */
const exonerable = (p: FilaPresente) => p.estado === 'DEBE' || p.motivoNoRecibe === 'DEUDA_VENCIDA'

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
  // Desde Inicio se puede llegar con ?eess=… : se abre «Por entregar» de ese establecimiento
  const [params] = useSearchParams()
  const eessInicial = params.get('eess')
  const [filtro, setFiltro] = useState<Filtro>(eessInicial ? 'POR_ENTREGAR' : 'TODOS')
  const [eessSel, setEessSel] = useState<string[]>(eessInicial ? [eessInicial] : [])
  const [entregar, setEntregar] = useState<FilaPresente | null>(null)
  const [anular, setAnular] = useState<FilaPresente | null>(null)
  const puedeEntregar = tiene('PRESENTE_ENTREGA:EDITAR')
  const [texto, setTexto] = useState('')
  const [exonerar, setExonerar] = useState<FilaPresente | null>(null)
  const [descargando, setDescargando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [modoEntrega, setModoEntrega] = useState(false)

  const [motivoSel, setMotivoSel] = useState<MotivoNoRecibe | null>(null)
  const regla = useQuery({ queryKey: ['presente-regla', anio], queryFn: () => api<ReglaPresente>(`/api/presente/${anio}/regla`) })
  const [editarRegla, setEditarRegla] = useState(false)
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
        && (filtro !== 'NO_RECIBE' || !motivoSel || p.motivoNoRecibe === motivoSel)
        && (!t || p.dni.includes(t) || p.nombreCompleto.includes(t) || p.establecimiento.includes(t)),
    )
  }, [lista.data, filtro, texto, eessSel, motivoSel])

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
        descripcion={`Para acreditar, todos los meses del período deben estar cumplidos o exonerados. Cada mes pendiente o sin registro suma ${enSoles(regla.data?.montoRegularizacion ?? 2.3)}.`}
        acciones={
          <>
            {puedeEntregar && (
              <Boton variante={modoEntrega ? 'secundario' : 'primario'} onClick={() => setModoEntrega((m) => !m)} aria-pressed={modoEntrega}>
                {modoEntrega ? 'Volver a la lista' : 'Modo entrega'}
              </Boton>
            )}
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
        // En el celular van de 2 en 2; en modo entrega se ocultan para que la búsqueda quede arriba (sus cifras ya salen en la caja)
        <div className={`mb-6 grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4 ${modoEntrega ? 'hidden md:grid' : 'grid'}`}>
          <Cifra etiqueta="Afiliados" valor={r.afiliados} detalle={`Período ${MESES[r.mesInicio - 1]}–${MESES[r.mesFin - 1]}`} />
          <Cifra etiqueta="Acreditan" valor={r.acreditan} tono="bien" />
          <Cifra etiqueta="Deben" valor={r.deben} tono={r.deben ? 'alerta' : 'neutro'}
            detalle={r.noReciben ? <button type="button" className="font-medium text-marca-700 underline-offset-2 hover:underline" onClick={() => { setModoEntrega(false); setFiltro('NO_RECIBE'); setMotivoSel(null) }}>{r.noReciben} no reciben · ver lista</button> : undefined} />
          <Cifra etiqueta="Entregados" valor={`${r.entregados} / ${r.entregados + r.porEntregar}`} tono={r.porEntregar ? 'neutro' : 'bien'}
            detalle={`Faltan recoger ${r.porEntregar} · Por regularizar ${enSoles(r.deudaTotal)}`} />
        </div>
      )}

      {!modoEntrega && regla.data && (
        <TarjetaRegla regla={regla.data} puedeEditar={tiene('EXONERACIONES:EDITAR')} alEditar={() => setEditarRegla(true)} />
      )}

      {!modoEntrega && lista.data && (
        <AvanceEntrega filas={lista.data} alElegirEess={(nombre) => {
          setEessSel([nombre])
          setFiltro('POR_ENTREGAR')
          document.getElementById('lista-presente')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
        }} />
      )}

      <span id="lista-presente" className="block scroll-mt-4" />
      {modoEntrega ? (
        <ModoEntrega
          filas={(lista.data ?? []).filter((p) => eessSel.length === 0 || eessSel.includes(p.establecimiento))}
          cargando={lista.isLoading}
          filtroEess={<FiltroLista etiqueta="EESS" todos="Todos los EESS" opciones={opcionesEess} seleccion={eessSel} alCambiar={setEessSel} />}
          puedeExonerar={tiene('EXONERACIONES:EDITAR')}
          alEntregar={setEntregar} alAnular={setAnular} alExonerar={setExonerar}
        />
      ) : (
      <Tarjeta
        titulo={
          <div role="tablist" aria-label="Filtrar por estado" className="-mx-1 flex gap-1 overflow-x-auto px-1 sm:flex-wrap">
            {FILTROS.map((f) => (
              <button
                key={f.valor}
                role="tab"
                aria-selected={filtro === f.valor}
                onClick={() => setFiltro(f.valor)}
                className={`shrink-0 rounded-md px-3 py-1.5 text-sm font-medium ${filtro === f.valor ? 'bg-marca-700 text-white' : 'text-slate-600 hover:bg-slate-100'}`}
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
            className="w-full rounded-lg border-0 px-3 py-2 text-sm sm:w-56 shadow-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-marca-600"
          />
          </div>
        }
      >
        {lista.isLoading && <Cargando />}
        {lista.error && <Aviso>{mensajeDeError(lista.error)}</Aviso>}
        {filtro === 'NO_RECIBE' && r && (
          <div role="group" aria-label="Filtrar por motivo" className="mb-4 flex flex-wrap gap-2">
            <button type="button" aria-pressed={motivoSel === null} onClick={() => setMotivoSel(null)}
              className={`rounded-full px-3 py-1 text-xs font-medium ring-1 ring-inset ${motivoSel === null ? 'bg-marca-700 text-white ring-marca-700' : 'bg-white text-slate-700 ring-slate-300 hover:bg-slate-50'}`}>
              Todos ({r.noReciben})
            </button>
            {MOTIVOS.map((m) => (
              <button key={m.valor} type="button" aria-pressed={motivoSel === m.valor} onClick={() => setMotivoSel(m.valor)}
                className={`rounded-full px-3 py-1 text-xs font-medium ring-1 ring-inset ${motivoSel === m.valor ? 'bg-marca-700 text-white ring-marca-700' : 'bg-white text-slate-700 ring-slate-300 hover:bg-slate-50'}`}>
                {m.texto} ({r.noRecibenPor?.[m.valor] ?? 0})
              </button>
            ))}
          </div>
        )}
        {lista.data && filas.length === 0 && <Vacio>No hay afiliados con ese filtro.</Vacio>}
        {filtro === 'NO_RECIBE' && filas.length > 0 && (
          <ListaNoReciben filas={filas} puedeExonerar={tiene('EXONERACIONES:EDITAR')} alExonerar={setExonerar} />
        )}
        {filtro !== 'NO_RECIBE' && filas.length > 0 && (
          <ul className="space-y-3 md:hidden">
            {filas.map((p) => (
              <TarjetaMovil key={p.afiliadoId} p={p} puedeEntregar={puedeEntregar} puedeExonerar={tiene('EXONERACIONES:EDITAR')}
                alEntregar={setEntregar} alAnular={setAnular} alExonerar={setExonerar} />
            ))}
          </ul>
        )}
        {filtro !== 'NO_RECIBE' && filas.length > 0 && (
          <div className="-mx-5 hidden overflow-x-auto md:block">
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
                    <td className="whitespace-nowrap px-2 py-2 text-xs"><EstadoEntrega p={p} /></td>
                    <td className="whitespace-nowrap px-5 py-2 text-right">
                      {puedeEntregar && p.estado === 'ACREDITA' && !p.entrega && <Boton variante="fantasma" onClick={() => setEntregar(p)}>Entregar</Boton>}
                      {puedeEntregar && p.entrega && <Boton variante="fantasma" className="text-slate-500" onClick={() => setAnular(p)}>Anular entrega</Boton>}
                      {tiene('EXONERACIONES:EDITAR') && exonerable(p) && <Boton variante="fantasma" onClick={() => setExonerar(p)}>Exonerar</Boton>}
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
      )}

      <DialogoExonerar fila={exonerar} anio={anio} alCerrar={() => setExonerar(null)} />
      {regla.data && <DialogoRegla abierto={editarRegla} regla={regla.data} alCerrar={() => setEditarRegla(false)} />}
      <DialogoEntregar fila={entregar} anio={anio} alCerrar={() => setEntregar(null)} />
      <DialogoAnularEntrega fila={anular} anio={anio} alCerrar={() => setAnular(null)} />
    </>
  )
}

type Acciones = {
  alEntregar: (p: FilaPresente) => void
  alAnular: (p: FilaPresente) => void
  alExonerar: (p: FilaPresente) => void
}

/** «✓ 08/12/2026 · recogió …» o «Pendiente». Lo usan la tabla, las tarjetas y el modo entrega. */
function EstadoEntrega({ p }: { p: FilaPresente }) {
  if (p.entrega) {
    return (
      <span className="text-emerald-700" title={`${fechaHora(p.entrega.fecha)}${p.entrega.entregadoPor ? ` · registró ${p.entrega.entregadoPor}` : ''}`}>
        ✓ {fecha(p.entrega.fecha.slice(0, 10))}{p.entrega.recibidoPor ? ` · recogió ${p.entrega.recibidoPor}` : ''}
      </span>
    )
  }
  return p.estado === 'ACREDITA' ? <span className="text-slate-400">Pendiente de recoger</span> : null
}

/** «11 de 11 meses ✓» o «9 de 11 meses · debe S/ 4.60». */
function resumenMeses(p: FilaPresente): string {
  const ok = p.meses.filter((m) => m.situacion === 'CUMPLIDO' || m.situacion === 'EXONERADO').length
  return `${ok} de ${p.meses.length} meses${ok === p.meses.length ? ' ✓' : ''}${p.deuda > 0 ? ` · debe ${enSoles(p.deuda)}` : ''}`
}

/** Los meses en una cuadrícula de 6 columnas, con el nombre del mes encima. */
function MesesCuadricula({ p, id }: { p: FilaPresente; id?: string }) {
  return (
    <div id={id} className="mt-3 grid grid-cols-6 gap-1">
      {p.meses.map((m) => (
        <span key={m.mes} title={m.situacion} className={`tabular grid rounded-md px-0.5 py-1 text-center text-xs font-medium ${CELDA[m.situacion]}`}>
          <span className="text-[10px] font-medium opacity-70">{MESES[m.mes - 1]}</span>
          {textoCelda(m)}
        </span>
      ))}
    </div>
  )
}

/** Botón principal de cada afiliado: Entregar, Anular entrega o Exonerar, según su estado y los permisos. */
function AccionPrincipal({ p, puedeEntregar, puedeExonerar, alEntregar, alAnular, alExonerar, className = '' }: Acciones & {
  p: FilaPresente; puedeEntregar: boolean; puedeExonerar: boolean; className?: string
}) {
  if (puedeEntregar && p.estado === 'ACREDITA' && !p.entrega) return <Boton className={className} onClick={() => alEntregar(p)}>Entregar</Boton>
  if (puedeEntregar && p.entrega) return <Boton variante="secundario" className={className} onClick={() => alAnular(p)}>Anular entrega</Boton>
  if (puedeExonerar && exonerable(p)) return <Boton variante="secundario" className={className} onClick={() => alExonerar(p)}>Exonerar</Boton>
  return null
}

/** Celular: una tarjeta por afiliado, con el botón grande y los meses plegados. */
function TarjetaMovil({ p, puedeEntregar, puedeExonerar, ...acciones }: Acciones & { p: FilaPresente; puedeEntregar: boolean; puedeExonerar: boolean }) {
  const [abierta, setAbierta] = useState(false)
  const idMeses = `meses-${p.afiliadoId}`
  return (
    <li className="rounded-xl bg-white p-4 ring-1 ring-slate-200">
      <p className="font-semibold leading-tight text-slate-800">{p.nombreCompleto}</p>
      <p className="text-xs text-slate-500">{documento(p.dni)} · {p.establecimiento}</p>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-sm">
        <Insignia valor={p.estado} />
        <span className="text-slate-600">{resumenMeses(p)}</span>
      </div>
      <p className="mt-1 text-sm"><EstadoEntrega p={p} /></p>
      {p.detalleNoRecibe && <p className="mt-1 text-sm text-slate-600">{p.detalleNoRecibe}</p>}
      {abierta && <MesesCuadricula p={p} id={idMeses} />}
      <div className="mt-3 flex items-center gap-2">
        <AccionPrincipal p={p} puedeEntregar={puedeEntregar} puedeExonerar={puedeExonerar} {...acciones} className="min-h-11 flex-1 text-base" />
        <button type="button" onClick={() => setAbierta((a) => !a)} aria-expanded={abierta} aria-controls={idMeses}
          className="ml-auto min-h-11 shrink-0 rounded-lg px-3 text-sm font-semibold text-marca-700 hover:bg-marca-50">
          {abierta ? 'Ocultar meses ▴' : 'Ver meses ▾'}
        </button>
      </div>
    </li>
  )
}

/**
 * Modo entrega, para los días de reparto: se escribe el documento (o el nombre) y aparece la tarjeta del afiliado
 * con un botón grande. Debajo, quienes faltan recoger; al tocar uno, se busca solo.
 */
function ModoEntrega({ filas, cargando, filtroEess, puedeExonerar, ...acciones }: Acciones & {
  filas: FilaPresente[]; cargando: boolean; filtroEess: ReactNode; puedeExonerar: boolean
}) {
  const [busqueda, setBusqueda] = useState('')
  const [abierta, setAbierta] = useState(false)
  const t = busqueda.trim().toUpperCase()
  const digitos = t.replace(/\D/g, '')
  const halladas = useMemo(() => {
    if (digitos.length >= 4 && digitos === t) return filas.filter((p) => p.dni.includes(digitos))
    if (t.length >= 3) return filas.filter((p) => p.nombreCompleto.includes(t))
    return []
  }, [filas, t, digitos])
  const faltan = useMemo(() => filas.filter((p) => p.estado === 'ACREDITA' && !p.entrega).sort((a, b) => a.nombreCompleto.localeCompare(b.nombreCompleto, 'es')), [filas])
  const entregados = filas.filter((p) => p.entrega).length

  function elegir(p: FilaPresente) {
    setBusqueda(p.dni)
    setAbierta(false)
    document.getElementById('buscar-entrega')?.focus()
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div className="space-y-4">
      <div className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <label htmlFor="buscar-entrega" className="text-sm font-semibold text-slate-700">Documento o nombre del afiliado</label>
          {filtroEess}
        </div>
        <div className="mt-2 flex gap-2">
          <input id="buscar-entrega" type="search" autoFocus autoComplete="off" inputMode="search" placeholder="Ej. 40001004"
            value={busqueda} onChange={(e) => { setBusqueda(e.target.value); setAbierta(false) }}
            className="w-full rounded-xl border-0 px-4 py-3 text-xl font-semibold tracking-wide text-slate-900 shadow-sm ring-2 ring-inset ring-marca-600 placeholder:font-normal placeholder:text-slate-400 focus:ring-marca-700" />
          {busqueda && <Boton variante="secundario" onClick={() => setBusqueda('')}>Limpiar</Boton>}
        </div>
        <p className="mt-2 text-xs text-slate-500">Entregados {entregados} · faltan recoger {faltan.length}{cargando ? ' · cargando…' : ''}</p>
      </div>

      {t && halladas.length === 0 && (digitos.length >= 4 || t.length >= 3) && <Aviso tipo="info">No hay un afiliado con «{busqueda.trim()}» en este padrón.</Aviso>}
      {halladas.slice(0, 5).map((p) => (
        <article key={p.afiliadoId} className="rounded-2xl bg-white p-5 shadow-md ring-2 ring-marca-600">
          <p className="text-lg font-bold leading-tight text-slate-900">{p.nombreCompleto}</p>
          <p className="text-sm text-slate-500">{documento(p.dni)} · {p.establecimiento}</p>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm">
            <Insignia valor={p.estado} />
            <span className="text-slate-700">{resumenMeses(p)}</span>
          </div>
          <p className="mt-1 text-sm"><EstadoEntrega p={p} /></p>
          {p.estado === 'DEBE' && <p className="mt-2 text-sm text-amber-800">No acredita: puede regularizar sus meses en Aportes antes de recoger.</p>}
          {p.estado === 'NO_RECIBE' && <p className="mt-2 text-sm text-slate-600">No recibe el presente: {p.detalleNoRecibe ?? 'desafiliado.'}</p>}
          {halladas.length === 1 && abierta && <MesesCuadricula p={p} />}
          <div className="mt-4 grid gap-2">
            <AccionPrincipal p={p} puedeEntregar puedeExonerar={puedeExonerar} {...acciones} className="min-h-14 w-full text-lg" />
            {halladas.length === 1 && (
              <button type="button" onClick={() => setAbierta((a) => !a)} aria-expanded={abierta}
                className="min-h-11 rounded-lg text-sm font-semibold text-marca-700 hover:bg-marca-50">
                {abierta ? 'Ocultar meses ▴' : 'Ver meses ▾'}
              </button>
            )}
          </div>
        </article>
      ))}
      {halladas.length > 5 && <p className="text-sm text-slate-500">Hay {halladas.length} coincidencias: escribe más dígitos del documento.</p>}

      <section className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Faltan recoger ({faltan.length})</h2>
        {faltan.length === 0 ? <Vacio>Todos los que acreditan ya recogieron su presente.</Vacio> : (
          <ul className="mt-2 divide-y divide-slate-100">
            {faltan.map((p) => (
              <li key={p.afiliadoId}>
                <button type="button" onClick={() => elegir(p)} className="flex min-h-12 w-full items-center justify-between gap-3 py-2 text-left hover:bg-slate-50">
                  <span><span className="block text-sm font-medium text-slate-800">{p.nombreCompleto}</span>
                    <span className="block text-xs text-slate-500">{documento(p.dni)} · {p.establecimiento}</span></span>
                  <span aria-hidden className="text-slate-400">›</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

/** «No reciben»: una fila por afiliado con el motivo, sin la cuadrícula de meses. */
function ListaNoReciben({ filas, puedeExonerar, alExonerar }: { filas: FilaPresente[]; puedeExonerar: boolean; alExonerar: (p: FilaPresente) => void }) {
  return (
    <div className="-mx-5 overflow-x-auto">
      <table className="min-w-full text-sm">
        <thead className="text-left text-xs uppercase tracking-wide text-slate-500">
          <tr>
            <th className="px-5 py-2">N°</th><th className="px-2 py-2">Afiliado</th><th className="px-2 py-2">Motivo</th>
            <th className="px-2 py-2">Detalle</th><th className="px-5 py-2"><span className="sr-only">Acciones</span></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {filas.map((p, i) => {
            const m = MOTIVOS.find((x) => x.valor === p.motivoNoRecibe)
            return (
              <tr key={p.afiliadoId} className="align-top hover:bg-slate-50/60">
                <td className="tabular px-5 py-2.5 text-slate-500">{i + 1}</td>
                <td className="px-2 py-2.5">
                  <span className="block font-medium text-slate-800">{p.nombreCompleto}</span>
                  <span className="block text-xs text-slate-500">{documento(p.dni)} · {p.establecimiento}</span>
                </td>
                <td className="whitespace-nowrap px-2 py-2.5">
                  {m && <span className={`inline-flex rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${m.clase}`}>{m.texto}</span>}
                </td>
                <td className="px-2 py-2.5 text-slate-600">{p.detalleNoRecibe}</td>
                <td className="whitespace-nowrap px-5 py-2.5 text-right">
                  {puedeExonerar && exonerable(p) && <Boton variante="fantasma" onClick={() => alExonerar(p)}>Exonerar</Boton>}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

/** Las fechas que deciden quién no recibe, a la vista. La SG las cambia. */
function TarjetaRegla({ regla, puedeEditar, alEditar }: { regla: ReglaPresente; puedeEditar: boolean; alEditar: () => void }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white px-4 py-3 text-sm shadow-sm ring-1 ring-slate-200">
      <div className="flex flex-wrap gap-x-6 gap-y-1 text-slate-600">
        <span className="font-semibold text-slate-800">Regla {regla.anio}{!regla.existe && ' (sin configurar)'}</span>
        <span>Período: <b className="font-medium text-slate-800">{MESES[regla.mesInicio - 1]}–{MESES[regla.mesFin - 1]}</b></span>
        <span>Pagar hasta: <b className="font-medium text-slate-800">{regla.fechaLimitePago ? fecha(regla.fechaLimitePago) : 'sin límite'}</b></span>
        <span>Afiliados desde el <b className="font-medium text-slate-800">{regla.corteAfiliacion ? fecha(regla.corteAfiliacion) : '—'}</b> no reciben</span>
      </div>
      {puedeEditar && <Boton variante="secundario" onClick={alEditar}>{regla.existe ? 'Cambiar regla' : 'Configurar'}</Boton>}
    </div>
  )
}

function DialogoRegla({ abierto, regla, alCerrar }: { abierto: boolean; regla: ReglaPresente; alCerrar: () => void }) {
  return (
    <Dialogo abierto={abierto} titulo={`Regla del Presente Navideño ${regla.anio}`} alCerrar={alCerrar}>
      {abierto && <FormularioRegla regla={regla} alCerrar={alCerrar} />}
    </Dialogo>
  )
}

function FormularioRegla({ regla, alCerrar }: { regla: ReglaPresente; alCerrar: () => void }) {
  const qc = useQueryClient()
  const avisar = useToast()
  const [mesInicio, setMesInicio] = useState(regla.mesInicio)
  const [mesFin, setMesFin] = useState(regla.mesFin)
  const [monto, setMonto] = useState(String(regla.montoRegularizacion))
  const [limite, setLimite] = useState(regla.fechaLimitePago ?? '')
  const [corte, setCorte] = useState(regla.corteAfiliacion ?? '')
  const [error, setError] = useState<string | null>(null)
  const guardar = useMutation({
    mutationFn: () => api<ReglaPresente>(`/api/presente/${regla.anio}/regla`, {
      method: 'PUT',
      body: { mesInicio, mesFin, montoRegularizacion: Number(monto.replace(',', '.')), fechaLimitePago: limite || null, corteAfiliacion: corte || null },
    }),
    onSuccess: () => {
      for (const k of ['presente-regla', 'presente-lista', 'presente-resumen']) qc.invalidateQueries({ queryKey: [k] })
      avisar({ tipo: 'exito', titulo: 'Regla guardada', detalle: `Presente ${regla.anio}` })
      alCerrar()
    },
    onError: (e) => setError(mensajeDeError(e)),
  })
  const campo = 'block w-full rounded-lg border-0 px-3 py-2 text-sm shadow-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-marca-600'
  function enviar(e: FormEvent) {
    e.preventDefault()
    setError(null)
    const valor = Number(monto.replace(',', '.'))
    if (mesInicio > mesFin) return setError('El mes de inicio no puede ser posterior al mes de fin.')
    if (!(valor >= 0)) return setError('El monto de regularización debe ser 0 o más.')
    guardar.mutate()
  }
  return (
    <form onSubmit={enviar} className="space-y-4">
      {error && <Aviso>{error}</Aviso>}
      <div className="grid grid-cols-3 gap-3">
        <label className="text-sm font-medium text-slate-700">Desde
          <select className={`mt-1 ${campo}`} value={mesInicio} onChange={(e) => setMesInicio(Number(e.target.value))}>
            {MESES.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
          </select>
        </label>
        <label className="text-sm font-medium text-slate-700">Hasta
          <select className={`mt-1 ${campo}`} value={mesFin} onChange={(e) => setMesFin(Number(e.target.value))}>
            {MESES.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
          </select>
        </label>
        <label className="text-sm font-medium text-slate-700">S/ por mes
          <input className={`mt-1 ${campo}`} inputMode="decimal" value={monto} onChange={(e) => setMonto(e.target.value)} />
        </label>
      </div>
      <label className="block text-sm font-medium text-slate-700">Fecha límite de pago
        <input type="date" className={`mt-1 ${campo}`} min={`${regla.anio}-01-01`} max={`${regla.anio}-12-31`} value={limite} onChange={(e) => setLimite(e.target.value)} />
        <span className="mt-1 block text-xs font-normal text-slate-500">Desde el día siguiente, quien todavía debe pasa a «No reciben». Vacío: sin límite.</span>
      </label>
      <label className="block text-sm font-medium text-slate-700">Corte de afiliación
        <input type="date" className={`mt-1 ${campo}`} min={`${regla.anio}-01-01`} max={`${regla.anio}-12-31`} value={corte} onChange={(e) => setCorte(e.target.value)} />
        <span className="mt-1 block text-xs font-normal text-slate-500">Quien se afilió en esta fecha o después no recibe el presente {regla.anio}. Vacío: sin corte.</span>
      </label>
      <p className="text-xs text-slate-500">También pasan a «No reciben» los desafiliados y quienes no tienen ningún aporte registrado en el período. El cambio queda en la auditoría.</p>
      <div className="flex justify-end gap-2">
        <Boton type="button" variante="secundario" onClick={alCerrar}>Cancelar</Boton>
        <Boton type="submit" cargando={guardar.isPending}>Guardar</Boton>
      </div>
    </form>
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
