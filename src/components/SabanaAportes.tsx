import { useQuery } from '@tanstack/react-query'
import { useState, type CSSProperties } from 'react'
import { Aviso, Cargando, Tarjeta, Vacio } from './ui'
import { api, mensajeDeError } from '../lib/api'
import { useAuth } from '../lib/auth'
import { COLORES_REGIMEN, COLORES_REGIMEN_DEFECTO, guardarColoresRegimen, leerColoresRegimen, type ColoresRegimen, type RegimenSabana } from '../lib/coloresRegimen'
import { enSoles } from '../lib/formato'
import type { CodigoAporte } from '../lib/tipos'

type Fila = {
  id: number; dni: string; nombre: string; establecimiento: string; regimen: 'DL 276' | 'DL 1057'
  estado: string; fechaAfiliacion: string; meses: (string | null)[]
}
type FiltroRegimen = 'todos' | 'DL 276' | 'DL 1057'
/** Qué buscar en el mes elegido. */
type EnMes = 'todos' | 'con' | 'falta' | '12' | '10' | '62' | 'P2.3' | '2.3'
const EN_MES: [EnMes, string][] = [['todos', 'Todo'], ['con', 'Con aporte'], ['falta', 'Falta registro'], ['12', 'Código 12'], ['10', 'Código 10'], ['62', 'Código 62'], ['P2.3', 'Código P2.3'], ['2.3', 'Código 2.3 (pendiente)']]

const MES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Set', 'Oct', 'Nov', 'Dic']
/**
 * Paletas de color de los meses (cada usuario elige la suya; se recuerda en este navegador).
 * claro: el texto del botón del mes va oscuro porque el color es claro. sin: sin tintes (para imprimir).
 */
type Paleta = 'arcoiris' | 'pastel' | 'trimestres' | 'institucional' | 'sin'
const PALETAS: Record<Paleta, { nombre: string; colores: string[]; claro?: (i: number) => boolean; tinte: string }> = {
  arcoiris: { nombre: 'Arcoíris', tinte: '14', colores: ['#C0392B', '#D35400', '#B7791F', '#7A9A01', '#0E8C6B', '#0B8BA6', '#2563EB', '#4F46E5', '#7C3AED', '#A21CAF', '#BE185D', '#6B4F3A'] },
  pastel: { nombre: 'Pastel', tinte: '33', claro: () => true, colores: ['#E8A09A', '#F0B67F', '#E9CF7A', '#B9D08A', '#8FCFB6', '#8CCBDA', '#9DB8EE', '#AFA9EC', '#C6A6EE', '#E0A2DD', '#EEA3C2', '#C2AA94'] },
  trimestres: { nombre: 'Trimestres', tinte: '14', colores: ['#2563EB', '#2563EB', '#2563EB', '#0E8C6B', '#0E8C6B', '#0E8C6B', '#B7791F', '#B7791F', '#B7791F', '#7C3AED', '#7C3AED', '#7C3AED'] },
  institucional: { nombre: 'Institucional', tinte: '1A', claro: (i) => i < 4, colores: ['#9CC3EE', '#8AB7EA', '#78ABE5', '#669FE0', '#5493DB', '#4287D6', '#3279C9', '#2A6CB8', '#225FA6', '#1A5294', '#134682', '#0B3970'] },
  sin: { nombre: 'Sin colores', tinte: '00', claro: () => true, colores: Array<string>(12).fill('#F1F5F9') },
}
const CLAVE_PALETA = 'sgs.sabana.paleta'
const paletaGuardada = (): Paleta => {
  try { const v = localStorage.getItem(CLAVE_PALETA); return v && v in PALETAS ? (v as Paleta) : 'arcoiris' } catch { return 'arcoiris' }
}
const MES_LARGO = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Setiembre', 'Octubre', 'Noviembre', 'Diciembre']
const r2 = (n: number) => Math.round(n * 100) / 100

/**
 * Colores del régimen (en toda la sábana). Cada usuario los elige en «Colores de régimen»; por defecto,
 * Nombrado en azul y CAS en verde. El color va en la variable --reg y de ahí salen el borde, el texto y el fondo.
 */
const REG = {
  'DL 276': { corto: 'Nombrado', largo: 'Nombrado (DL 276)' },
  'DL 1057': { corto: 'CAS', largo: 'CAS (DL 1057)' },
} as const
const conReg = (hex: string) => ({ '--reg': hex }) as CSSProperties
/** Texto en el color del régimen, oscurecido para leerse sobre blanco (y aclarado en modo noche). */
const TEXTO_REG = 'text-[color-mix(in_srgb,var(--reg)_80%,black)] noche:text-[color-mix(in_srgb,var(--reg)_65%,white)]'
const FILA_REG = 'hover:bg-[color-mix(in_srgb,var(--reg)_9%,transparent)]'

/** Colores de cada código (neutros, para no confundirse con los del régimen). */
function claseCodigo(c: string) {
  if (c === '12') return 'bg-white text-slate-800 ring-1 ring-slate-300'
  if (c === '10') return 'bg-indigo-100 text-indigo-800'
  if (c === '62') return 'bg-violet-200 text-violet-900'
  if (c === 'P2.3') return 'bg-teal-100 text-teal-800'
  if (c === '2.3') return 'bg-amber-200 text-amber-900'
  return 'bg-slate-200 text-slate-700'
}

/**
 * Sábana de aportes: una fila por afiliado y una columna por mes, con filtros por régimen, establecimiento y
 * «solo con 2.3 o sin registro», totales por mes (por régimen) y descarga en Excel. Al tocar una fila se abre su ficha.
 */
export default function SabanaAportes({ anio, mesInicial = 0, alElegir }: { anio: number; mesInicial?: number; alElegir: (f: Fila) => void }) {
  const datos = useQuery({ queryKey: ['aportes', 'sabana', anio], queryFn: () => api<Fila[]>(`/api/aportes/sabana?anio=${anio}`) })
  const codigos = useQuery({ queryKey: ['codigos-aporte'], queryFn: () => api<CodigoAporte[]>('/api/aportes/codigos'), staleTime: Infinity })
  const [regimen, setRegimen] = useState<FiltroRegimen>('todos')
  const [establecimiento, setEstablecimiento] = useState('')
  const [revisar, setRevisar] = useState(false)
  const [texto, setTexto] = useState('')
  const [mes, setMes] = useState(mesInicial) // 0 = todos los meses
  const [enMes, setEnMes] = useState<EnMes>('todos')
  const [paleta, setPaletaEstado] = useState<Paleta>(paletaGuardada)
  const setPaleta = (p: Paleta) => { setPaletaEstado(p); try { localStorage.setItem(CLAVE_PALETA, p) } catch { /* sin almacenamiento */ } }
  const P = PALETAS[paleta]
  const usuario = useAuth().sesion?.nombre ?? ''
  const [colorReg, setColorRegEstado] = useState<ColoresRegimen>(() => leerColoresRegimen(usuario))
  const [verColores, setVerColores] = useState(false)
  const setColorReg = (c: ColoresRegimen) => { setColorRegEstado(c); guardarColoresRegimen(usuario, c) }
  const COLOR_MES = P.colores

  const monto = (c: string | null) => (c ? codigos.data?.find((x) => x.codigo === c)?.monto ?? 0 : 0)
  const filas = datos.data ?? []
  const establecimientos = [...new Set(filas.map((f) => f.establecimiento))].sort()
  const t = texto.trim().toLowerCase()
  // Meses a revisar: desde el mes de afiliación (o enero) hasta el último mes con algún aporte en el año
  const ultimoMes = Math.max(0, ...filas.flatMap((f) => f.meses.map((m, i) => (m ? i + 1 : 0))))
  const desde = (f: Fila) => (Number(f.fechaAfiliacion.slice(0, 4)) < anio ? 1 : Number(f.fechaAfiliacion.slice(5, 7)))
  const pendiente = (f: Fila) => f.meses.some((m, i) => i + 1 >= desde(f) && i + 1 <= ultimoMes && (m === null || m === '2.3'))
  // Filtro del mes elegido: «falta» = le tocaba (ya afiliado) y no tiene registro
  const cumpleMes = (f: Fila) => {
    if (!mes || enMes === 'todos') return true
    const c = f.meses[mes - 1]
    if (enMes === 'con') return !!c
    if (enMes === 'falta') return !c && mes >= desde(f)
    return c === enMes
  }
  const vis = filas.filter((f) => (regimen === 'todos' || f.regimen === regimen) && (!establecimiento || f.establecimiento === establecimiento)
    && (!revisar || pendiente(f)) && cumpleMes(f) && (!t || f.nombre.toLowerCase().includes(t) || f.dni.includes(t)))
  const elegirMes = (m: number) => { setMes((x) => (x === m ? 0 : m)); if (!m) setEnMes('todos') }
  // Columna del mes: tinte suave de su color; con un mes elegido, las demás se atenúan
  const resalta = (i: number) => (mes && mes !== i + 1 ? 'opacity-30' : '')
  const tinte = (i: number, fuerza = P.tinte) => (paleta === 'sin'
    ? (mes === i + 1 ? { backgroundColor: '#F1F5F9' } : {})
    : { backgroundColor: `${COLOR_MES[i]}${mes === i + 1 ? '2E' : fuerza}` })
  const textoMes = (i: number) => (P.claro?.(i) ? '#1E293B' : '#FFFFFF')

  const totales = (lista: Fila[]) => MES.map((_, i) => ({
    cantidad: lista.filter((f) => f.meses[i]).length,
    soles: r2(lista.reduce((s, f) => s + monto(f.meses[i]), 0)),
  }))
  const porRegimen = (['DL 276', 'DL 1057'] as const).filter((r) => regimen === 'todos' || regimen === r)
    .map((r) => ({ r, tot: totales(vis.filter((f) => f.regimen === r)), n: vis.filter((f) => f.regimen === r).length }))
  const general = totales(vis)
  const chip = (activo: boolean, color = 'bg-slate-800 text-white') =>
    `rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset transition ${activo ? `${color} ring-transparent` : 'text-slate-600 ring-slate-300 hover:bg-slate-50'}`

  return (
    <Tarjeta titulo={`Sábana de aportes ${anio}`}
      accion={
        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600">
            <span className="flex gap-px" aria-hidden>{P.colores.filter((_, i) => i % 2 === 0).map((c, i) => <i key={i} className="size-2.5 rounded-sm ring-1 ring-black/5" style={{ backgroundColor: c }} />)}</span>
            <select aria-label="Colores" value={paleta} onChange={(e) => setPaleta(e.target.value as Paleta)}
              className="rounded-lg border-0 py-1 pl-2 pr-8 text-xs font-semibold ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-marca-600">
              {(Object.keys(PALETAS) as Paleta[]).map((k) => <option key={k} value={k}>Colores: {PALETAS[k].nombre}</option>)}
            </select>
          </label>
          <button type="button" aria-expanded={verColores} onClick={() => setVerColores((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-semibold text-slate-600 ring-1 ring-inset ring-slate-300 hover:bg-slate-50">
            <span className="flex gap-px" aria-hidden>{(['DL 276', 'DL 1057'] as const).map((r) => <i key={r} className="size-2.5 rounded-sm" style={{ backgroundColor: colorReg[r] }} />)}</span>
            Colores de régimen
          </button>
          <button type="button" className="text-sm font-medium text-marca-700 hover:underline" onClick={() => exportar(anio, vis, monto)}>Descargar Excel (CSV)</button>
        </div>
      }>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <button type="button" aria-pressed={regimen === 'todos'} className={chip(regimen === 'todos')} onClick={() => setRegimen('todos')}>Todos</button>
        {(['DL 276', 'DL 1057'] as const).map((r) => (
          <button key={r} type="button" aria-pressed={regimen === r} className={chip(regimen === r, 'text-white')} onClick={() => setRegimen(r)}
            style={regimen === r ? { backgroundColor: colorReg[r] } : undefined}>{REG[r].corto}</button>
        ))}
        <button type="button" aria-pressed={revisar} className={chip(revisar, 'bg-amber-500 text-white')} onClick={() => setRevisar((v) => !v)}>Solo con 2.3 o sin registro</button>
        <select aria-label="Establecimiento" value={establecimiento} onChange={(e) => setEstablecimiento(e.target.value)}
          className="rounded-lg border-0 py-1 pl-2 pr-8 text-xs ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-marca-600">
          <option value="">Todos los establecimientos</option>
          {establecimientos.map((e) => <option key={e} value={e}>{e}</option>)}
        </select>
        <select aria-label="Mes" value={mes} onChange={(e) => elegirMes(Number(e.target.value))}
          className="rounded-lg border-0 py-1 pl-2 pr-8 text-xs font-semibold ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-marca-600"
          style={mes && paleta !== 'sin' ? { backgroundColor: `${COLOR_MES[mes - 1]}1A`, boxShadow: `inset 0 0 0 1px ${COLOR_MES[mes - 1]}` } : undefined}>
          <option value={0}>Todos los meses</option>
          {MES_LARGO.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
        </select>
        {mes > 0 && (
          <select aria-label={`Qué ver en ${MES_LARGO[mes - 1]}`} value={enMes} onChange={(e) => setEnMes(e.target.value as EnMes)}
            className="rounded-lg border-0 py-1 pl-2 pr-8 text-xs font-semibold ring-1 ring-inset focus:ring-2 focus:ring-marca-600"
            style={paleta !== 'sin' ? { backgroundColor: `${COLOR_MES[mes - 1]}1A`, boxShadow: `inset 0 0 0 1px ${COLOR_MES[mes - 1]}` } : undefined}>
            {EN_MES.map(([v, tx]) => <option key={v} value={v}>{MES_LARGO[mes - 1]}: {tx}</option>)}
          </select>
        )}
        <input type="search" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Buscar DNI o apellidos" aria-label="Buscar en la sábana"
          className="ml-auto w-48 rounded-lg border-0 px-3 py-1 text-xs ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-marca-600" />
      </div>
      {verColores && (
        <div className="mb-3 rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200 noche:bg-white/5">
          {(['DL 276', 'DL 1057'] as const).map((r: RegimenSabana) => {
            const otro = r === 'DL 276' ? colorReg['DL 1057'] : colorReg['DL 276']
            return (
              <div key={r} className="mb-2.5">
                <p className="mb-1.5 text-xs font-semibold text-slate-700">{REG[r].largo}</p>
                <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={`Color de ${REG[r].corto}`}>
                  {COLORES_REGIMEN.map((c) => (
                    <button key={c.hex} type="button" role="radio" aria-checked={colorReg[r] === c.hex} disabled={c.hex === otro}
                      title={c.hex === otro ? `${c.nombre}: ya lo usa ${r === 'DL 276' ? 'CAS' : 'Nombrado'}` : c.nombre} aria-label={c.nombre}
                      onClick={() => setColorReg({ ...colorReg, [r]: c.hex })}
                      className={`h-6 w-9 rounded-md transition disabled:cursor-not-allowed disabled:opacity-20 ${colorReg[r] === c.hex ? 'ring-2 ring-slate-900 ring-offset-2 noche:ring-white noche:ring-offset-[#0b1d4a]' : 'hover:scale-110'}`}
                      style={{ backgroundColor: c.hex }} />
                  ))}
                </div>
              </div>
            )
          })}
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
            <span>Se guarda para tu usuario en este navegador. Los dos regímenes no pueden tener el mismo color.</span>
            <button type="button" className="rounded-lg px-2 py-1 text-xs font-semibold text-slate-600 ring-1 ring-inset ring-slate-300 hover:bg-white"
              onClick={() => setColorReg(COLORES_REGIMEN_DEFECTO)}>Restablecer</button>
          </div>
        </div>
      )}

      {mes > 0 && datos.data && (
        <p className="mb-3 rounded-lg px-3 py-2 text-sm text-slate-800 ring-1 ring-slate-200" style={{ backgroundColor: paleta === 'sin' ? '#F8FAFC' : `${COLOR_MES[mes - 1]}1A`, borderLeft: `4px solid ${paleta === 'sin' ? '#64748B' : COLOR_MES[mes - 1]}` }}>
          <b>{MES_LARGO[mes - 1]} {anio}</b>{enMes !== 'todos' && <> · {EN_MES.find(([v]) => v === enMes)?.[1].toLowerCase()}</>}: <b>{vis.length}</b> {vis.length === 1 ? 'afiliado' : 'afiliados'}
          {' · '}{enSoles(r2(vis.reduce((s, f) => s + monto(f.meses[mes - 1]), 0)))} en el mes
          {' '}<button type="button" className="ml-2 font-medium underline" onClick={() => elegirMes(0)}>Quitar filtro de mes</button>
        </p>
      )}
      {datos.isPending ? <Cargando /> : datos.isError ? <Aviso>{mensajeDeError(datos.error)}</Aviso> : vis.length === 0 ? <Vacio>Ningún afiliado con estos filtros.</Vacio> : (
        <div className="-mx-5 max-h-[34rem] overflow-auto">
          <table className="min-w-full border-separate border-spacing-0 text-xs">
            <thead className="sticky top-0 z-10 bg-white text-[11px] uppercase tracking-wide text-slate-500">
              <tr>
                <th className="sticky left-0 z-20 bg-white px-4 py-2 text-left">Afiliado</th>
                <th className="px-1 py-2">Régimen</th>
                {MES.map((m, i) => (
                  <th key={m} className={`px-0.5 py-1 text-center ${resalta(i)}`} style={tinte(i, paleta === 'pastel' ? '40' : '24')}>
                    <button type="button" onClick={() => elegirMes(i + 1)} aria-pressed={mes === i + 1} title={`Filtrar por ${MES_LARGO[i].toLowerCase()}`}
                      className={`min-w-10 rounded-md px-1.5 py-1 font-bold uppercase shadow-sm transition hover:brightness-110 ${paleta === 'sin' ? 'ring-1 ring-slate-300' : ''} ${mes === i + 1 ? 'ring-2 ring-slate-900 ring-offset-1' : ''}`}
                      style={{ backgroundColor: COLOR_MES[i], color: textoMes(i) }}>{m}</button>
                  </th>
                ))}
                <th className="px-3 py-2 text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              {vis.map((f) => {
                const c = REG[f.regimen], hex = colorReg[f.regimen]
                return (
                  <tr key={f.id} tabIndex={0} onClick={() => alElegir(f)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); alElegir(f) } }}
                    className={`cursor-pointer ${FILA_REG} focus:outline-2 focus:outline-marca-600`} style={conReg(hex)} title="Abrir su ficha de aportes">
                    <td className={`sticky left-0 max-w-56 border-b border-l-4 border-b-slate-100 bg-white px-3 py-1.5 noche:bg-[#0b1d4a]`} style={{ borderLeftColor: hex }}>
                      <span className={`block truncate font-semibold ${TEXTO_REG}`}>{f.nombre}{f.estado !== 'ACTIVO' && <span className="ml-1 font-normal text-red-600">(desafiliado)</span>}</span>
                      <span className="block truncate text-[11px] text-slate-500">{f.dni} · {f.establecimiento}</span>
                    </td>
                    <td className="border-b border-b-white px-1 text-center"><span className="rounded-full px-2 py-0.5 text-[10px] font-bold text-white" style={{ backgroundColor: hex }}>{c.corto}</span></td>
                    {f.meses.map((m, i) => (
                      <td key={i} className={`border-b border-b-white px-0.5 py-1.5 text-center ${resalta(i)}`} style={tinte(i)}>
                        {m ? <span className={`inline-block min-w-8 rounded px-1 py-0.5 font-semibold tabular ${claseCodigo(m)}`}>{m}</span>
                          : i + 1 >= desde(f) && i + 1 <= ultimoMes
                            ? <span className="inline-block min-w-8 rounded bg-red-50 px-1 py-0.5 font-bold text-red-500 ring-1 ring-red-200" title="Falta registro">—</span>
                            : <span className="text-slate-300" title="Antes de afiliarse o mes sin planilla">·</span>}
                      </td>
                    ))}
                    <td className={`border-b border-b-white px-3 text-right font-semibold tabular ${TEXTO_REG}`}>{enSoles(r2(f.meses.reduce((s, m) => s + monto(m), 0)))}</td>
                  </tr>
                )
              })}
            </tbody>
            <tfoot className="bg-white text-[11px]">
              {porRegimen.map(({ r, tot, n }) => (
                <tr key={r} className={TEXTO_REG} style={conReg(colorReg[r])}>
                  <td className="sticky left-0 border-l-4 bg-white px-3 py-1.5 font-semibold" style={{ borderLeftColor: colorReg[r] }}>{REG[r].corto} · {n}</td><td />
                  {tot.map((x, i) => <td key={i} className={`px-0.5 text-center tabular ${resalta(i)}`} style={tinte(i)}>{x.cantidad ? <><b>{Math.round(x.soles).toLocaleString('es-PE')}</b><span className="block text-slate-400">{x.cantidad}</span></> : '—'}</td>)}
                  <td className="px-3 text-right font-bold tabular">{enSoles(r2(tot.reduce((s, x) => s + x.soles, 0)))}</td>
                </tr>
              ))}
              <tr className="border-t-2 font-bold text-slate-900">
                <td className="sticky left-0 border-t-2 border-slate-300 bg-white px-4 py-1.5">Total · {vis.length}</td><td className="border-t-2 border-slate-300" />
                {general.map((x, i) => <td key={i} className={`border-t-2 border-slate-300 px-0.5 text-center tabular ${resalta(i)}`} style={tinte(i, paleta === 'pastel' ? '40' : '24')}>{x.cantidad ? Math.round(x.soles).toLocaleString('es-PE') : '—'}</td>)}
                <td className="border-t-2 border-slate-300 px-3 text-right tabular">{enSoles(r2(general.reduce((s, x) => s + x.soles, 0)))}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
        {(['DL 276', 'DL 1057'] as const).map((r) => <span key={r} className="inline-flex items-center gap-1"><i className="h-3 w-1 rounded" style={{ backgroundColor: colorReg[r] }} />{REG[r].largo}</span>)}
        {['12', '10', '62', 'P2.3', '2.3'].map((c) => <span key={c} className={`rounded px-1.5 font-semibold ${claseCodigo(c)}`}>{c}</span>)}
        <span className="rounded bg-red-50 px-1.5 font-bold text-red-500 ring-1 ring-red-200">—</span><span>falta registro</span>
        <span><span className="text-slate-300">·</span> antes de afiliarse o mes sin planilla</span>
        <span className="ml-auto">Toca una fila para abrir su ficha y corregir.</span>
      </div>
    </Tarjeta>
  )
}

export type { Fila as FilaSabana }

function exportar(anio: number, filas: Fila[], monto: (c: string | null) => number) {
  const enc = ['DNI', 'Apellidos y nombres', 'Establecimiento', 'Condición', ...MES.map((m) => m.toUpperCase()), 'Total S/']
  const lineas = [enc, ...filas.map((f) => [f.dni, f.nombre, f.establecimiento, f.regimen === 'DL 276' ? 'NOMBRADO' : 'CAS',
    ...f.meses.map((m) => m ?? ''), r2(f.meses.reduce((s, m) => s + monto(m), 0)).toFixed(2)])]
  const csv = '\uFEFF' + lineas.map((l) => l.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(';')).join('\r\n')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  a.download = `sabana-aportes-${anio}.csv`
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
