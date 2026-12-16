/*
 * Inicio del panel, solo en diciembre: resumen de la entrega del Presente Navideño
 * (% entregado, cuántos faltan y los establecimientos más atrasados), con enlace a la pantalla Presente.
 */
import { useQuery } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { api } from '../lib/api'
import { calcularAvance, diaLima, porcentaje } from '../lib/avanceEntrega'
import type { Presente as FilaPresente } from '../lib/tipos'

function AnilloChico({ p }: { p: number }) {
  const r = 26
  const c = 2 * Math.PI * r
  return (
    <svg viewBox="0 0 64 64" className="size-20 flex-none -rotate-90" role="img" aria-label={`${p} % entregado`}>
      <circle cx="32" cy="32" r={r} fill="none" stroke="rgba(255,255,255,.18)" strokeWidth="7" />
      <circle cx="32" cy="32" r={r} fill="none" stroke={p >= 100 ? '#34D399' : '#F7D154'} strokeWidth="7" strokeLinecap="round"
        strokeDasharray={c} strokeDashoffset={c * (1 - p / 100)} style={{ transition: 'stroke-dashoffset .9s cubic-bezier(.2,.7,.2,1)' }} />
      <text x="32" y="32" transform="rotate(90 32 32)" textAnchor="middle" dominantBaseline="central" className="fill-white text-[15px] font-bold">{p}%</text>
    </svg>
  )
}

export default function ResumenEntrega({ anio }: { anio: number }) {
  const [hoyLima] = useState(() => diaLima(new Date().toISOString()))
  const enCampania = hoyLima.slice(5, 7) === '12' && Number(hoyLima.slice(0, 4)) === anio
  const lista = useQuery({
    queryKey: ['presente-lista', anio],
    queryFn: () => api<FilaPresente[]>(`/api/presente/${anio}`),
    enabled: enCampania,
  })
  const a = useMemo(() => (lista.data ? calcularAvance(lista.data, hoyLima) : null), [lista.data, hoyLima])
  if (!enCampania || !a || !a.total) return null

  const p = porcentaje(a.entregados, a.total)
  const faltan = a.total - a.entregados
  return (
    <section aria-label="Entrega del Presente Navideño"
      className="mb-8 overflow-hidden rounded-2xl text-white shadow-sm ring-1 ring-oro-500/40"
      style={{ background: 'radial-gradient(circle at 90% 0%, rgba(29,122,214,.85), transparent 55%), #061E54' }}>
      <div className="flex flex-wrap items-center gap-x-8 gap-y-5 p-5">
        <div className="flex min-w-0 flex-1 items-center gap-4" style={{ minWidth: '17rem' }}>
          <AnilloChico p={p} />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-oro-300">🎁 Entrega del Presente Navideño {anio}</p>
            <p className="mt-1 text-lg font-semibold">
              {faltan ? <>{a.entregados} de {a.total} ya recibieron · <span className="text-oro-300">faltan {faltan}</span></> : <>¡Entrega completa! Los {a.total} recibieron su presente</>}
            </p>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/15">
              <span className="block h-full rounded-full bg-oro-300" style={{ width: `${p}%`, transition: 'width .9s' }} />
            </div>
            <p className="mt-1.5 text-xs text-marca-100">Hoy: {a.hoy} {a.hoy === 1 ? 'entrega' : 'entregas'} · {a.completos} de {a.grupos.length} establecimientos completos</p>
          </div>
        </div>

        {a.atrasados.length > 0 && (
          <div className="min-w-0" style={{ minWidth: '16rem' }}>
            <p className="text-xs font-medium text-marca-100">Más atrasados</p>
            <ul className="mt-1.5 flex flex-wrap gap-1.5">
              {a.atrasados.slice(0, 3).map((g) => (
                <li key={g.nombre}>
                  <Link to={`/panel/presente?eess=${encodeURIComponent(g.nombre)}`} title={`Faltan ${g.total - g.entregados}: ver quiénes`}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-xs ring-1 ring-white/20 hover:bg-white/20">
                    <span className="max-w-44 truncate">{g.nombre}</span>
                    <b className="text-oro-300">{porcentaje(g.entregados, g.total)}%</b>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}

        <Link to="/panel/presente" className="rounded-lg bg-oro-500 px-4 py-2.5 text-sm font-semibold text-marca-900 hover:bg-oro-300">Ver avance →</Link>
      </div>
    </section>
  )
}
