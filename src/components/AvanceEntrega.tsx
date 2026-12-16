/*
 * Avance de la entrega del Presente Navideño: % entregado (entregados / los que acreditan),
 * entregas de los últimos días y avance por establecimiento (los más atrasados primero).
 * Se calcula con la misma lista de la pantalla: no hace otra petición.
 */
import { useMemo, useState } from 'react'
import { calcularAvance, diaLima, porcentaje as pct } from '../lib/avanceEntrega'
import type { Presente as FilaPresente } from '../lib/tipos'

const tono = (p: number) => (p >= 100 ? 'bg-emerald-500' : p >= 50 ? 'bg-marca-600' : 'bg-amber-500')
const VISIBLES = 8
const DIAS = 7

function Anillo({ p }: { p: number }) {
  const r = 52
  const c = 2 * Math.PI * r
  const color = p >= 100 ? '#059669' : p >= 50 ? '#1D7AD6' : '#E6A817'
  return (
    <svg viewBox="0 0 120 120" className="size-36 flex-none -rotate-90" role="img" aria-label={`${p} % entregado`}>
      <circle cx="60" cy="60" r={r} fill="none" stroke="#E2E8F0" strokeWidth="12" />
      <circle cx="60" cy="60" r={r} fill="none" stroke={color} strokeWidth="12" strokeLinecap="round"
        strokeDasharray={c} strokeDashoffset={c * (1 - p / 100)} style={{ transition: 'stroke-dashoffset .9s cubic-bezier(.2,.7,.2,1)' }} />
      <text x="60" y="60" transform="rotate(90 60 60)" textAnchor="middle" dominantBaseline="central" className="fill-slate-900 text-[26px] font-bold">{p}%</text>
    </svg>
  )
}

export default function AvanceEntrega({ filas, alElegirEess }: { filas: FilaPresente[]; alElegirEess: (nombre: string) => void }) {
  const [orden, setOrden] = useState<'avance' | 'nombre'>('avance')
  const [todos, setTodos] = useState(false)
  // El día de hoy en Lima (se fija al abrir la pantalla)
  const [hoyLima] = useState(() => diaLima(new Date().toISOString()))

  const { entregados, total, grupos, dias, hoy, completos } = useMemo(() => calcularAvance(filas, hoyLima, DIAS), [filas, hoyLima])

  const ordenados = useMemo(() => [...grupos].sort((a, b) => orden === 'nombre'
    ? a.nombre.localeCompare(b.nombre, 'es')
    : pct(a.entregados, a.total) - pct(b.entregados, b.total) || (b.total - b.entregados) - (a.total - a.entregados)), [grupos, orden])

  if (!total) return null
  const p = pct(entregados, total)
  const faltan = total - entregados
  const maxDia = Math.max(1, ...dias.map((d) => d.n))
  const lista = todos ? ordenados : ordenados.slice(0, VISIBLES)

  return (
    <section className="mb-6 grid gap-6 rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]" aria-label="Avance de la entrega">
      <div>
        <h2 className="text-sm font-semibold text-slate-900">Avance de la entrega</h2>
        <div className="mt-3 flex items-center gap-5">
          <Anillo p={p} />
          <div className="min-w-0">
            <p className="tabular text-2xl font-semibold text-slate-900">{entregados} <span className="text-base font-normal text-slate-500">de {total}</span></p>
            <p className="text-sm text-slate-600">ya recibieron su presente</p>
            <p className={`mt-2 text-sm font-medium ${faltan ? 'text-amber-700' : 'text-emerald-700'}`}>{faltan ? `Faltan ${faltan} por recoger` : '¡Entrega completa!'}</p>
            <p className="mt-1 text-xs text-slate-500">{completos} de {grupos.length} establecimientos completos · hoy: {hoy} {hoy === 1 ? 'entrega' : 'entregas'}</p>
          </div>
        </div>
        <div className="mt-5">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Entregas de los últimos {DIAS} días</p>
          <div className="mt-2 flex h-24 items-end gap-1.5">
            {dias.map((d) => (
              <div key={d.clave} className="flex flex-1 flex-col items-center gap-1" title={`${d.etiqueta}: ${d.n}`}>
                <span className="tabular text-[11px] text-slate-500">{d.n || ''}</span>
                <span className="w-full rounded-t bg-marca-600/80" style={{ height: `${(d.n / maxDia) * 56}px`, minHeight: d.n ? 3 : 1 }} />
                <span className="text-[10px] text-slate-500">{d.etiqueta}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-900">Por establecimiento</h2>
          <div className="flex rounded-lg bg-slate-100 p-0.5 text-xs" role="group" aria-label="Ordenar">
            {([['avance', 'Menor avance'], ['nombre', 'Nombre']] as const).map(([v, t]) => (
              <button key={v} type="button" aria-pressed={orden === v} onClick={() => setOrden(v)}
                className={`rounded-md px-2.5 py-1 font-medium ${orden === v ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}`}>{t}</button>
            ))}
          </div>
        </div>
        <ul className="mt-3 space-y-1">
          {lista.map((g) => {
            const pg = pct(g.entregados, g.total)
            return (
              <li key={g.nombre}>
                <button type="button" onClick={() => alElegirEess(g.nombre)} title="Ver quiénes faltan en la lista"
                  className="grid w-full grid-cols-[minmax(0,1fr)_90px] items-center gap-x-3 gap-y-1 rounded-lg px-2 py-1.5 text-left hover:bg-slate-50 sm:grid-cols-[minmax(0,14rem)_minmax(0,1fr)_90px]">
                  <span className="col-start-1 row-start-1 truncate text-sm text-slate-800">{g.nombre}</span>
                  <span className="col-span-2 col-start-1 row-start-2 h-2 overflow-hidden rounded-full bg-slate-100 sm:col-span-1 sm:col-start-2 sm:row-start-1">
                    <span className={`block h-full rounded-full ${tono(pg)}`} style={{ width: `${pg}%`, transition: 'width .7s' }} />
                  </span>
                  <span className="tabular col-start-2 row-start-1 text-right text-xs text-slate-600 sm:col-start-3">
                    {pg === 100 ? <span className="font-medium text-emerald-700">✓ {g.total}/{g.total}</span> : <>{g.entregados}/{g.total} · <b className="text-slate-900">{pg}%</b></>}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
        {ordenados.length > VISIBLES && (
          <button type="button" onClick={() => setTodos(!todos)} className="mt-2 text-sm font-medium text-marca-700 hover:underline">
            {todos ? 'Ver menos' : `Ver los ${ordenados.length} establecimientos`}
          </button>
        )}
        <p className="mt-2 text-xs text-slate-500">Toca un establecimiento para ver en la lista quiénes faltan recoger.</p>
      </div>
    </section>
  )
}
