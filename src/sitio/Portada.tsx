import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { SITIO } from './contenido'
import { comunicadosPublicos, documentosPublicos, fechaLarga, TIPOS_DOC } from './publico'

export default function Portada() {
  const comunicados = useQuery({ queryKey: ['publico-comunicados'], queryFn: comunicadosPublicos })
  const documentos = useQuery({ queryKey: ['publico-documentos'], queryFn: documentosPublicos })
  const recientes = (comunicados.data ?? []).slice(0, 3)
  const c = SITIO.contacto
  const hayContacto = Object.values(c).some(Boolean)

  return (
    <main>
      {/* Portada */}
      <section className="relative overflow-hidden bg-marca-900 text-white">
        <div aria-hidden className="absolute -right-32 -top-32 size-[28rem] rounded-full bg-marca-600/40 blur-3xl" />
        <div aria-hidden className="absolute -bottom-40 left-1/3 size-[24rem] rounded-full bg-teal-400/20 blur-3xl" />
        <div className="relative mx-auto grid max-w-6xl gap-10 px-4 py-20 md:grid-cols-[1.3fr_1fr] md:py-28">
          <div>
            <p className="mb-4 inline-block rounded-full bg-white/10 px-3 py-1 text-xs font-medium tracking-wide text-marca-100 ring-1 ring-white/20">DIRIS Lima Norte</p>
            <h1 className="text-4xl font-extrabold leading-tight tracking-tight md:text-5xl">
              Unidos por nuestros derechos y por una salud digna
            </h1>
            <p className="mt-5 max-w-xl text-lg text-marca-100">{SITIO.lema}.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="#afiliate" className="rounded-lg bg-white px-5 py-3 text-sm font-semibold text-marca-900 shadow hover:bg-marca-50">Cómo afiliarte</a>
              <Link to="/comunicados" className="rounded-lg px-5 py-3 text-sm font-semibold text-white ring-1 ring-white/40 hover:bg-white/10">Ver comunicados</Link>
            </div>
          </div>
          {recientes[0] && (
            <Link to={`/comunicados/${recientes[0].id}`} className="group self-end rounded-2xl bg-white/10 p-6 ring-1 ring-white/20 backdrop-blur transition hover:bg-white/15">
              <p className="text-xs font-semibold uppercase tracking-wider text-marca-100">{recientes[0].fijado ? 'Importante' : 'Último comunicado'}</p>
              <p className="mt-2 text-xl font-bold leading-snug">{recientes[0].titulo}</p>
              {recientes[0].resumen && <p className="mt-2 text-sm text-marca-100">{recientes[0].resumen}</p>}
              <p className="mt-4 text-sm font-semibold text-white group-hover:underline">Leer comunicado →</p>
            </Link>
          )}
        </div>
      </section>

      {/* Comunicados */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-marca-700">Comunicados</p>
            <h2 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">Lo último del sindicato</h2>
          </div>
          <Link to="/comunicados" className="hidden text-sm font-semibold text-marca-700 hover:underline sm:block">Ver todos →</Link>
        </div>
        {comunicados.isLoading && <p className="text-sm text-slate-500">Cargando…</p>}
        {comunicados.data?.length === 0 && <p className="text-sm text-slate-500">Pronto publicaremos nuestros comunicados aquí.</p>}
        {comunicados.error && <p className="text-sm text-slate-500">No pudimos cargar los comunicados. Intenta más tarde.</p>}
        <div className="grid gap-5 md:grid-cols-3">
          {recientes.map((x) => (
            <Link key={x.id} to={`/comunicados/${x.id}`} className="group flex flex-col rounded-2xl bg-slate-50 p-6 ring-1 ring-slate-200 transition hover:-translate-y-0.5 hover:bg-white hover:shadow-lg">
              <p className="text-xs text-slate-500">{fechaLarga(x.publicadoEn)}</p>
              <p className="mt-2 text-lg font-semibold leading-snug text-slate-900 group-hover:text-marca-800">{x.titulo}</p>
              {x.resumen && <p className="mt-2 flex-1 text-sm text-slate-600">{x.resumen}</p>}
              <p className="mt-4 text-sm font-semibold text-marca-700">Leer más →</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Nosotros */}
      <section id="nosotros" className="scroll-mt-20 bg-slate-50">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 md:grid-cols-2">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-marca-700">Nosotros</p>
            <h2 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">Quiénes somos</h2>
            <div className="mt-5 space-y-4 text-slate-700">
              {SITIO.quienesSomos.map((p) => <p key={p}>{p}</p>)}
            </div>
            {SITIO.registro && <p className="mt-5 text-sm text-slate-500">{SITIO.registro}</p>}
          </div>
          <div className="rounded-2xl bg-white p-8 ring-1 ring-slate-200">
            <p className="text-sm font-semibold uppercase tracking-wider text-marca-700">Beneficio</p>
            <h3 className="mt-1 text-2xl font-bold text-slate-900">{SITIO.presente.titulo}</h3>
            <p className="mt-4 text-slate-700">{SITIO.presente.texto}</p>
            <div className="mt-6 rounded-xl bg-marca-50 p-4 text-sm text-marca-900 ring-1 ring-marca-600/20">
              <strong>Pronto:</strong> podrás consultar aquí, de forma segura, si te corresponde el presente y si tienes meses pendientes.
            </div>
          </div>
        </div>
      </section>

      {/* Afíliate */}
      <section id="afiliate" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16">
        <p className="text-sm font-semibold uppercase tracking-wider text-marca-700">Afíliate</p>
        <h2 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">Únete en tres pasos</h2>
        <ol className="mt-8 grid gap-5 md:grid-cols-3">
          {SITIO.afiliacion.pasos.map((p, i) => (
            <li key={p.titulo} className="rounded-2xl p-6 ring-1 ring-slate-200">
              <span className="grid size-10 place-items-center rounded-full bg-marca-700 text-lg font-bold text-white">{i + 1}</span>
              <p className="mt-4 text-lg font-semibold text-slate-900">{p.titulo}</p>
              <p className="mt-2 text-sm text-slate-600">{p.texto}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Documentos */}
      <section id="documentos" className="scroll-mt-20 bg-slate-50">
        <div className="mx-auto max-w-6xl px-4 py-16">
          <p className="text-sm font-semibold uppercase tracking-wider text-marca-700">Transparencia</p>
          <h2 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">Documentos</h2>
          {documentos.data?.length === 0 && <p className="mt-6 text-sm text-slate-500">Aún no hay documentos publicados.</p>}
          {!!documentos.data?.length && (
            <ul className="mt-8 divide-y divide-slate-200 rounded-2xl bg-white ring-1 ring-slate-200">
              {documentos.data.map((d) => (
                <li key={d.id} className="flex flex-wrap items-center justify-between gap-3 px-6 py-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{TIPOS_DOC[d.tipo] ?? d.tipo}{d.numero ? ` N.° ${d.numero}` : ''} · {fechaLarga(d.fechaDocumento)}</p>
                    <p className="font-medium text-slate-900">{d.titulo}</p>
                    {d.descripcion && <p className="text-sm text-slate-600">{d.descripcion}</p>}
                  </div>
                  {d.tieneArchivo && (
                    <a href={`/api/publico/documentos/${d.id}/archivo`} target="_blank" rel="noopener noreferrer"
                      className="rounded-lg px-3 py-2 text-sm font-semibold text-marca-700 ring-1 ring-marca-600/30 hover:bg-marca-50">Ver documento</a>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* Contacto */}
      {hayContacto && (
        <section className="mx-auto max-w-6xl px-4 py-16">
          <p className="text-sm font-semibold uppercase tracking-wider text-marca-700">Contacto</p>
          <h2 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">Escríbenos</h2>
          <div className="mt-6 flex flex-wrap gap-3 text-sm">
            {c.whatsapp && <a href={`https://wa.me/${c.whatsapp}`} target="_blank" rel="noopener noreferrer" className="rounded-lg bg-marca-700 px-4 py-2 font-semibold text-white hover:bg-marca-800">WhatsApp</a>}
            {c.correo && <a href={`mailto:${c.correo}`} className="rounded-lg px-4 py-2 font-semibold text-marca-700 ring-1 ring-marca-600/30 hover:bg-marca-50">{c.correo}</a>}
            {c.facebook && <a href={c.facebook} target="_blank" rel="noopener noreferrer" className="rounded-lg px-4 py-2 font-semibold text-marca-700 ring-1 ring-marca-600/30 hover:bg-marca-50">Facebook</a>}
          </div>
          {(c.direccion || c.horario) && <p className="mt-4 text-sm text-slate-600">{[c.direccion, c.horario].filter(Boolean).join(' · ')}</p>}
        </section>
      )}
    </main>
  )
}
