import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { type ValorImagen } from '../components/ImagenSubida'
import { SubidorImagen } from '../components/SubidorImagen'
import { FORMATO_PORTADA_COMUNICADO } from '../components/formatosImagen'
import { VistasPortadaComunicado } from '../components/VistasImagen'
import { TextoEnriquecido } from '../components/TextoEnriquecido'
import { Aviso, Boton, Campo, Cargando, Dialogo, Encabezado, Insignia, Selector, Tarjeta, Vacio } from '../components/ui'
import { useMensaje } from '../components/Toasts'
import { api, mensajeDeError, urlDeImagen } from '../lib/api'
import { leerVideo, problemaDeVideo, tamanoLegible } from '../lib/video'
import { useAuth } from '../lib/auth'
import { fechaHora } from '../lib/formato'
import { nombreDeCargo, useCargos } from '../lib/cargos'

type Comunicado = {
  id: number
  titulo: string
  resumen: string | null
  contenido: string
  estado: 'BORRADOR' | 'PUBLICADO' | 'ARCHIVADO'
  fijado: boolean
  publicadoEn: string | null
  creadoEn: string
  actualizadoEn: string
  emisorCargo: string | null
  tieneImagen: boolean
  videoUrl: string | null
  pdf: { nombre: string; tamanio: number } | null
  destacar: 'IMAGEN' | 'VIDEO'
}

const MAX_PDF = 5 * 1024 * 1024


/** Redacción y publicación de comunicados para la web pública (Actas y Archivo, SG y SSG). */
export default function Comunicados() {
  const { tiene, sesion } = useAuth()
  const cargos = useCargos()
  const qc = useQueryClient()
  const puedeEditar = tiene('COMUNICADOS:EDITAR')
  const [editando, setEditando] = useState<Comunicado | 'nuevo' | null>(null)
  const [viendo, setViendo] = useState<Comunicado | null>(null)
  const setMensaje = useMensaje()
  const lista = useQuery({ queryKey: ['comunicados'], queryFn: () => api<Comunicado[]>('/api/comunicados') })
  const refrescar = () => qc.invalidateQueries({ queryKey: ['comunicados'] })

  const accion = useMutation({
    mutationFn: ({ c, que }: { c: Comunicado; que: 'publicar' | 'archivar' | 'eliminar' }) =>
      que === 'eliminar' ? api(`/api/comunicados/${c.id}`, { method: 'DELETE' }) : api(`/api/comunicados/${c.id}/${que}`, { method: 'PATCH' }),
    onSuccess: (_r, { c, que }) => {
      setMensaje({ tipo: 'exito', texto: { publicar: `«${c.titulo}» publicado en la web.`, archivar: `«${c.titulo}» retirado de la web.`, eliminar: 'Borrador eliminado.' }[que] })
      refrescar()
    },
    onError: (e) => setMensaje({ tipo: 'error', texto: mensajeDeError(e) }),
  })

  return (
    <>
      <Encabezado
        titulo="Comunicados"
        descripcion="Se redactan como borrador y aparecen en la página pública solo al publicarlos. Lo publicado no se borra: se archiva."
        acciones={puedeEditar && <Boton onClick={() => setEditando('nuevo')}>+ Nuevo comunicado</Boton>}
      />
      <Tarjeta>
        {lista.isLoading && <Cargando />}
        {lista.error && <Aviso>{mensajeDeError(lista.error)}</Aviso>}
        {lista.data?.length === 0 && <Vacio>Todavía no hay comunicados.</Vacio>}
        {!!lista.data?.length && (
          <ul className="-my-5 divide-y divide-slate-100">
            {lista.data.map((c) => (
              <li key={c.id} className="flex flex-wrap items-start justify-between gap-3 py-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <button onClick={() => setViendo(c)} className="text-left font-medium text-slate-900 hover:text-marca-700">{c.titulo}</button>
                    <Insignia valor={c.estado} />
                    {c.fijado && <span className="text-xs font-medium text-marca-700">📌 Fijado</span>}
                    {c.tieneImagen && <span className="text-xs text-slate-500">🖼 Con imagen</span>}
                    {c.videoUrl && <span className="text-xs text-slate-500">▶ Con video{c.destacar === 'VIDEO' ? ' (primero)' : ''}</span>}
                    {c.pdf && <span className="text-xs text-slate-500">📄 Con PDF</span>}
                  </div>
                  {c.resumen && <p className="mt-1 text-sm text-slate-600">{c.resumen}</p>}
                  <p className="mt-1 text-xs text-slate-400">
                    {c.emisorCargo ? `${nombreDeCargo(cargos, c.emisorCargo)} · ` : <span className="text-amber-700">Sin «Emitido por» (no muestra foto) · </span>}
                    {c.publicadoEn ? `Publicado ${fechaHora(c.publicadoEn)}` : `Creado ${fechaHora(c.creadoEn)}`} · Última edición {fechaHora(c.actualizadoEn)}
                  </p>
                </div>
                {puedeEditar && (
                  <div className="flex gap-1">
                    <Boton variante="fantasma" onClick={() => setEditando(c)}>Editar</Boton>
                    {c.estado !== 'PUBLICADO' && (
                      <Boton variante="fantasma" onClick={() => confirm(`¿Publicar «${c.titulo}» en la página pública?`) && accion.mutate({ c, que: 'publicar' })}>
                        {c.estado === 'ARCHIVADO' ? 'Volver a publicar' : 'Publicar'}
                      </Boton>
                    )}
                    {c.estado === 'PUBLICADO' && <Boton variante="fantasma" onClick={() => accion.mutate({ c, que: 'archivar' })}>Archivar</Boton>}
                    {c.estado === 'BORRADOR' && (
                      <Boton variante="fantasma" className="text-red-700 hover:bg-red-50" onClick={() => confirm('¿Eliminar este borrador?') && accion.mutate({ c, que: 'eliminar' })}>Eliminar</Boton>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </Tarjeta>

      <Dialogo abierto={editando !== null} titulo={editando && editando !== 'nuevo' ? 'Editar comunicado' : 'Nuevo comunicado'} alCerrar={() => setEditando(null)} ancho="amplio">
        <FormularioComunicado
          key={editando && editando !== 'nuevo' ? editando.id : 'nuevo'}
          existente={editando && editando !== 'nuevo' ? editando : null}
          cargoPorDefecto={sesion && cargos.some((x) => x.codigo === sesion.cargo) ? sesion.cargo : ''}
          alCerrar={() => setEditando(null)}
          alGuardar={(texto) => { setMensaje({ tipo: 'exito', texto }); refrescar() }}
        />
      </Dialogo>

      <Dialogo abierto={viendo !== null} titulo={viendo?.titulo ?? ''} alCerrar={() => setViendo(null)} ancho="amplio">
        {viendo && (
          <div className="space-y-3">
            {viendo.resumen && <p className="font-medium text-slate-700">{viendo.resumen}</p>}
            <TextoEnriquecido texto={viendo.contenido} />
          </div>
        )}
      </Dialogo>
    </>
  )
}

function FormularioComunicado({ existente, cargoPorDefecto, alCerrar, alGuardar }: {
  existente: Comunicado | null
  cargoPorDefecto: string
  alCerrar: () => void
  alGuardar: (texto: string) => void
}) {
  const cargos = useCargos()

  const [titulo, setTitulo] = useState(existente?.titulo ?? '')
  const [resumen, setResumen] = useState(existente?.resumen ?? '')
  const [contenido, setContenido] = useState(existente?.contenido ?? '')
  const [fijado, setFijado] = useState(existente?.fijado ?? false)
  // Si aún no tiene quién lo emite (comunicados anteriores), se propone el cargo de quien edita
  const [emisor, setEmisor] = useState(existente?.emisorCargo ?? cargoPorDefecto)
  const [imagen, setImagen] = useState<ValorImagen>({ archivo: null, quitar: false })
  const [video, setVideo] = useState(existente?.videoUrl ?? '')
  const [destacar, setDestacar] = useState<'IMAGEN' | 'VIDEO'>(existente?.destacar ?? 'IMAGEN')
  const [pdf, setPdf] = useState<{ archivo: File | null; quitar: boolean }>({ archivo: null, quitar: false })
  const [errorPdf, setErrorPdf] = useState<string | null>(null)
  const problemaVideo = problemaDeVideo(video)
  const [vista, setVista] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const guardar = useMutation({
    mutationFn: async () => {
      const datos = { titulo: titulo.trim(), resumen: resumen.trim() || null, contenido, fijado, emisorCargo: emisor || null, videoUrl: video.trim() || null, destacar }
      const guardado = existente
        ? await api<Comunicado>(`/api/comunicados/${existente.id}`, { method: 'PUT', body: datos })
        : await api<Comunicado>('/api/comunicados', { method: 'POST', body: datos })
      // La imagen va aparte, después de guardar el texto
      if (imagen.archivo) {
        const fd = new FormData()
        fd.append('imagen', imagen.archivo)
        await api(`/api/comunicados/${guardado.id}/imagen`, { method: 'POST', body: fd })
      } else if (imagen.quitar) {
        await api(`/api/comunicados/${guardado.id}/imagen`, { method: 'DELETE' })
      }
      // El PDF también va aparte
      if (pdf.archivo) {
        const fd = new FormData()
        fd.append('pdf', pdf.archivo)
        await api(`/api/comunicados/${guardado.id}/pdf`, { method: 'POST', body: fd })
      } else if (pdf.quitar) {
        await api(`/api/comunicados/${guardado.id}/pdf`, { method: 'DELETE' })
      }
      return guardado
    },
    onSuccess: () => {
      alGuardar(existente?.estado === 'PUBLICADO' ? 'Cambios guardados: ya se ven en la página pública.' : 'Guardado como borrador. Publícalo cuando esté listo.')
      alCerrar()
    },
    onError: (e) => setError(mensajeDeError(e)),
  })

  function enviar(e: FormEvent) {
    e.preventDefault()
    setError(null)
    guardar.mutate()
  }

  return (
    <form onSubmit={enviar} className="space-y-4">
      {existente?.estado === 'PUBLICADO' && <Aviso tipo="info">Este comunicado está publicado: los cambios se verán de inmediato en la página pública.</Aviso>}
      {error && <Aviso>{error}</Aviso>}
      <Campo etiqueta="Título" name="titulo" maxLength={200} value={titulo} onChange={(e) => setTitulo(e.target.value)} />
      <Campo etiqueta="Resumen (opcional)" name="resumen" maxLength={300} value={resumen} onChange={(e) => setResumen(e.target.value)} ayuda="Una o dos líneas que se muestran en la lista de la web." />
      <div>
        <div className="mb-1 flex items-center justify-between">
          <label htmlFor="contenido" className="text-sm font-medium text-slate-700">Contenido</label>
          <button type="button" onClick={() => setVista((v) => !v)} className="text-xs font-medium text-marca-700 hover:underline">{vista ? 'Editar' : 'Vista previa'}</button>
        </div>
        {vista ? (
          <div className="min-h-48 rounded-lg p-3 ring-1 ring-slate-200"><TextoEnriquecido texto={contenido || '(vacío)'} /></div>
        ) : (
          <textarea id="contenido" rows={12} maxLength={20000} value={contenido} onChange={(e) => setContenido(e.target.value)}
            className="block w-full rounded-lg border-0 px-3 py-2 font-mono text-sm shadow-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-marca-600" />
        )}
        <p className="mt-1 text-xs text-slate-500">Deja una línea en blanco entre párrafos. Formato: **negrita**, *cursiva*, listas con «- » y enlaces [texto](https://…).</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Selector etiqueta="Emitido por" name="emisor" value={emisor} onChange={(e) => setEmisor(e.target.value)}
          ayuda="Su foto aparecerá junto al comunicado en la página pública.">
          <option value="">Junta Directiva (sin foto)</option>
          {cargos.map((c) => <option key={c.codigo} value={c.codigo}>{c.nombre}</option>)}
        </Selector>
      </div>
      <SubidorImagen etiqueta="Imagen de portada (opcional)" formato={FORMATO_PORTADA_COMUNICADO}
        nombreArchivo={`comunicado_${existente?.id ?? 'nuevo'}`} valor={imagen} alCambiar={setImagen}
        rutaActual={existente?.tieneImagen ? `/api/comunicados/${existente.id}/imagen` : null}
        ayuda="JPG, PNG o WebP de hasta 5 MB, horizontal 16:9: diseña en 1200 × 675 o 1920 × 1080 px. Se guarda en 1200 × 675. Se ve completa en la portada y en el comunicado; si hay video, también es su portada."
        vistas={(url) => <VistasPortadaComunicado url={url} titulo={titulo} />} />
      <div>
        <Campo etiqueta="Video de YouTube o TikTok (opcional)" name="video" type="url" inputMode="url" maxLength={300} value={video}
          onChange={(e) => setVideo(e.target.value)} placeholder="https://www.youtube.com/watch?v=… o https://www.tiktok.com/@…/video/…"
          error={problemaVideo ?? undefined}
          ayuda="Pega el enlace del video. Se verá con su reproductor dentro del comunicado, en la página pública." />
        {leerVideo(video) && (
          <p className="mt-2 flex items-center gap-3 text-xs text-slate-600">
            {leerVideo(video)!.miniatura && <img src={leerVideo(video)!.miniatura!} alt="" className="h-12 w-20 rounded object-cover ring-1 ring-slate-200" />}
            <span>✔ Video de {leerVideo(video)!.tipo === 'youtube' ? 'YouTube' : 'TikTok'} reconocido. <a href={leerVideo(video)!.ver} target="_blank" rel="noopener noreferrer" className="font-medium text-marca-700 hover:underline">Probar enlace ↗</a></span>
          </p>
        )}
        {leerVideo(video) && (
          <fieldset className="mt-3 rounded-lg bg-slate-50 p-3 ring-1 ring-slate-200">
            <legend className="sr-only">¿Qué se ve primero?</legend>
            <p className="mb-2 text-sm font-medium text-slate-700">¿Qué se ve primero?</p>
            <div className="grid grid-cols-2 gap-3">
              {([
                ['IMAGEN', 'La imagen', 'Imagen arriba, video debajo'],
                ['VIDEO', 'El video', 'Arranca solo, sin sonido'],
              ] as const).map(([valor, nombre, detalle]) => {
                const elegido = destacar === valor
                return (
                  <label key={valor}
                    className={`relative cursor-pointer rounded-xl p-2.5 text-left transition ${elegido ? 'bg-marca-50 ring-2 ring-marca-700' : 'bg-white ring-1 ring-slate-300 hover:bg-slate-50'}`}>
                    <input type="radio" name="destacar" value={valor} checked={elegido} onChange={() => setDestacar(valor)} className="peer sr-only" />
                    {elegido && (
                      <span aria-hidden className="absolute right-2 top-2 grid size-6 place-items-center rounded-full bg-marca-700 text-white">
                        <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="3"><path d="M5 12l5 5 9-10" /></svg>
                      </span>
                    )}
                    <span aria-hidden className={`mb-2 flex h-16 items-center justify-center rounded-lg ${elegido ? 'bg-white text-marca-700' : 'bg-slate-100 text-slate-400'}`}>
                      {valor === 'IMAGEN'
                        ? <svg viewBox="0 0 24 24" className="size-7" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="3" y="5" width="18" height="14" rx="2" /><circle cx="9" cy="10" r="1.6" /><path d="M21 16l-5-5-9 8" /></svg>
                        : <svg viewBox="0 0 24 24" className="size-7" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>}
                    </span>
                    <span className={`block text-sm font-semibold ${elegido ? 'text-marca-900' : 'text-slate-800'}`}>{nombre}</span>
                    <span className="block text-xs text-slate-500">{detalle}</span>
                    <span className="pointer-events-none absolute inset-0 rounded-xl peer-focus-visible:ring-2 peer-focus-visible:ring-oro-500 peer-focus-visible:ring-offset-2" />
                  </label>
                )
              })}
            </div>
            {!existente?.tieneImagen && !imagen.archivo && (
              <p className="mt-2 text-xs text-slate-500">Este comunicado no tiene imagen: el video se verá primero en todo caso.</p>
            )}
          </fieldset>
        )}
      </div>
      <SelectorPdf existente={existente} valor={pdf} error={errorPdf}
        alElegir={(f) => {
          setErrorPdf(null)
          if (!f) return
          if (f.type && f.type !== 'application/pdf') { setErrorPdf('El archivo debe ser un PDF.'); return }
          if (f.size > MAX_PDF) { setErrorPdf(`El PDF pesa ${tamanoLegible(f.size)}: el máximo es 5 MB.`); return }
          setPdf({ archivo: f, quitar: false })
        }}
        alQuitar={() => { setPdf({ archivo: null, quitar: !!existente?.pdf }); setErrorPdf(null) }} />
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={fijado} onChange={(e) => setFijado(e.target.checked)} className="rounded border-slate-300" />
        Fijar al inicio de la página pública
      </label>
      <div className="flex justify-end gap-2">
        <Boton type="button" variante="secundario" onClick={alCerrar}>Cancelar</Boton>
        <Boton type="submit" cargando={guardar.isPending} disabled={!titulo.trim() || !contenido.trim() || !!problemaVideo}>Guardar</Boton>
      </div>
    </form>
  )
}

/** PDF adjunto del comunicado (opcional, hasta 5 MB): elegir, ver el actual o quitarlo. */
function SelectorPdf({ existente, valor, error, alElegir, alQuitar }: {
  existente: Comunicado | null
  valor: { archivo: File | null; quitar: boolean }
  error: string | null
  alElegir: (f: File | null) => void
  alQuitar: () => void
}) {
  const [abriendo, setAbriendo] = useState(false)
  const actual = !valor.quitar && !valor.archivo ? existente?.pdf ?? null : null
  async function verActual() {
    if (!existente) return
    setAbriendo(true)
    try { window.open(await urlDeImagen(`/api/comunicados/${existente.id}/pdf`), '_blank', 'noopener') } finally { setAbriendo(false) }
  }
  return (
    <div>
      <p className="mb-1 text-sm font-medium text-slate-700">PDF adjunto (opcional)</p>
      <div className="flex flex-wrap items-center gap-3 rounded-lg p-3 ring-1 ring-slate-200">
        <span aria-hidden className="grid size-10 place-items-center rounded-lg bg-red-50 text-xs font-bold text-red-700">PDF</span>
        <div className="min-w-0 flex-1 text-sm">
          {valor.archivo ? <p className="truncate font-medium text-slate-800">{valor.archivo.name} <span className="font-normal text-slate-500">· {tamanoLegible(valor.archivo.size)} · se subirá al guardar</span></p>
            : actual ? <p className="truncate font-medium text-slate-800">{actual.nombre} <span className="font-normal text-slate-500">· {tamanoLegible(actual.tamanio)}</span></p>
            : <p className="text-slate-500">{valor.quitar ? 'Se quitará al guardar.' : 'Sin PDF.'}</p>}
        </div>
        {actual && <Boton type="button" variante="secundario" onClick={verActual} cargando={abriendo}>Ver</Boton>}
        <label className="cursor-pointer rounded-lg bg-white px-3 py-2 text-sm font-medium text-marca-700 ring-1 ring-slate-300 hover:bg-slate-50">
          {actual || valor.archivo ? 'Cambiar' : 'Elegir PDF'}
          <input type="file" accept="application/pdf,.pdf" className="sr-only" onChange={(e) => { alElegir(e.target.files?.[0] ?? null); e.target.value = '' }} />
        </label>
        {(actual || valor.archivo) && <Boton type="button" variante="secundario" onClick={alQuitar}>Quitar</Boton>}
      </div>
      {error ? <p className="mt-1 text-xs text-red-600">{error}</p>
        : <p className="mt-1 text-xs text-slate-500">Hasta 5 MB. En la página pública se ve la primera hoja con botones para abrirlo o descargarlo.</p>}
    </div>
  )
}
