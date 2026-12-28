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

type Vista = 'grafico' | 'tarjetas'
const CLAVE_VISTA = 'sgs.consolidado.vista'
type Estado = 'vacio' | 'cuadra' | 'revisar'

const tesoreriaDe = (m: MesConsolidado) => r2(m.tesoreriaNombrados + m.tesoreriaCas + m.tesoreriaSinRegimen)
const esperadoDe = (m: MesConsolidado) => (m.aportesRegistrados ? r2(m.esperadoNombrados + m.esperadoCas) : null)

/** Cuadra si lo registrado en Tesorería y lo esperado por aportes (si hay) son iguales al consolidado. */
function estadoDe(m: MesConsolidado): { estado: Estado; motivos: string[] } {
  const total = totalDiris(m)
  if (total === null) return { estado: 'vacio', motivos: [] }
  const motivos: string[] = []
  const tes = tesoreriaDe(m)
  if (tes === 0) motivos.push('Falta registrar el depósito en Tesorería')
  else if (tes !== total) motivos.push(`Tesorería tiene ${enSoles(tes)} (${tes > total ? '+' : '−'}${enSoles(Math.abs(r2(tes - total)))})`)
  const esp = esperadoDe(m)
  if (esp !== null && esp !== total) motivos.push(`Los aportes esperan ${enSoles(esp)} (${esp > total ? '+' : '−'}${enSoles(Math.abs(r2(esp - total)))})`)
  return { estado: motivos.length ? 'revisar' : 'cuadra', motivos }
}

/**
 * Consolidado de aportaciones DIRIS por año (el cuadro de la Secretaría General): afiliados y lo que pagó la DIRIS
 * por nombrados y por CAS. Dos vistas a elección de cada usuario (se recuerda en este navegador):
 * - Gráfico: resumen del año y una barra por mes (nombrado + CAS) con un punto en lo esperado por los aportes.
 * - Tarjetas: un recuadro por mes con su total, la proporción nombrado/CAS y si cuadra.
 * Al elegir un mes se ve su detalle (comparación con Tesorería y con los aportes) y, para la SG, «Editar».
 * La tabla completa queda abajo, plegada.
 */
export default function ConsolidadoDiris() {
  const { tiene } = useAuth()
  const puedeEditar = tiene('CIERRE_MENSUAL:EDITAR')
  const anios = useQuery({ queryKey: ['consolidado-anios'], queryFn: () => api<number[]>('/api/consolidado/anios') })
  const [anio, setAnio] = useState(anioActual())
  const datos = useQuery({ queryKey: ['consolidado', anio], queryFn: () => api<Consolidado>(`/api/consolidado/${anio}`) })
  const [vista, setVistaEstado] = useState<Vista>(() => { try { return localStorage.getItem(CLAVE_VISTA) === 'tarjetas' ? 'tarjetas' : 'grafico' } catch { return 'grafico' } })
  const setVista = (v: Vista) => { setVistaEstado(v); try { localStorage.setItem(CLAVE_VISTA, v) } catch { /* sin almacenamiento */ } }
  const [elegido, setElegido] = useState<number | null>(null)
  const [editando, setEditando] = useState<MesConsolidado | null>(null)
  const [historial, setHistorial] = useState<number | null>(null)

  const lista = Array.from(new Set([...(anios.data ?? []), anioActual()])).sort((a, b) => b - a)
  const meses = datos.data?.meses ?? []
  const conDatos = meses.filter(tieneDatos)
  // Mes elegido: el que tocó el usuario, o el último con datos
  const mesSel = meses.find((m) => m.mes === elegido) ?? conDatos.at(-1) ?? meses[0]
  const suma = (f: (m: MesConsolidado) => number | null) => r2(meses.reduce((s, m) => s + (f(m) ?? 0), 0))
  const tot = { nombrados: suma((m) => m.montoNombrados), cas: suma((m) => m.montoCas), diris: suma(totalDiris) }
  const cuadran = conDatos.filter((m) => estadoDe(m).estado === 'cuadra').length

  const boton = (activo: boolean) => `rounded-md px-3 py-1 text-sm font-semibold ${activo ? 'bg-white text-marca-800 shadow-sm ring-1 ring-slate-200' : 'text-slate-500 hover:text-slate-800'}`

  return (
    <Tarjeta titulo="Consolidado de aportaciones DIRIS"
      accion={
        <div className="flex flex-wrap items-center gap-2">
          <div role="group" aria-label="Vista" className="flex rounded-lg bg-slate-100 p-0.5">
            <button type="button" aria-pressed={vista === 'grafico'} className={boton(vista === 'grafico')} onClick={() => setVista('grafico')}>Gráfico</button>
            <button type="button" aria-pressed={vista === 'tarjetas'} className={boton(vista === 'tarjetas')} onClick={() => setVista('tarjetas')}>Tarjetas</button>
          </div>
          <div role="tablist" aria-label="Año" className="flex flex-wrap gap-1">
            {lista.map((a) => (
              <button key={a} type="button" role="tab" aria-selected={a === anio} onClick={() => { setAnio(a); setElegido(null) }}
                className={`rounded-lg px-3 py-1 text-sm font-semibold ${a === anio ? 'bg-marca-700 text-white' : 'text-slate-600 ring-1 ring-inset ring-slate-200 hover:bg-slate-50'}`}>{a}</button>
            ))}
          </div>
        </div>
      }>
      {datos.isPending ? <Cargando /> : datos.isError ? <Aviso>{mensajeDeError(datos.error)}</Aviso> : (
        <>
          <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Cifra etiqueta={`Recibido ${anio}`} valor={enSoles(tot.diris)} nota={`${conDatos.length} ${conDatos.length === 1 ? 'mes' : 'meses'} ingresados`} />
            <Cifra etiqueta="Nombrado (DL 276)" valor={enSoles(tot.nombrados)} color="text-sky-700" />
            <Cifra etiqueta="CAS (DL 1057)" valor={enSoles(tot.cas)} color="text-lime-700" />
            <Cifra etiqueta="Meses que cuadran" valor={`${cuadran} de ${conDatos.length}`} color={conDatos.length && cuadran === conDatos.length ? 'text-emerald-700' : 'text-amber-700'}
              nota="con Tesorería y aportes" />
          </div>

          {vista === 'grafico'
            ? <Grafico anio={anio} meses={meses} elegido={mesSel?.mes ?? null} alElegir={setElegido} />
            : <Tarjetas anio={anio} meses={meses} elegido={mesSel?.mes ?? null} alElegir={setElegido} />}

          {mesSel && (
            <Detalle anio={anio} m={mesSel} puedeEditar={puedeEditar} alEditar={() => setEditando(mesSel)} alHistorial={() => setHistorial(mesSel.mes)} />
          )}

          <details className="mt-5 rounded-xl ring-1 ring-slate-200">
            <summary className="cursor-pointer px-4 py-2.5 text-sm font-medium text-marca-700">Ver tabla completa del año</summary>
            <div className="px-5 pb-4"><TablaCompleta anio={anio} meses={meses} puedeEditar={puedeEditar} alEditar={setEditando} alHistorial={setHistorial} /></div>
          </details>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
            <span>{puedeEditar ? 'Elige un mes para ingresar o corregir sus datos; cada corrección queda en el historial con su motivo.' : 'Lo ingresa la Secretaría General.'}</span>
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

function Cifra({ etiqueta, valor, nota, color = 'text-slate-900' }: { etiqueta: string; valor: string; nota?: string; color?: string }) {
  return (
    <div className="rounded-xl bg-slate-50 px-4 py-3 ring-1 ring-slate-100">
      <p className="text-xs font-medium text-slate-500">{etiqueta}</p>
      <p className={`tabular mt-0.5 text-xl font-bold ${color}`}>{valor}</p>
      {nota && <p className="text-[11px] text-slate-400">{nota}</p>}
    </div>
  )
}

const AZUL = '#378ADD'
const VERDE = '#97C459'

/** Vista «Gráfico»: una barra por mes (nombrado abajo en azul, CAS arriba en verde) y un punto en lo esperado. */
function Grafico({ anio, meses, elegido, alElegir }: { anio: number; meses: MesConsolidado[]; elegido: number | null; alElegir: (m: number) => void }) {
  const tope = Math.max(1, ...meses.map((m) => Math.max(totalDiris(m) ?? 0, esperadoDe(m) ?? 0))) * 1.12
  const pct = (n: number) => `${(n / tope) * 100}%`
  return (
    <div>
      <div className="grid h-44 grid-cols-12 items-end gap-1.5 border-b border-slate-200 sm:gap-3">
        {meses.map((m) => {
          const total = totalDiris(m)
          const esp = esperadoDe(m)
          const sel = m.mes === elegido
          return (
            <button key={m.mes} type="button" onClick={() => alElegir(m.mes)} aria-pressed={sel}
              aria-label={`${MESES_LARGOS[m.mes - 1]} ${anio}: ${total === null ? 'sin datos' : enSoles(total)}`}
              className={`group relative flex h-full flex-col justify-end rounded-t-md outline-offset-2 ${sel ? 'bg-marca-50' : 'hover:bg-slate-50'}`}>
              {total !== null ? (
                <>
                  <span className="absolute inset-x-0 hidden text-center text-[10px] font-semibold text-slate-500 tabular sm:block"
                    style={{ bottom: `calc(${pct(Math.max(total, esp ?? 0))} + 6px)` }}>{Math.round(total).toLocaleString('es-PE')}</span>
                  <span className="mx-auto w-full max-w-9 rounded-t-[3px]" style={{ height: pct(m.montoCas ?? 0), background: VERDE }} />
                  <span className="mx-auto w-full max-w-9" style={{ height: pct(m.montoNombrados ?? 0), background: AZUL }} />
                  {esp !== null && esp !== total && (
                    <i className="absolute left-1/2 size-2 -translate-x-1/2 translate-y-1/2 rounded-full bg-amber-600 ring-2 ring-white" style={{ bottom: pct(esp) }} title={`Esperado por aportes: ${enSoles(esp)}`} />
                  )}
                </>
              ) : <span className="mx-auto h-0.5 w-full max-w-9 bg-slate-200" />}
            </button>
          )
        })}
      </div>
      <div className="mt-1 grid grid-cols-12 gap-1.5 text-center text-[11px] text-slate-500 sm:gap-3">
        {meses.map((m) => {
          const { estado } = estadoDe(m)
          return (
            <span key={m.mes} className={`inline-flex items-center justify-center gap-1 ${m.mes === elegido ? 'font-bold text-marca-800' : ''}`}>
              {estado !== 'vacio' && <i className={`hidden size-1.5 flex-none rounded-full sm:block ${estado === 'cuadra' ? 'bg-emerald-500' : 'bg-amber-500'}`} aria-hidden />}
              {MES_CORTO[m.mes - 1]}
            </span>
          )
        })}
      </div>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-500">
        <span className="inline-flex items-center gap-1.5"><i className="size-2.5 rounded-sm" style={{ background: AZUL }} />Nombrado</span>
        <span className="inline-flex items-center gap-1.5"><i className="size-2.5 rounded-sm" style={{ background: VERDE }} />CAS</span>
        <span className="inline-flex items-center gap-1.5"><i className="size-2 rounded-full bg-amber-600" />Esperado por aportes (si no coincide)</span>
        <span className="inline-flex items-center gap-1.5"><i className="size-1.5 rounded-full bg-emerald-500" />Cuadra <i className="ml-2 size-1.5 rounded-full bg-amber-500" />Revisar</span>
      </div>
    </div>
  )
}

/** Vista «Tarjetas»: un recuadro por mes, cómodo en celular. */
function Tarjetas({ anio, meses, elegido, alElegir }: { anio: number; meses: MesConsolidado[]; elegido: number | null; alElegir: (m: number) => void }) {
  return (
    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
      {meses.map((m) => {
        const total = totalDiris(m)
        const { estado } = estadoDe(m)
        const sel = m.mes === elegido
        return (
          <button key={m.mes} type="button" onClick={() => alElegir(m.mes)} aria-pressed={sel}
            className={`rounded-xl p-3 text-left ring-1 transition ${sel ? 'bg-marca-50 ring-2 ring-marca-600' : 'bg-white ring-slate-200 hover:ring-slate-300'}`}>
            <span className="flex items-center justify-between gap-1">
              <b className="text-sm text-slate-800">{MES_CORTO[m.mes - 1]}-{String(anio).slice(2)}{m.cerrado && <span className="ml-1 text-xs" title="Mes cerrado">🔒</span>}</b>
              {estado !== 'vacio' && (
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${estado === 'cuadra' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                  {estado === 'cuadra' ? '✓ Cuadra' : 'Revisar'}
                </span>
              )}
            </span>
            {total !== null ? (
              <>
                <span className="tabular mt-1.5 block text-base font-bold text-slate-900">{enSoles(total)}</span>
                <span className="mt-1.5 flex h-1.5 overflow-hidden rounded-full bg-slate-100">
                  <i style={{ width: `${total ? ((m.montoNombrados ?? 0) / total) * 100 : 0}%`, background: AZUL }} />
                  <i style={{ flex: 1, background: VERDE }} />
                </span>
                <span className="mt-1 block text-[11px] text-slate-500">{m.afiliados ?? '—'} afiliados</span>
              </>
            ) : <span className="mt-2 block text-xs text-slate-400">Sin datos</span>}
          </button>
        )
      })}
    </div>
  )
}

/** Detalle del mes elegido: montos, comparación con Tesorería y aportes, y acciones. */
function Detalle({ anio, m, puedeEditar, alEditar, alHistorial }: { anio: number; m: MesConsolidado; puedeEditar: boolean; alEditar: () => void; alHistorial: () => void }) {
  const total = totalDiris(m)
  const { estado, motivos } = estadoDe(m)
  const esp = esperadoDe(m)
  return (
    <div aria-live="polite" className="mt-4 rounded-xl bg-slate-50 p-4 ring-1 ring-slate-200">
      <div className="flex flex-wrap items-start gap-x-6 gap-y-3">
        <div className="min-w-40">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{MESES_LARGOS[m.mes - 1]} {anio}{m.cerrado && ' · 🔒 cerrado'}</p>
          <p className="tabular text-2xl font-bold text-slate-900">{total === null ? 'Sin datos' : enSoles(total)}</p>
          {m.afiliados !== null && <p className="text-sm text-slate-600">{m.afiliados} afiliados</p>}
        </div>
        {total !== null && (
          <dl className="grid grid-cols-2 gap-x-6 gap-y-1 text-sm">
            <dt className="text-slate-500">Nombrado</dt><dd className="tabular text-right font-medium text-sky-700">{enSoles(m.montoNombrados ?? 0)}</dd>
            <dt className="text-slate-500">CAS</dt><dd className="tabular text-right font-medium text-lime-700">{enSoles(m.montoCas ?? 0)}</dd>
            <dt className="text-slate-500">En Tesorería</dt><dd className="tabular text-right"><Comparado valor={tesoreriaDe(m)} contra={total} vacio="Sin depósito" /></dd>
            <dt className="text-slate-500">Según aportes</dt><dd className="tabular text-right"><Comparado valor={esp} contra={total} vacio="Sin aportes" /></dd>
          </dl>
        )}
        <div className="ml-auto flex flex-col items-end gap-1.5">
          {puedeEditar && !m.cerrado && <Boton onClick={alEditar}>{tieneDatos(m) ? 'Editar mes' : 'Ingresar datos'}</Boton>}
          {puedeEditar && m.cerrado && <span className="text-xs text-slate-500">Reábrelo en «Cierre mensual» para corregirlo.</span>}
          {m.cambios > 1 && (
            <button type="button" onClick={alHistorial} className="text-xs font-medium text-marca-700 hover:underline">
              Ver {m.cambios - 1} {m.cambios === 2 ? 'corrección' : 'correcciones'}
            </button>
          )}
        </div>
      </div>
      {estado === 'revisar' && (
        <ul className="mt-3 space-y-0.5 border-t border-slate-200 pt-2 text-sm text-amber-800">
          {motivos.map((x) => <li key={x}>• {x}</li>)}
        </ul>
      )}
      {estado === 'cuadra' && <p className="mt-3 border-t border-slate-200 pt-2 text-sm text-emerald-700">✓ Cuadra con Tesorería{esp !== null ? ' y con los aportes' : ''}.</p>}
      {m.observacion && <p className="mt-2 text-sm text-slate-600">Observación: {m.observacion}</p>}
    </div>
  )
}

/** La tabla de siempre (plegada debajo de las vistas). */
function TablaCompleta({ anio, meses, puedeEditar, alEditar, alHistorial }: {
  anio: number; meses: MesConsolidado[]; puedeEditar: boolean; alEditar: (m: MesConsolidado) => void; alHistorial: (mes: number) => void
}) {
  const suma = (f: (m: MesConsolidado) => number | null) => r2(meses.reduce((s, m) => s + (f(m) ?? 0), 0))
  const tot = {
    nombrados: suma((m) => m.montoNombrados), cas: suma((m) => m.montoCas), diris: suma(totalDiris),
    tesoreria: suma(tesoreriaDe), esperado: suma((m) => (tieneDatos(m) ? esperadoDe(m) : null)),
  }
  return (
    <div className="-mx-5 overflow-x-auto">
      <table className="min-w-full text-sm">
        <thead className="text-xs uppercase tracking-wide text-slate-500">
          <tr className="text-right">
            <th className="px-5 py-2 text-left">Mes</th><th className="px-2 py-2">Afiliados</th>
            <th className="px-2 py-2">Nombrado</th><th className="px-2 py-2">CAS</th><th className="px-2 py-2">Total DIRIS</th>
            <th className="px-2 py-2">En Tesorería</th><th className="px-2 py-2">Según aportes</th><th className="px-5 py-2"><span className="sr-only">Acciones</span></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {meses.map((m) => {
            const total = totalDiris(m)
            return (
              <tr key={m.mes} className={!tieneDatos(m) ? 'text-slate-400' : ''}>
                <td className="whitespace-nowrap px-5 py-2 font-medium text-slate-800">{MES_CORTO[m.mes - 1]}-{String(anio).slice(2)}{m.cerrado && ' 🔒'}</td>
                <td className="tabular px-2 py-2 text-right font-semibold">{m.afiliados ?? '—'}</td>
                <td className="tabular px-2 py-2 text-right">{m.montoNombrados === null ? '—' : enSoles(m.montoNombrados)}</td>
                <td className="tabular px-2 py-2 text-right">{m.montoCas === null ? '—' : enSoles(m.montoCas)}</td>
                <td className="tabular px-2 py-2 text-right font-semibold text-slate-900">{total === null ? '—' : enSoles(total)}</td>
                <td className="tabular px-2 py-2 text-right"><Comparado valor={tesoreriaDe(m)} contra={total} vacio="Sin depósito" /></td>
                <td className="tabular px-2 py-2 text-right"><Comparado valor={esperadoDe(m)} contra={total} vacio="Sin aportes" /></td>
                <td className="whitespace-nowrap px-5 py-2 text-right">
                  {puedeEditar && !m.cerrado && <Boton variante="fantasma" onClick={() => alEditar(m)}>{tieneDatos(m) ? 'Editar' : 'Ingresar'}</Boton>}
                  {m.cambios > 1 && <button type="button" onClick={() => alHistorial(m.mes)} className="ml-1 text-xs font-medium text-marca-700 hover:underline">Historial</button>}
                </td>
              </tr>
            )
          })}
        </tbody>
        <tfoot className="border-t-2 border-slate-200 font-semibold text-slate-900">
          <tr className="text-right">
            <td className="px-5 py-2 text-left">Total {anio}</td><td />
            <td className="tabular px-2 py-2">{enSoles(tot.nombrados)}</td><td className="tabular px-2 py-2">{enSoles(tot.cas)}</td>
            <td className="tabular px-2 py-2">{enSoles(tot.diris)}</td>
            <td className="tabular px-2 py-2"><Comparado valor={tot.tesoreria} contra={tot.diris || null} vacio="—" /></td>
            <td className="tabular px-2 py-2"><Comparado valor={tot.esperado || null} contra={tot.diris || null} vacio="—" /></td><td />
          </tr>
        </tfoot>
      </table>
    </div>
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
