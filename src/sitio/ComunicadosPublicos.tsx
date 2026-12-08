import { useQuery } from '@tanstack/react-query'
import { Link, useParams } from 'react-router'
import { TextoEnriquecido } from '../components/TextoEnriquecido'
import { comunicadoPublico, comunicadosPublicos, fechaLarga } from './publico'

export function ListaComunicados() {
  const q = useQuery({ queryKey: ['publico-comunicados'], queryFn: comunicadosPublicos })
  return (
    <main className="mx-auto max-w-3xl px-4 py-14">
      <h1 className="text-3xl font-bold tracking-tight text-slate-900">Comunicados</h1>
      {q.isLoading && <p className="mt-6 text-sm text-slate-500">Cargando…</p>}
      {q.data?.length === 0 && <p className="mt-6 text-sm text-slate-500">Aún no hay comunicados publicados.</p>}
      <ul className="mt-8 space-y-4">
        {q.data?.map((c) => (
          <li key={c.id}>
            <Link to={`/comunicados/${c.id}`} className="block rounded-2xl p-6 ring-1 ring-slate-200 transition hover:bg-slate-50 hover:shadow">
              <p className="text-xs text-slate-500">{c.fijado && <span className="mr-2 font-semibold text-marca-700">Importante ·</span>}{fechaLarga(c.publicadoEn)}</p>
              <p className="mt-1 text-lg font-semibold text-slate-900">{c.titulo}</p>
              {c.resumen && <p className="mt-1 text-sm text-slate-600">{c.resumen}</p>}
            </Link>
          </li>
        ))}
      </ul>
    </main>
  )
}

export function DetalleComunicado() {
  const { id = '' } = useParams()
  const q = useQuery({ queryKey: ['publico-comunicado', id], queryFn: () => comunicadoPublico(id), retry: false })
  return (
    <main className="mx-auto max-w-3xl px-4 py-14">
      <Link to="/comunicados" className="text-sm font-semibold text-marca-700 hover:underline">← Todos los comunicados</Link>
      {q.isLoading && <p className="mt-6 text-sm text-slate-500">Cargando…</p>}
      {q.error && <p className="mt-6 text-slate-600">Este comunicado no existe o ya no está publicado.</p>}
      {q.data && (
        <article className="mt-6">
          <p className="text-sm text-slate-500">{fechaLarga(q.data.publicadoEn)}</p>
          <h1 className="mt-2 text-3xl font-bold leading-tight tracking-tight text-slate-900">{q.data.titulo}</h1>
          {q.data.resumen && <p className="mt-4 text-lg text-slate-600">{q.data.resumen}</p>}
          <div className="mt-8 border-t border-slate-200 pt-8 [&_p]:text-base [&_li]:text-base">
            <TextoEnriquecido texto={q.data.contenido} />
          </div>
        </article>
      )}
    </main>
  )
}
