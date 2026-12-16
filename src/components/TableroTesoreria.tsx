/*
 * Tablero del año en Tesorería (solo lo aprobado), con botones para cambiar el tipo de gráfico, como en Excel:
 * - Mes a mes: Columnas · Líneas · Áreas · Neto (ganancia o pérdida de cada mes). Línea del resultado acumulado.
 * - Egresos por categoría: Barras · Dona.
 * El tipo elegido se recuerda en este navegador. Tocar un mes o una categoría filtra la lista de movimientos.
 */
import { useQuery } from '@tanstack/react-query'
import { useMemo, useRef, useState, type ReactNode } from 'react'
import { api } from '../lib/api'
import { enSoles, MESES_LARGOS } from '../lib/formato'
import type { Movimiento } from '../lib/tipos'

const CORTOS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Set', 'Oct', 'Nov', 'Dic']
const COLORES = ['#DC2626', '#F59E0B', '#0B4DA2', '#7C3AED', '#0D9488', '#64748B', '#DB2777', '#65A30D']
type TipoMes = 'columnas' | 'lineas' | 'areas' | 'neto'
type TipoCat = 'barras' | 'dona'

/** Redondea hacia arriba a una escala «bonita» (100, 250, 500, 1000, 2500…). */
function techo(v: number) {
  if (v <= 0) return 100
  const p = 10 ** Math.floor(Math.log10(v))
  return [1, 2, 2.5, 5, 10].map((f) => f * p).find((x) => x >= v) ?? 10 * p
}
const corto = (v: number) => (Math.abs(v) >= 1000 ? `${(v / 1000).toFixed(1).replace('.0', '')}k` : String(Math.round(v)))

// Preferencias guardadas en el navegador (si el navegador no deja guardar, se usa la de siempre)
function leer<T extends string>(clave: string, validos: readonly T[], porDefecto: T): T {
  try {
    const v = localStorage.getItem(clave)
    return validos.includes(v as T) ? (v as T) : porDefecto
  } catch { return porDefecto }
}
function guardar(clave: string, valor: string) {
  try { localStorage.setItem(clave, valor) } catch { /* sin almacenamiento: no pasa nada */ }
}

const ICONOS: Record<TipoMes | TipoCat, ReactNode> = {
  columnas: <><rect x="3" y="8" width="3" height="9" /><rect x="8.5" y="4" width="3" height="13" /><rect x="14" y="10" width="3" height="7" /></>,
  lineas: <polyline points="2,15 7,9 11,12 18,4" fill="none" strokeWidth="2" />,
  areas: <polygon points="2,17 2,13 7,8 11,11 18,4 18,17" />,
  neto: <><rect x="3" y="5" width="3" height="5" /><rect x="8.5" y="10" width="3" height="5" /><rect x="14" y="3" width="3" height="7" /><line x1="1" x2="19" y1="10" y2="10" strokeWidth="1.2" /></>,
  barras: <><rect x="2" y="3" width="14" height="3" /><rect x="2" y="8.5" width="10" height="3" /><rect x="2" y="14" width="6" height="3" /></>,
  dona: <circle cx="10" cy="10" r="6.5" fill="none" strokeWidth="3.5" />,
}

function Selector<T extends TipoMes | TipoCat>({ opciones, valor, alCambiar, etiqueta }: { opciones: [T, string][]; valor: T; alCambiar: (t: T) => void; etiqueta: string }) {
  return (
    <div className="inline-flex rounded-lg bg-slate-100 p-0.5" role="group" aria-label={etiqueta}>
      {opciones.map(([t, texto]) => (
        <button key={t} type="button" aria-pressed={valor === t} onClick={() => alCambiar(t)} title={texto}
          className={`flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium ${valor === t ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}>
          <svg viewBox="0 0 20 20" className="size-3.5 fill-current stroke-current" aria-hidden>{ICONOS[t]}</svg>
          <span className="hidden sm:inline">{texto}</span>
        </button>
      ))}
    </div>
  )
}

function Leyenda({ items }: { items: [string, string, 'caja' | 'linea' | 'punteada'][] }) {
  return (
    <div className="flex flex-wrap gap-3 text-xs text-slate-600">
      {items.map(([texto, color, forma]) => (
        <span key={texto} className="flex items-center gap-1.5">
          {forma === 'caja' ? <i className="size-2.5 rounded-sm" style={{ background: color }} />
            : <i className="h-0.5 w-3 rounded" style={forma === 'linea' ? { background: color } : { backgroundImage: `linear-gradient(90deg, ${color} 60%, transparent 0)`, backgroundSize: '5px 2px' }} />}
          {texto}
        </span>
      ))}
    </div>
  )
}

export default function TableroTesoreria({ anio, mes, categoriaId, alElegirMes, alElegirCategoria }: {
  anio: number
  /** 1–12 o null (todo el año) */
  mes: number | null
  categoriaId: number | null
  alElegirMes: (mes: number | null) => void
  alElegirCategoria: (id: number | null) => void
}) {
  const datos = useQuery({
    queryKey: ['movimientos', 'tablero', anio],
    queryFn: () => api<Movimiento[]>(`/api/tesoreria/movimientos?desde=${anio}-01-01&hasta=${anio}-12-31&estado=APROBADO`),
  })
  const caja = useRef<HTMLDivElement>(null)
  const [tip, setTip] = useState<{ x: number; y: number; i: number; ancho: number } | null>(null)
  const [tipoMes, setTipoMes] = useState<TipoMes>(() => leer('sgs.tablero.mes', ['columnas', 'lineas', 'areas', 'neto'] as const, 'columnas'))
  const [tipoCat, setTipoCat] = useState<TipoCat>(() => leer('sgs.tablero.categorias', ['barras', 'dona'] as const, 'barras'))
  const [sobreCat, setSobreCat] = useState<number | null>(null)

  const { ing, egr, neto, acum, cats, hay } = useMemo(() => {
    const ing = Array<number>(12).fill(0)
    const egr = Array<number>(12).fill(0)
    const porCat = new Map<number, { id: number; nombre: string; meses: number[] }>()
    for (const m of datos.data ?? []) {
      const i = Number(m.fecha.slice(5, 7)) - 1
      if (m.tipo === 'INGRESO') ing[i] += m.monto
      else {
        egr[i] += m.monto
        const c = porCat.get(m.categoriaId) ?? { id: m.categoriaId, nombre: m.categoria, meses: Array<number>(12).fill(0) }
        c.meses[i] += m.monto
        porCat.set(m.categoriaId, c)
      }
    }
    const neto = ing.map((v, i) => v - egr[i])
    let s = 0
    return { ing, egr, neto, acum: neto.map((v) => (s += v)), cats: [...porCat.values()], hay: (datos.data ?? []).length > 0 }
  }, [datos.data])

  const categorias = cats
    .map((c) => ({ ...c, total: mes ? c.meses[mes - 1] : c.meses.reduce((a, b) => a + b, 0) }))
    .filter((c) => c.total > 0)
    .sort((a, b) => b.total - a.total)
    .map((c, k) => ({ ...c, color: COLORES[k % COLORES.length] }))
  const sumaCat = categorias.reduce((a, c) => a + c.total, 0)
  const maxCat = categorias[0]?.total || 1

  // Medidas del gráfico mes a mes
  const W = 720, H = 260, L = 46, R = 46, T = 12, B = 28
  const w = W - L - R, h = H - T - B, paso = w / 12, bw = paso * 0.3
  const cx = (i: number) => L + paso * i + paso / 2
  const max = techo(Math.max(...ing, ...egr))
  const maxNeto = techo(Math.max(1, ...neto.map(Math.abs)))
  const y = tipoMes === 'neto' ? (v: number) => T + h / 2 - (v / maxNeto) * (h / 2) : (v: number) => T + h - (v / max) * h
  const marcas = tipoMes === 'neto' ? [-maxNeto, -maxNeto / 2, 0, maxNeto / 2, maxNeto] : [0, 0.25, 0.5, 0.75, 1].map((f) => max * f)
  const minA = Math.min(0, ...acum), maxA = Math.max(1, ...acum)
  const ya = (v: number) => T + h - ((v - minA) / (maxA - minA || 1)) * h
  const puntos = (arr: number[], f: (v: number) => number) => arr.map((v, i) => `${cx(i)},${f(v)}`).join(' ')
  const verAcumulado = tipoMes !== 'areas'

  const leyenda: Record<TipoMes, [string, string, 'caja' | 'linea' | 'punteada'][]> = {
    columnas: [['Ingresos', '#10B981', 'caja'], ['Egresos', '#EF4444', 'caja'], ['Resultado acumulado', '#0B4DA2', 'linea']],
    lineas: [['Ingresos', '#10B981', 'linea'], ['Egresos', '#EF4444', 'linea'], ['Resultado acumulado', '#0B4DA2', 'punteada']],
    areas: [['Ingresos', '#10B98166', 'caja'], ['Egresos', '#EF444466', 'caja']],
    neto: [['Ganancia del mes', '#10B981', 'caja'], ['Pérdida del mes', '#EF4444', 'caja'], ['Resultado acumulado', '#0B4DA2', 'linea']],
  }

  // Dona
  const C = 85, Ro = 78, Ri = 48
  const p = (r: number, a: number) => `${C + r * Math.cos(a)},${C + r * Math.sin(a)}`
  const arcos = categorias.reduce<{ fin: number; lista: { c: (typeof categorias)[number]; d: string }[] }>((acc, c) => {
    const a1 = acc.fin, a2 = a1 + (c.total / (sumaCat || 1)) * Math.PI * 2
    const fin = a2 - 0.0001
    const g = fin - a1 > Math.PI ? 1 : 0
    acc.lista.push({ c, d: `M${p(Ro, a1)} A${Ro},${Ro} 0 ${g} 1 ${p(Ro, fin)} L${p(Ri, fin)} A${Ri},${Ri} 0 ${g} 0 ${p(Ri, a1)}Z` })
    return { fin: a2, lista: acc.lista }
  }, { fin: -Math.PI / 2, lista: [] }).lista
  const destacada = categorias.find((c) => c.id === (sobreCat ?? categoriaId))

  if (datos.isLoading) return null
  return (
    <section className="mb-6 rounded-xl bg-white shadow-sm ring-1 ring-slate-200" aria-label={`Tablero ${anio}`}>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-3.5">
        <h2 className="text-sm font-semibold text-slate-900">Tablero {anio} <span className="font-normal text-slate-500">· solo lo aprobado</span></h2>
        <span className="text-xs text-slate-500">Toca un mes o una categoría para filtrar los movimientos</span>
      </div>
      {!hay ? (
        <p className="px-5 py-8 text-center text-sm text-slate-500">Aún no hay movimientos aprobados en {anio}. El tablero se llena al aprobarlos.</p>
      ) : (
        <div className="grid lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
          <div className="relative border-slate-100 p-5 lg:border-r" ref={caja}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2.5">
                <p className="text-sm font-medium text-slate-800">Mes a mes</p>
                <Selector etiqueta="Tipo de gráfico mes a mes" valor={tipoMes} alCambiar={(t) => { setTipoMes(t); guardar('sgs.tablero.mes', t) }}
                  opciones={[['columnas', 'Columnas'], ['lineas', 'Líneas'], ['areas', 'Áreas'], ['neto', 'Neto']]} />
              </div>
              <Leyenda items={leyenda[tipoMes]} />
            </div>
            <svg key={tipoMes} viewBox={`0 0 ${W} ${H}`} className="graf-aparece mt-2 w-full" role="img" aria-label={`Ingresos y egresos aprobados de ${anio}, mes a mes`}>
              {marcas.map((v) => (
                <g key={v}>
                  <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke={v === 0 && tipoMes === 'neto' ? '#CBD5E1' : '#F1F5F9'} />
                  <text x={L - 8} y={y(v) + 4} textAnchor="end" fontSize="10" fill="#94A3B8">{corto(v)}</text>
                </g>
              ))}
              {verAcumulado && [minA, (minA + maxA) / 2, maxA].map((v) => <text key={v} x={W - R + 8} y={ya(v) + 4} fontSize="10" fill="#0B4DA2">{corto(v)}</text>)}

              {tipoMes === 'areas' && <>
                <polygon points={`${cx(0)},${y(0)} ${puntos(ing, y)} ${cx(11)},${y(0)}`} fill="#10B981" fillOpacity=".22" pointerEvents="none" />
                <polygon points={`${cx(0)},${y(0)} ${puntos(egr, y)} ${cx(11)},${y(0)}`} fill="#EF4444" fillOpacity=".22" pointerEvents="none" />
              </>}

              {CORTOS.map((m, i) => {
                const x = L + paso * i, sel = mes === i + 1
                return (
                  <g key={m} className="cursor-pointer" onClick={() => alElegirMes(sel ? null : i + 1)}
                    onMouseMove={(e) => { const r = caja.current!.getBoundingClientRect(); setTip({ x: e.clientX - r.left, y: e.clientY - r.top, i, ancho: r.width }) }}
                    onMouseLeave={() => setTip(null)}>
                    <rect x={x + 2} y={T} width={paso - 4} height={h} rx="6" fill={sel ? '#E0EDFF' : tip?.i === i ? '#F1F5F9' : 'transparent'} />
                    {tipoMes === 'columnas' && <>
                      <rect x={cx(i) - bw - 1} y={y(ing[i])} width={bw} height={T + h - y(ing[i])} rx="3" fill="#10B981" />
                      <rect x={cx(i) + 1} y={y(egr[i])} width={bw} height={T + h - y(egr[i])} rx="3" fill="#EF4444" />
                    </>}
                    {tipoMes === 'neto' && neto[i] !== 0 && <>
                      <rect x={cx(i) - paso * 0.28} y={Math.min(y(0), y(neto[i]))} width={paso * 0.56} height={Math.abs(y(neto[i]) - y(0))} rx="3" fill={neto[i] > 0 ? '#10B981' : '#EF4444'} />
                      <text x={cx(i)} y={neto[i] > 0 ? y(neto[i]) - 5 : y(neto[i]) + 13} textAnchor="middle" fontSize="10" fill={neto[i] > 0 ? '#047857' : '#B91C1C'}>{neto[i] > 0 ? '+' : ''}{corto(neto[i])}</text>
                    </>}
                    <text x={cx(i)} y={H - 8} textAnchor="middle" fontSize="11" fill={sel ? '#0B4DA2' : '#64748B'} fontWeight={sel ? 700 : 400}>{m}</text>
                  </g>
                )
              })}

              {(tipoMes === 'lineas' || tipoMes === 'areas') && ([[ing, '#10B981'], [egr, '#EF4444']] as const).map(([arr, color]) => (
                <g key={color} pointerEvents="none">
                  <polyline points={puntos(arr, y)} fill="none" stroke={color} strokeWidth={tipoMes === 'lineas' ? 2.5 : 2} strokeLinejoin="round" />
                  {tipoMes === 'lineas' && arr.map((v, i) => <circle key={i} cx={cx(i)} cy={y(v)} r="3.5" fill="#fff" stroke={color} strokeWidth="2" />)}
                </g>
              ))}
              {verAcumulado && (
                <g pointerEvents="none">
                  <polyline points={puntos(acum, ya)} fill="none" stroke="#0B4DA2" strokeWidth={tipoMes === 'lineas' ? 2 : 2.5} strokeLinejoin="round" strokeDasharray={tipoMes === 'lineas' ? '5 4' : undefined} />
                  {tipoMes !== 'lineas' && acum.map((v, i) => <circle key={i} cx={cx(i)} cy={ya(v)} r="3.5" fill="#fff" stroke="#0B4DA2" strokeWidth="2" />)}
                </g>
              )}
            </svg>
            {tip && (
              <div className="pointer-events-none absolute z-10 whitespace-nowrap rounded-lg bg-slate-900 px-3 py-2 text-xs leading-relaxed text-white shadow-lg"
                style={{ left: Math.min(tip.x + 12, tip.ancho - 200), top: tip.y - 10 }}>
                <b>{MESES_LARGOS[tip.i]} {anio}</b><br />Ingresos {enSoles(ing[tip.i])}<br />Egresos {enSoles(egr[tip.i])}
                <br />Resultado del mes {enSoles(neto[tip.i])}<br />Resultado acumulado {enSoles(acum[tip.i])}
              </div>
            )}
          </div>

          <div className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-medium text-slate-800">Egresos por categoría <span className="font-normal text-slate-500">· {mes ? MESES_LARGOS[mes - 1] : 'todo el año'}</span></p>
              <Selector etiqueta="Tipo de gráfico de categorías" valor={tipoCat} alCambiar={(t) => { setTipoCat(t); guardar('sgs.tablero.categorias', t) }}
                opciones={[['barras', 'Barras'], ['dona', 'Dona']]} />
            </div>
            {categorias.length === 0 ? <p className="mt-3 text-sm text-slate-500">Sin egresos aprobados{mes ? ' en este mes' : ''}.</p>
              : tipoCat === 'barras' ? (
                <ul key="barras" className="graf-aparece mt-2 space-y-0.5">
                  {categorias.map((c) => (
                    <li key={c.id}>
                      <button type="button" onClick={() => alElegirCategoria(categoriaId === c.id ? null : c.id)} aria-pressed={categoriaId === c.id}
                        className={`grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 rounded-lg px-2 py-1.5 text-left hover:bg-slate-50 ${categoriaId === c.id ? 'bg-marca-50 ring-1 ring-marca-600/20' : ''}`}>
                        <span className="truncate text-sm text-slate-800">{c.nombre}</span>
                        <span className="tabular text-xs text-slate-600">{enSoles(c.total)} · {Math.round((c.total / sumaCat) * 100)}%</span>
                        <span className="col-span-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
                          <span className="block h-full rounded-full bg-red-500/80" style={{ width: `${(c.total / maxCat) * 100}%`, transition: 'width .6s' }} />
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <div key="dona" className="graf-aparece mt-3 grid items-center gap-4 sm:grid-cols-[10rem_minmax(0,1fr)]">
                  <svg viewBox="0 0 170 170" className="mx-auto w-40" role="img" aria-label="Egresos por categoría en una dona">
                    {arcos.map(({ c, d }) => (
                      <path key={c.id} d={d} fill={c.color} className="cursor-pointer"
                        opacity={categoriaId && categoriaId !== c.id ? 0.35 : 1}
                        style={{ transform: destacada?.id === c.id ? 'scale(1.05)' : undefined, transformOrigin: '85px 85px', transition: 'transform .2s, opacity .2s' }}
                        onMouseEnter={() => setSobreCat(c.id)} onMouseLeave={() => setSobreCat(null)}
                        onClick={() => alElegirCategoria(categoriaId === c.id ? null : c.id)}>
                        <title>{c.nombre}: {enSoles(c.total)}</title>
                      </path>
                    ))}
                    <text x="85" y="78" textAnchor="middle" fontSize="10" fill="#64748B">{destacada ? `${Math.round((destacada.total / sumaCat) * 100)}%` : 'Total'}</text>
                    <text x="85" y="97" textAnchor="middle" fontSize="14" fontWeight="700" fill="#0F172A">{enSoles(destacada ? destacada.total : sumaCat).replace('.00', '')}</text>
                  </svg>
                  <ul className="space-y-0.5">
                    {categorias.map((c) => (
                      <li key={c.id}>
                        <button type="button" onClick={() => alElegirCategoria(categoriaId === c.id ? null : c.id)} aria-pressed={categoriaId === c.id}
                          onMouseEnter={() => setSobreCat(c.id)} onMouseLeave={() => setSobreCat(null)}
                          className={`flex w-full items-center gap-2 rounded-md px-2 py-1 text-left text-xs hover:bg-slate-50 ${categoriaId === c.id ? 'bg-marca-50' : ''}`}>
                          <i className="size-2.5 flex-none rounded-sm" style={{ background: c.color }} />
                          <span className="min-w-0 flex-1 truncate text-slate-800">{c.nombre}</span>
                          <b className="tabular font-semibold text-slate-900">{Math.round((c.total / sumaCat) * 100)}%</b>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            {sumaCat > 0 && <p className="mt-2 px-2 text-xs text-slate-500">Total egresos: <b className="tabular text-slate-900">{enSoles(sumaCat)}</b></p>}
          </div>
        </div>
      )}
    </section>
  )
}
