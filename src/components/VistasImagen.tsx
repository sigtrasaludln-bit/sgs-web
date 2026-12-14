/**
 * Vistas previas de cada módulo: muestran la imagen con las MISMAS medidas y forma con que se publica.
 * Las usa SubidorImagen, en vivo mientras se ajusta el recorte.
 */

function Vacia({ className }: { className: string }) {
  return <span className={`block bg-[repeating-linear-gradient(45deg,#e2e8f0_0_6px,#f1f5f9_6px_12px)] ${className}`} aria-hidden />
}

/** Foto de perfil: grande (perfil), mediana (menú del panel) y pequeña (tabla de usuarios), más la de la web. */
export function VistasFotoUsuario({ url, nombre, cargo }: { url: string | null; nombre: string; cargo: string }) {
  const foto = (clase: string) => (url ? <img src={url} alt="" className={`flex-none rounded-full object-cover ${clase}`} /> : <Vacia className={`flex-none rounded-full ${clase}`} />)
  const n = nombre.trim() || 'Nombre del usuario'
  return (
    <div className="space-y-4">
      <figure>
        <figcaption className="mb-1.5 text-[11px] font-medium text-slate-500">Perfil · grande</figcaption>
        <div className="flex items-center gap-3 rounded-lg bg-white p-3 ring-1 ring-slate-200">
          {foto('size-24 ring-4 ring-oro-500')}
          <div className="min-w-0 text-sm"><b className="block truncate text-marca-900">{n}</b><span className="text-slate-500">{cargo || 'Cargo'}</span></div>
        </div>
      </figure>
      <figure>
        <figcaption className="mb-1.5 text-[11px] font-medium text-slate-500">Menú del panel · mediana</figcaption>
        <div className="flex items-center justify-end gap-2.5 rounded-lg bg-marca-900 px-3 py-2 text-xs text-white">
          <span className="truncate">{n}</span>
          {foto('size-9 ring-2 ring-oro-500')}
        </div>
      </figure>
      <figure>
        <figcaption className="mb-1.5 text-[11px] font-medium text-slate-500">Lista de usuarios · pequeña</figcaption>
        <div className="flex items-center gap-3 rounded-lg bg-white px-3 py-2 text-sm ring-1 ring-slate-200">
          {foto('size-10 ring-2 ring-oro-500')}
          <span className="truncate text-slate-800">{n}</span>
        </div>
      </figure>
      <figure>
        <figcaption className="mb-1.5 text-[11px] font-medium text-slate-500">Web · tarjeta de comunicado</figcaption>
        <div className="flex items-center gap-3 rounded-lg bg-marca-50 px-3 py-2">
          <span className="block size-[72px] flex-none overflow-hidden rounded-full border-[3px] border-oro-500 bg-marca-100">
            {url ? <img src={url} alt="" className="size-full object-cover" /> : <Vacia className="size-full" />}
          </span>
          <small className="text-[11px] leading-tight text-marca-900/80">{cargo || 'Cargo'}</small>
        </div>
      </figure>
    </div>
  )
}

/** Portada de comunicado: tarjeta del listado de la web (recorte 16:10) y detalle del comunicado (16:9). */
export function VistasPortadaComunicado({ url, titulo }: { url: string | null; titulo: string }) {
  const t = titulo.trim() || 'Título del comunicado'
  return (
    <div className="space-y-4">
      <figure>
        <figcaption className="mb-1.5 text-[11px] font-medium text-slate-500">Tarjeta del listado (web)</figcaption>
        <div className="rounded-2xl bg-marca-50 p-4">
          <p className="text-2xl font-semibold leading-none text-marca-900">12</p>
          <p className="text-[11px] text-marca-700">Diciembre</p>
          <span className="my-2.5 block h-0.5 w-10 bg-oro-500" />
          <p className="line-clamp-2 text-sm font-bold leading-snug text-marca-900">{t}</p>
          <div className="mt-3 aspect-[16/10] overflow-hidden rounded-xl shadow-[0_8px_20px_rgba(6,30,84,.18)]">
            {url ? <img src={url} alt="" className="size-full object-cover" /> : <Vacia className="size-full" />}
          </div>
        </div>
      </figure>
      <figure>
        <figcaption className="mb-1.5 text-[11px] font-medium text-slate-500">Detalle del comunicado (web)</figcaption>
        <div className="rounded-xl bg-white p-3 ring-1 ring-slate-200">
          <p className="mb-2 line-clamp-2 text-xs font-bold text-marca-900">{t}</p>
          <div className="aspect-[16/9] overflow-hidden rounded-xl ring-1 ring-slate-200">
            {url ? <img src={url} alt="" className="size-full object-cover" /> : <Vacia className="size-full" />}
          </div>
        </div>
      </figure>
    </div>
  )
}

/**
 * Fondo de una tarjeta de «¿Por qué afiliarme?»: cerrada se ve una franja vertical en gris (el centro de la foto)
 * y abierta la foto completa en 16:9 arriba del texto.
 */
export function VistasFondoBeneficio({ url, titulo }: { url: string | null; titulo: string }) {
  const t = titulo.trim() || 'Título'
  return (
    <div className="flex items-end gap-4">
      <figure>
        <figcaption className="mb-1.5 text-[11px] font-medium text-slate-500">Cerrada</figcaption>
        <div className="relative h-44 w-16 overflow-hidden rounded-lg bg-marca-900">
          {url ? <img src={url} alt="" className="absolute inset-0 size-full object-cover brightness-75 grayscale" /> : <Vacia className="absolute inset-0 size-full" />}
          <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-marca-900 p-1.5 pt-6 text-[9px] font-extrabold leading-tight text-white">{t}</span>
        </div>
      </figure>
      <figure className="min-w-0 flex-1">
        <figcaption className="mb-1.5 text-[11px] font-medium text-slate-500">Abierta (sin video)</figcaption>
        <div className="overflow-hidden rounded-lg bg-marca-900">
          {url ? <img src={url} alt="" className="aspect-video w-full object-cover" /> : <Vacia className="aspect-video w-full" />}
          <div className="space-y-1 p-2"><span className="block h-1.5 w-1/3 rounded bg-oro-300" /><span className="block h-1 w-5/6 rounded bg-white/40" /><span className="block h-1 w-2/3 rounded bg-white/40" /></div>
        </div>
      </figure>
    </div>
  )
}
