import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { Aviso, Boton, Dialogo } from './ui'
import { useMensaje } from './Toasts'
import { api, mensajeDeError } from '../lib/api'
import { useAuth } from '../lib/auth'
import { anioActual, enSoles, fecha, hoyLima, MESES_LARGOS } from '../lib/formato'
import type { Regimen } from '../lib/tipos'
import type { MesConsolidado } from './ConsolidadoDiris'

/** Lo que el botón «Registrar depósito» deja escrito en el formulario de Tesorería. */
export type DepositoPrecarga = { periodoAnio: number; periodoMes: number; regimen: Regimen; monto: number; descripcion: string }

/** Lo que devuelve /api/cierres/{anio} (solo lo que se usa aquí). */
type CierreMes = {
  mes: number; cerrado: boolean; cerradoEn: string | null; cerradoPor: string | null; observacion: string | null
  movimientosEnRevision: number; sePuedeCerrar: boolean; motivoNoSePuede: string | null
}

type Tono = 'ok' | 'aviso' | 'error' | 'info' | 'neutro'
type Paso = { texto: ReactNode; accion?: ReactNode }

const r2 = (n: number) => Math.round(n * 100) / 100
const total = (a: number | null, b: number | null) => (a === null && b === null ? null : r2((a ?? 0) + (b ?? 0)))
const firmado = (n: number) => `${n > 0 ? '+' : '−'}${enSoles(Math.abs(n))}`

const ETIQUETA: Record<Tono, string> = {
  ok: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  aviso: 'bg-amber-50 text-amber-800 ring-amber-200',
  error: 'bg-red-50 text-red-700 ring-red-200',
  info: 'bg-sky-50 text-sky-800 ring-sky-200',
  neutro: 'bg-slate-100 text-slate-600 ring-slate-200',
}

/**
 * Control mensual de aportes: cada mes recorre 3 pasos y dice en palabras qué falta y quién lo hace.
 *   1 · Debía llegar  = suma de los aportes cargados (el sistema)
 *   2 · DIRIS pagó    = lo que ingresa la Secretaría General (consolidado)
 *   3 · Entró a caja  = depósitos de la DIRIS registrados en Tesorería
 * Reemplaza a «Conciliación DIRIS» y «Cierre mensual»: aquí mismo se cierra o reabre el mes.
 */
export default function ControlMensual({ anio, meses, elegido, alEditar, alHistorial, alRegistrarDeposito, alCambiar }: {
  anio: number
  meses: MesConsolidado[]
  elegido: number | null
  alEditar: (m: MesConsolidado) => void
  alHistorial: (mes: number) => void
  alRegistrarDeposito: (p: DepositoPrecarga) => void
  alCambiar: () => void
}) {
  const { tiene } = useAuth()
  const navigate = useNavigate()
  const verCierres = tiene('CIERRE_MENSUAL:VER')
  const puedeCerrar = tiene('CIERRE_MENSUAL:EDITAR')
  const puedeRegistrar = tiene('TESORERIA:EDITAR')
  const verAportes = tiene('APORTES:VER')
  const cierres = useQuery({ queryKey: ['cierres', anio], queryFn: () => api<CierreMes[]>(`/api/cierres/${anio}`), enabled: verCierres })
  const [accion, setAccion] = useState<{ tipo: 'cerrar' | 'reabrir'; mes: number; cuadra: boolean } | null>(null)

  const hoy = hoyLima()
  const mesActual = anio < anioActual() ? 12 : anio > anioActual() ? 0 : Number(hoy.slice(5, 7))

  const boton = (texto: string, alHacer: () => void, principal = false) => (
    <button type="button" onClick={alHacer}
      className={`rounded-md px-2.5 py-1 text-xs font-semibold ring-1 ring-inset transition ${principal ? 'bg-marca-700 text-white ring-marca-700 hover:bg-marca-800' : 'bg-white text-slate-700 ring-slate-300 hover:bg-slate-50'}`}>
      {texto}
    </button>
  )

  /** Estado del mes: una etiqueta y los pasos pendientes, cada uno con su acción si el usuario puede hacerla. */
  function evaluar(m: MesConsolidado, c: CierreMes | undefined): { tono: Tono; etiqueta: string; pasos: Paso[] } {
    const diris = total(m.montoNombrados, m.montoCas)
    const esperado = m.aportesRegistrados ? r2(m.esperadoNombrados + m.esperadoCas) : null
    const caja = r2(m.tesoreriaNombrados + m.tesoreriaCas + m.tesoreriaSinRegimen)
    const nombreMes = MESES_LARGOS[m.mes - 1].toLowerCase()

    if (m.cerrado) {
      return {
        tono: 'neutro', etiqueta: '🔒 Cerrado',
        pasos: [{
          texto: <>Cerrado{c?.cerradoEn ? ` el ${fecha(c.cerradoEn.slice(0, 10))}` : ''}{c?.cerradoPor ? ` por ${c.cerradoPor}` : ''}.{c?.observacion ? ` ${c.observacion}` : ''}</>,
          accion: puedeCerrar ? boton('Reabrir', () => setAccion({ tipo: 'reabrir', mes: m.mes, cuadra: false })) : undefined,
        }],
      }
    }
    if (m.mes > mesActual && diris === null && !caja && !esperado) return { tono: 'neutro', etiqueta: 'Aún no corresponde', pasos: [] }

    const pasos: Paso[] = []
    let tono: Tono = 'ok'
    const subir = (t: Tono) => { const orden: Tono[] = ['ok', 'info', 'aviso', 'error']; if (orden.indexOf(t) > orden.indexOf(tono)) tono = t }

    // Paso 2: lo que pagó la DIRIS
    let montoDudoso = false
    let falta3 = false
    if (diris === null) {
      subir('aviso')
      pasos.push({
        texto: <>Falta el <b>paso 2</b>: ingresar lo que pagó la DIRIS por {nombreMes} (nombrado y CAS), según su boleta o reporte.</>,
        accion: puedeCerrar ? boton('Ingresar monto DIRIS', () => alEditar(m), true) : undefined,
      })
    } else if (m.mes === 1 && esperado !== null && diris > esperado * 1.5) {
      montoDudoso = true
      subir('error')
      pasos.push({
        texto: <>La DIRIS figura con <b>{enSoles(r2(diris - esperado))} más</b> de lo que suman los aportes. ¿Incluye el saldo del año anterior? Ese monto va como <b>Saldo inicial</b> en Tesorería, no en enero.</>,
        accion: puedeCerrar ? boton('Corregir monto DIRIS', () => alEditar(m), true) : undefined,
      })
    } else if (esperado !== null) {
      // Paso 1 contra paso 2, por régimen
      const dN = m.montoNombrados === null ? 0 : r2(m.montoNombrados - m.esperadoNombrados)
      const dC = m.montoCas === null ? 0 : r2(m.montoCas - m.esperadoCas)
      if (dN || dC) {
        subir('aviso')
        const partes = [dN && `Nombrado ${firmado(dN)}`, dC && `CAS ${firmado(dC)}`].filter(Boolean).join(' · ')
        pasos.push({
          texto: <>Diferencia entre lo que pagó la DIRIS y los aportes cargados: <b>{partes}</b>. Revisa en la Sábana los aportes de {nombreMes} (por ejemplo, los P2.3 o quien falta registrar).</>,
          accion: verAportes ? boton('Ver en la Sábana', () => navigate(`/panel/aportes?anio=${anio}&mes=${m.mes}`)) : undefined,
        })
      }
    }

    // Paso 3: lo que entró a caja (solo si ya se sabe cuánto pagó la DIRIS y el monto no está en duda)
    if (diris !== null && !montoDudoso) {
      const faltan = ([['DL 276', 'Nombrado', m.montoNombrados, m.tesoreriaNombrados], ['DL 1057', 'CAS', m.montoCas, m.tesoreriaCas]] as const)
        .filter(([, , pagado, enCaja]) => pagado !== null && pagado > 0 && enCaja === 0)
      if (faltan.length) {
        falta3 = true
        subir('aviso')
        pasos.push({
          texto: <>Falta el <b>paso 3</b>: registrar en Tesorería {faltan.length === 2 ? 'los 2 depósitos' : 'el depósito'} de la DIRIS: {faltan.map(([, n, p]) => `${n} ${enSoles(p ?? 0)}`).join(' y ')}.</>,
          accion: puedeRegistrar ? (
            <span className="flex flex-wrap gap-1.5">
              {faltan.map(([reg, n, p]) => boton(`Registrar ${n}`, () => alRegistrarDeposito({
                periodoAnio: anio, periodoMes: m.mes, regimen: reg, monto: p ?? 0,
                descripcion: `Depósito DIRIS ${n === 'CAS' ? 'CAS' : 'nombrados'} – ${MESES_LARGOS[m.mes - 1]} ${anio}`,
              }), true))}
            </span>
          ) : undefined,
        })
      }
      const distintos = ([['Nombrado', m.montoNombrados, m.tesoreriaNombrados], ['CAS', m.montoCas, m.tesoreriaCas]] as const)
        .filter(([, pagado, enCaja]) => pagado !== null && enCaja > 0 && r2(enCaja - pagado) !== 0)
      if (distintos.length) {
        subir('aviso')
        pasos.push({ texto: <>En Tesorería hay otro monto: {distintos.map(([n, p, e]) => `${n} registrado ${enSoles(e)} de ${enSoles(p ?? 0)}`).join(' · ')}. Revisa el depósito o corrige el monto DIRIS.</> })
      }
      if (m.tesoreriaSinRegimen > 0) {
        subir('aviso')
        pasos.push({ texto: <>Hay {enSoles(m.tesoreriaSinRegimen)} en depósitos sin régimen: edítalos en Tesorería e indica si son de nombrados o de CAS.</> })
      }
    }

    if (c && c.movimientosEnRevision > 0) {
      subir('info')
      pasos.push({ texto: <>{c.movimientosEnRevision === 1 ? 'Hay 1 movimiento' : `Hay ${c.movimientosEnRevision} movimientos`} de {nombreMes} en revisión: la Secretaría General debe aprobarlos antes de cerrar.</> })
    }

    if (!pasos.length) {
      pasos.push({
        texto: <>Los 3 pasos coinciden{esperado === null ? ' (aún no hay aportes cargados para comparar)' : ''}. Listo para cerrar el mes.</>,
        accion: puedeCerrar && c?.sePuedeCerrar ? boton('Cerrar mes', () => setAccion({ tipo: 'cerrar', mes: m.mes, cuadra: true }), true) : undefined,
      })
      return { tono: 'ok', etiqueta: '✓ Cuadra', pasos }
    }
    // Cerrar con observación solo cuando ya están los pasos 2 y 3 y lo que queda es una diferencia que se puede explicar
    if (puedeCerrar && c?.sePuedeCerrar && m.mes <= mesActual && diris !== null && !montoDudoso && !falta3) {
      pasos.push({ texto: <span className="text-slate-500">Si la diferencia está explicada, puedes cerrar el mes con una observación.</span>, accion: boton('Cerrar con observación', () => setAccion({ tipo: 'cerrar', mes: m.mes, cuadra: false })) })
    }
    const etiqueta = { error: 'Revisar', aviso: 'Pendiente', info: 'En revisión', ok: '✓ Cuadra', neutro: '' }[tono]
    return { tono, etiqueta, pasos }
  }

  const visibles = meses.filter((m) => m.mes <= Math.max(mesActual, ...meses.filter((x) => x.montoNombrados !== null || x.montoCas !== null).map((x) => x.mes)))

  return (
    <div>
      <div className="mb-3 grid gap-2 sm:grid-cols-3">
        <Paso n={1} color="violet" titulo="Debía llegar" texto="Suma de los aportes cargados de cada afiliado (Aportes)." />
        <Paso n={2} color="sky" titulo="DIRIS pagó" texto="Lo que dice la boleta o el reporte de la DIRIS. Lo ingresa la Secretaría General." />
        <Paso n={3} color="emerald" titulo="Entró a caja" texto="Depósitos de la DIRIS registrados por Economía y aprobados por la SG (Tesorería)." />
      </div>
      <div className="-mx-5 overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead className="text-[11px] uppercase tracking-wide text-slate-500">
            <tr className="text-right">
              <th className="px-5 py-2 text-left">Mes</th>
              <th className="px-2 py-2 text-violet-700">1 · Debía llegar</th>
              <th className="px-2 py-2 text-sky-700">2 · DIRIS pagó</th>
              <th className="px-2 py-2 text-emerald-700">3 · Entró a caja</th>
              <th className="px-5 py-2 text-left">Estado y qué hacer</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {visibles.map((m) => {
              const c = cierres.data?.find((x) => x.mes === m.mes)
              const ev = evaluar(m, c)
              const diris = total(m.montoNombrados, m.montoCas)
              const caja = r2(m.tesoreriaNombrados + m.tesoreriaCas + m.tesoreriaSinRegimen)
              return (
                <tr key={m.mes} id={`control-mes-${m.mes}`} className={`align-top ${elegido === m.mes ? 'bg-marca-50/60' : ''}`}>
                  <td className="whitespace-nowrap px-5 py-3 font-semibold text-slate-800">{MESES_LARGOS[m.mes - 1]}</td>
                  <td className="tabular whitespace-nowrap px-2 py-3 text-right">
                    {m.aportesRegistrados ? <>
                      <span className="font-semibold text-violet-800">{enSoles(r2(m.esperadoNombrados + m.esperadoCas))}</span>
                      <span className="block text-[11px] text-slate-500">Nom {enSoles(m.esperadoNombrados)} · CAS {enSoles(m.esperadoCas)}</span>
                    </> : <span className="text-xs text-slate-400">Sin aportes</span>}
                  </td>
                  <td className="tabular whitespace-nowrap px-2 py-3 text-right">
                    {diris !== null ? <>
                      <span className="font-semibold text-sky-800">{enSoles(diris)}</span>
                      <span className="block text-[11px] text-slate-500">Nom {enSoles(m.montoNombrados ?? 0)} · CAS {enSoles(m.montoCas ?? 0)}</span>
                      {m.afiliados !== null && <span className="block text-[11px] text-slate-400">{m.afiliados} afiliados</span>}
                      {puedeCerrar && !m.cerrado && (
                        <button type="button" onClick={() => alEditar(m)} className="mr-2 text-[11px] font-medium text-marca-700 hover:underline">Editar</button>
                      )}
                      {m.cambios > 1 && (
                        <button type="button" onClick={() => alHistorial(m.mes)} className="text-[11px] font-medium text-marca-700 hover:underline">
                          {m.cambios - 1} {m.cambios === 2 ? 'corrección' : 'correcciones'}
                        </button>
                      )}
                    </> : <span className="text-xs text-slate-400">—</span>}
                  </td>
                  <td className="tabular whitespace-nowrap px-2 py-3 text-right">
                    {caja ? <>
                      <span className="font-semibold text-emerald-800">{enSoles(caja)}</span>
                      <span className="block text-[11px] text-slate-500">Nom {enSoles(m.tesoreriaNombrados)} · CAS {enSoles(m.tesoreriaCas)}</span>
                    </> : <span className="text-xs text-slate-400">—</span>}
                  </td>
                  <td className="min-w-72 px-5 py-3">
                    {ev.etiqueta && <span className={`mb-1 inline-block rounded-full px-2 py-0.5 text-[11px] font-bold ring-1 ring-inset ${ETIQUETA[ev.tono]}`}>{ev.etiqueta}</span>}
                    <ul className="space-y-1.5">
                      {ev.pasos.map((p, i) => (
                        <li key={i} className="text-xs leading-relaxed text-slate-700">
                          {p.texto}
                          {p.accion && <div className="mt-1">{p.accion}</div>}
                        </li>
                      ))}
                    </ul>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <Dialogo abierto={accion !== null} titulo={accion?.tipo === 'reabrir' ? 'Reabrir mes' : 'Cerrar mes'} alCerrar={() => setAccion(null)}>
        {accion && <CerrarReabrir anio={anio} {...accion} alTerminar={() => { setAccion(null); alCambiar() }} />}
      </Dialogo>
    </div>
  )
}

function Paso({ n, color, titulo, texto }: { n: number; color: 'violet' | 'sky' | 'emerald'; titulo: string; texto: string }) {
  const c = { violet: 'bg-violet-50 text-violet-800 ring-violet-100', sky: 'bg-sky-50 text-sky-800 ring-sky-100', emerald: 'bg-emerald-50 text-emerald-800 ring-emerald-100' }[color]
  return (
    <div className={`rounded-xl px-3 py-2 ring-1 ${c}`}>
      <p className="text-[11px] font-bold uppercase tracking-wide">Paso {n} · {titulo}</p>
      <p className="text-xs opacity-80">{texto}</p>
    </div>
  )
}

/** Cerrar (observación obligatoria si no cuadra) o reabrir (motivo obligatorio) un mes. */
function CerrarReabrir({ anio, tipo, mes, cuadra, alTerminar }: { anio: number; tipo: 'cerrar' | 'reabrir'; mes: number; cuadra: boolean; alTerminar: () => void }) {
  const qc = useQueryClient()
  const setMensaje = useMensaje()
  const [texto, setTexto] = useState('')
  const [error, setError] = useState<string | null>(null)
  const nombre = `${MESES_LARGOS[mes - 1]} ${anio}`
  const exigeTexto = tipo === 'reabrir' || !cuadra
  const ejecutar = useMutation({
    mutationFn: () => tipo === 'cerrar'
      ? api(`/api/cierres/${anio}/${mes}`, { method: 'POST', body: { observacion: texto.trim() || null } })
      : api(`/api/cierres/${anio}/${mes}/reabrir`, { method: 'POST', body: { motivo: texto.trim() } }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['cierres', anio] })
      qc.invalidateQueries({ queryKey: ['consolidado', anio] })
      qc.invalidateQueries({ queryKey: ['aportes'] })
      setMensaje({ tipo: 'exito', texto: tipo === 'cerrar' ? `${nombre} cerrado.` : `${nombre} reabierto.` })
      alTerminar()
    },
    onError: (e) => setError(mensajeDeError(e)),
  })
  return (
    <form onSubmit={(e) => { e.preventDefault(); setError(null); ejecutar.mutate() }} className="space-y-4">
      <p className="text-sm text-slate-600">
        {tipo === 'cerrar'
          ? `Al cerrar ${nombre}, nadie podrá cambiar sus aportes ni sus movimientos hasta que la Secretaría General lo reabra.`
          : `Al reabrir ${nombre}, se podrán volver a cambiar sus aportes y movimientos. Ciérralo de nuevo al terminar la corrección.`}
      </p>
      {tipo === 'cerrar' && !cuadra && <Aviso tipo="info">El mes no cuadra en los 3 pasos: explica la diferencia para cerrarlo.</Aviso>}
      {error && <Aviso>{error}</Aviso>}
      <textarea aria-label={tipo === 'reabrir' ? 'Motivo' : 'Observación'} rows={3} maxLength={tipo === 'reabrir' ? 300 : 500} value={texto} onChange={(e) => setTexto(e.target.value)}
        placeholder={tipo === 'reabrir' ? 'Motivo de la reapertura (mínimo 10 caracteres)' : cuadra ? 'Observación (opcional)' : 'Explica la diferencia (mínimo 10 caracteres)'}
        className="block w-full rounded-lg border-0 px-3 py-2 text-sm shadow-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-marca-600" />
      <div className="flex justify-end gap-2">
        <Boton type="button" variante="secundario" onClick={alTerminar}>Cancelar</Boton>
        <Boton type="submit" variante={tipo === 'reabrir' ? 'peligro' : 'primario'} cargando={ejecutar.isPending} disabled={exigeTexto && texto.trim().length < 10}>
          {tipo === 'reabrir' ? 'Reabrir mes' : 'Cerrar mes'}
        </Boton>
      </div>
    </form>
  )
}
