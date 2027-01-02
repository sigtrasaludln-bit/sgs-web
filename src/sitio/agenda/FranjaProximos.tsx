/**
 * Portada: «Próximos eventos» (hasta 3 eventos públicos) con enlace a la agenda completa.
 * Si no hay eventos públicos próximos, la franja no aparece.
 */
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { DIAS, MESES, TIPOS, fechaDe, horaLegible, proximosEventos } from './datos'

export default function FranjaProximos() {
  const datos = useQuery({ queryKey: ['agenda-proximos'], queryFn: proximosEventos, staleTime: 5 * 60_000 })
  const d = datos.data
  if (!d || d.eventos.length === 0) return null

  return (
    <section aria-labelledby="proximos-eventos" className="mx-auto max-w-6xl px-4 pt-10 pb-4 md:pt-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-marca-700 noche:text-[#7DB8F2]">Agenda</p>
          <h2 id="proximos-eventos" className="titulo-seccion mt-1 text-3xl font-bold tracking-tight text-marca-900 noche:text-[#E6EEF8]">Próximos eventos</h2>
        </div>
        <Link to="/agenda" className="text-sm font-semibold text-marca-700 hover:underline noche:text-[#7DB8F2]">Ver agenda completa <span className="flecha-mov" aria-hidden>→</span></Link>
      </div>
      <ul className="mt-6 grid gap-3 md:grid-cols-3 md:gap-4">
        {d.eventos.map((e) => {
          const t = TIPOS[e.tipo], f = fechaDe(e.fecha)
          return (
            <li key={e.id}>
              <Link to="/agenda" className="flex h-full items-center gap-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 transition hover:-translate-y-0.5 hover:shadow-md noche:bg-[#0A2560] noche:ring-white/10">
                <span className="w-14 flex-none overflow-hidden rounded-xl text-center ring-1 ring-slate-200 noche:ring-white/15">
                  <span className="block py-0.5 text-[12px] font-bold tracking-wider text-white" style={{ background: t.color }}>{MESES[f.getMonth()].slice(0, 3).toUpperCase()}</span>
                  <span className="block pt-0.5 text-2xl font-extrabold leading-tight text-marca-900 noche:text-white">{f.getDate()}</span>
                  <span className="block pb-1 text-[12px] text-slate-500 noche:text-[#A9BCD6]">{DIAS[f.getDay()]}</span>
                </span>
                <span className="min-w-0">
                  <span className="inline-flex items-center gap-1.5 text-[13px] font-bold" style={{ color: t.color }}>
                    <svg viewBox="0 0 20 20" className="size-4 fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round]" aria-hidden dangerouslySetInnerHTML={{ __html: t.icono }} />
                    {t.nombre}
                  </span>
                  <span className="mt-0.5 block text-base font-bold leading-snug text-marca-900 noche:text-white">{e.titulo}</span>
                  <span className="mt-0.5 block text-[13px] text-slate-500 noche:text-[#A9BCD6]">{horaLegible(e.hora)}{e.lugar ? ` · ${e.lugar}` : ''}</span>
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
      {d.reservados > 0 && (
        <p className="mt-4 flex items-center gap-2 text-[13px] text-slate-600 noche:text-[#A9BCD6]">
          <svg viewBox="0 0 16 16" className="size-4 flex-none fill-none stroke-current" strokeWidth={1.6} aria-hidden><rect x="3" y="7" width="10" height="7" rx="1.5" /><path d="M5 7V5a3 3 0 0 1 6 0v2" /></svg>
          <span>En los próximos 30 días hay {d.reservados} {d.reservados === 1 ? 'evento' : 'eventos'} más para afiliados. <Link to="/mi-cuenta/ingresar" className="font-semibold text-marca-700 hover:underline noche:text-[#7DB8F2]">Ingresa a Mi cuenta</Link></span>
        </p>
      )}
    </section>
  )
}
