import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { type ValorImagen } from '../components/ImagenSubida'
import { SubidorImagen } from '../components/SubidorImagen'
import { FORMATO_FONDO_BENEFICIO, pesoLegible } from '../components/formatosImagen'
import { VistasFondoBeneficio } from '../components/VistasImagen'
import { Aviso, Boton, Campo, Cargando, Dialogo, Encabezado, Selector, Tarjeta } from '../components/ui'
import { useMensaje } from '../components/Toasts'
import { api, mensajeDeError, urlDeImagen } from '../lib/api'
import { useAuth } from '../lib/auth'
import { fechaHora } from '../lib/formato'
import TarjetasBeneficios from '../sitio/beneficios/TarjetasBeneficios'
import { desdeApi, esEnlaceDeMapa, ICONOS_BENEFICIO, idYoutube, type BeneficioApi, type TarjetaBeneficio, type VideoBeneficio } from '../sitio/beneficios/datos'

type Beneficio = BeneficioApi & { orden: number; visible: boolean; actualizadoEn: string }
type ModoVideo = 'ninguno' | 'mp4' | 'youtube'

/** Video corto: MP4 hasta 8 MB (lo mismo que acepta el servidor). Más de 30 s se avisa, pero se permite. */
const MAX_VIDEO = 8 * 1024 * 1024
const SEGUNDOS_SUGERIDOS = 30

/** A dónde puede llevar el enlace de la tarjeta. «otro» = dirección escrita a mano (https://…). */
const DESTINOS = [
  { a: '', texto: 'Sin enlace', sugerido: '' },
  { a: '/consulta', texto: 'Consulta del Presente Navideño', sugerido: 'Consulta si te corresponde' },
  { a: '/comunicados', texto: 'Comunicados', sugerido: 'Ver comunicados' },
  { a: '#convenios', texto: 'Sección «Convenios» de la portada', sugerido: 'Ver convenios' },
  { a: '#documentos', texto: 'Sección «Documentos» de la portada', sugerido: 'Ver documentos' },
  { a: '#afiliate', texto: 'Sección «Afíliate» de la portada', sugerido: 'Afíliate' },
  { a: 'otro', texto: 'Otra dirección (https://…)', sugerido: '' },
]

function Icono({ nombre, className }: { nombre: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={ICONOS_BENEFICIO[nombre]} />
    </svg>
  )
}

/** Tarjetas de «¿Por qué afiliarme?» de la página pública: textos, foto, video, orden y cuál se ve abierta. */
export default function BeneficiosWeb() {
  const { tiene } = useAuth()
  const qc = useQueryClient()
  const setMensaje = useMensaje()
  const puedeEditar = tiene('COMUNICADOS:EDITAR')
  const [editando, setEditando] = useState<Beneficio | null>(null)
  const lista = useQuery({ queryKey: ['beneficios-web'], queryFn: () => api<Beneficio[]>('/api/beneficios') })
  const refrescar = () => {
    qc.invalidateQueries({ queryKey: ['beneficios-web'] })
    qc.invalidateQueries({ queryKey: ['publico-beneficios'] })
  }
  const alFallar = (e: unknown) => setMensaje({ tipo: 'error', texto: mensajeDeError(e) })

  const ordenar = useMutation({
    mutationFn: (ids: number[]) => api('/api/beneficios/orden', { method: 'PUT', body: { ids } }),
    onSuccess: refrescar, onError: alFallar,
  })
  const abrir = useMutation({
    mutationFn: (b: Beneficio) => api(`/api/beneficios/${b.id}/abrir-por-defecto`, { method: 'PATCH' }),
    onSuccess: (_r, b) => { setMensaje({ tipo: 'exito', texto: `«${b.titulo}» se verá abierta al entrar a la página.` }); refrescar() },
    onError: alFallar,
  })
  const visibilidad = useMutation({
    mutationFn: (b: Beneficio) => api(`/api/beneficios/${b.id}`, { method: 'PUT', body: { ...datosDe(b), visible: !b.visible } }),
    onSuccess: (_r, b) => { setMensaje({ tipo: 'exito', texto: b.visible ? `«${b.titulo}» ya no se muestra en la web.` : `«${b.titulo}» vuelve a mostrarse en la web.` }); refrescar() },
    onError: alFallar,
  })

  const datos = lista.data ?? []
  const visibles = datos.filter((b) => b.visible).map(desdeApi)
  function mover(i: number, paso: number) {
    const ids = datos.map((b) => b.id)
    const j = i + paso
    if (j < 0 || j >= ids.length) return
    ;[ids[i], ids[j]] = [ids[j], ids[i]]
    ordenar.mutate(ids)
  }

  return (
    <>
      <Encabezado titulo="Web: ¿Por qué afiliarme?"
        descripcion="Las tarjetas de beneficios de la página pública. Los cambios se ven en la web apenas guardas." />

      {lista.isLoading && <Cargando />}
      {lista.error && <Aviso>{mensajeDeError(lista.error)}</Aviso>}
      {lista.data && (
        <div className="space-y-6">
          <Tarjeta titulo="Tarjetas" accion={<span className="text-xs text-slate-500">Usa ↑ ↓ para cambiar el orden</span>}>
            <ul className="-my-5 divide-y divide-slate-100">
              {datos.map((b, i) => (
                <li key={b.id} className={`flex flex-wrap items-center gap-3 py-4 ${b.visible ? '' : 'opacity-60'}`}>
                  <span className="w-6 text-center text-sm font-bold text-oro-600 tabular">{String(i + 1).padStart(2, '0')}</span>
                  <span className={`grid size-10 flex-none place-items-center rounded-xl ${b.nuevo ? 'bg-oro-500 text-marca-900' : 'bg-marca-700 text-white'}`}>
                    <Icono nombre={b.icono} className="size-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <b className="font-medium text-slate-900">{b.titulo}</b>
                      {b.abiertaPorDefecto && <span className="rounded-md bg-marca-50 px-2 py-0.5 text-xs font-medium text-marca-700 ring-1 ring-inset ring-marca-600/20">Abierta al entrar</span>}
                      {b.nuevo && <span className="rounded-md bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800 ring-1 ring-inset ring-amber-600/20">Nuevo</span>}
                      {!b.visible && <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 ring-1 ring-inset ring-slate-500/20">Oculta</span>}
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {b.versionImagen ? '🖼 Con foto' : 'Ilustración'} · {b.versionVideo ? '🎬 Video MP4' : b.videoYoutube ? '▶ Video de YouTube' : 'Sin video'}{b.ubicacionUrl ? ' · 📍 Con ubicación' : ''}
                      {' · '}Última edición {fechaHora(b.actualizadoEn)}
                    </p>
                  </div>
                  {puedeEditar && (
                    <div className="flex flex-wrap items-center gap-1">
                      <Boton variante="fantasma" aria-label={`Subir «${b.titulo}»`} disabled={i === 0 || ordenar.isPending} onClick={() => mover(i, -1)}>↑</Boton>
                      <Boton variante="fantasma" aria-label={`Bajar «${b.titulo}»`} disabled={i === datos.length - 1 || ordenar.isPending} onClick={() => mover(i, 1)}>↓</Boton>
                      {!b.abiertaPorDefecto && b.visible && <Boton variante="fantasma" onClick={() => abrir.mutate(b)}>Abrir al entrar</Boton>}
                      <Boton variante="fantasma" onClick={() => visibilidad.mutate(b)}>{b.visible ? 'Ocultar' : 'Mostrar'}</Boton>
                      <Boton variante="secundario" onClick={() => setEditando(b)}>Editar</Boton>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </Tarjeta>

          <Tarjeta titulo="Así se ve en la página pública" accion={<span className="text-xs text-slate-500">Pasa el mouse por las tarjetas</span>}>
            {visibles.length ? <TarjetasBeneficios key={visibles.map((t) => t.clave + (t.imagen ?? '') + (t.abierta ? '*' : '')).join()} tarjetas={visibles} quieto={false} inerte />
              : <Aviso tipo="info">No hay tarjetas visibles: la web mostrará los textos de respaldo.</Aviso>}
          </Tarjeta>
        </div>
      )}

      <Dialogo abierto={editando !== null} titulo={editando ? `Editar «${editando.titulo}»` : ''} alCerrar={() => setEditando(null)} ancho="amplio">
        {editando && (
          <FormularioBeneficio key={editando.id} b={editando} alCerrar={() => setEditando(null)}
            alGuardar={() => { setMensaje({ tipo: 'exito', texto: 'Cambios guardados: ya se ven en la página pública.' }); refrescar() }} />
        )}
      </Dialogo>
    </>
  )
}

/** Los datos editables de una tarjeta tal como los espera PUT /api/beneficios/{id}. */
function datosDe(b: Beneficio) {
  return {
    titulo: b.titulo, subtitulo: b.subtitulo, encabezado: b.encabezado, texto: b.texto, etiquetas: b.etiquetas,
    enlaceTexto: b.enlaceTexto, enlaceUrl: b.enlaceUrl, videoYoutube: b.videoYoutube,
    ubicacionUrl: b.ubicacionUrl, ubicacionTexto: b.ubicacionTexto, visible: b.visible, nuevo: b.nuevo,
  }
}

/** Trae con la sesión un archivo protegido (foto o video ya guardados) y da su URL local. */
function useArchivoProtegido(ruta: string | null): string | null {
  const [url, setUrl] = useState<{ ruta: string; url: string } | null>(null)
  useEffect(() => {
    if (!ruta) return
    let vivo = true
    let creada: string | null = null
    urlDeImagen(ruta).then((u) => { creada = u; if (vivo) setUrl({ ruta, url: u }); else URL.revokeObjectURL(u) }).catch(() => {})
    return () => { vivo = false; if (creada) URL.revokeObjectURL(creada) }
  }, [ruta])
  return ruta && url?.ruta === ruta ? url.url : null
}

function FormularioBeneficio({ b, alCerrar, alGuardar }: { b: Beneficio; alCerrar: () => void; alGuardar: () => void }) {
  const destinoInicial = !b.enlaceUrl ? '' : DESTINOS.some((d) => d.a === b.enlaceUrl) ? b.enlaceUrl : 'otro'
  const [titulo, setTitulo] = useState(b.titulo)
  const [subtitulo, setSubtitulo] = useState(b.subtitulo ?? '')
  const [encabezado, setEncabezado] = useState(b.encabezado)
  const [texto, setTexto] = useState(b.texto)
  const [etiquetas, setEtiquetas] = useState(b.etiquetas.join(', '))
  const [destino, setDestino] = useState(destinoInicial)
  const [otraDireccion, setOtraDireccion] = useState(destinoInicial === 'otro' ? b.enlaceUrl ?? '' : 'https://')
  const [enlaceTexto, setEnlaceTexto] = useState(b.enlaceTexto ?? '')
  const [ubicacionUrl, setUbicacionUrl] = useState(b.ubicacionUrl ?? '')
  const [ubicacionTexto, setUbicacionTexto] = useState(b.ubicacionTexto ?? '')
  const [visible, setVisible] = useState(b.visible)
  const [nuevo, setNuevo] = useState(b.nuevo)
  const [imagen, setImagen] = useState<ValorImagen>({ archivo: null, quitar: false })
  const [modo, setModo] = useState<ModoVideo>(b.versionVideo ? 'mp4' : b.videoYoutube ? 'youtube' : 'ninguno')
  const [youtube, setYoutube] = useState(b.videoYoutube ? `https://youtu.be/${b.videoYoutube}` : '')
  const [video, setVideo] = useState<{ archivo: File; segundos: number } | null>(null)
  const [errorVideo, setErrorVideo] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const listaEtiquetas = etiquetas.split(',').map((e) => e.trim()).filter(Boolean)
  const enlaceUrl = destino === 'otro' ? otraDireccion.trim() : destino
  const idYt = idYoutube(youtube)
  const mapa = ubicacionUrl.trim()
  const mapaValido = !mapa || esEnlaceDeMapa(mapa)

  // Vista previa: foto y video nuevos (locales) o los ya guardados (con la sesión)
  const fotoNueva = useMemo(() => (imagen.archivo ? URL.createObjectURL(imagen.archivo) : null), [imagen.archivo])
  useEffect(() => () => { if (fotoNueva) URL.revokeObjectURL(fotoNueva) }, [fotoNueva])
  const videoNuevo = useMemo(() => (video ? URL.createObjectURL(video.archivo) : null), [video])
  useEffect(() => () => { if (videoNuevo) URL.revokeObjectURL(videoNuevo) }, [videoNuevo])
  const fotoGuardada = useArchivoProtegido(b.versionImagen ? `/api/beneficios/${b.id}/imagen?v=${b.versionImagen}` : null)
  const videoGuardado = useArchivoProtegido(b.versionVideo && modo === 'mp4' ? `/api/beneficios/${b.id}/video?v=${b.versionVideo}` : null)

  const videoPrevia: VideoBeneficio = modo === 'mp4' && (videoNuevo ?? videoGuardado) ? { tipo: 'mp4', src: (videoNuevo ?? videoGuardado)! }
    : modo === 'youtube' && idYt ? { tipo: 'youtube', id: idYt } : null
  const previa: TarjetaBeneficio = {
    clave: b.clave, icono: b.icono, titulo: titulo || 'Título', subtitulo: subtitulo || null, encabezado: encabezado || 'Encabezado',
    texto: texto || 'Texto de la tarjeta.', etiquetas: listaEtiquetas.slice(0, 4), nuevo, abierta: true,
    enlace: enlaceUrl && enlaceTexto ? { texto: enlaceTexto, a: enlaceUrl } : null,
    ubicacion: mapa && mapaValido ? { url: mapa, texto: ubicacionTexto.trim() || null } : null,
    imagen: fotoNueva ?? (imagen.quitar ? null : fotoGuardada), video: videoPrevia,
  }

  function elegirVideo(f: File | undefined) {
    setErrorVideo(null)
    if (!f) return
    if (f.type !== 'video/mp4' && !f.name.toLowerCase().endsWith('.mp4')) { setErrorVideo('El video debe ser MP4.'); return }
    if (f.size > MAX_VIDEO) { setErrorVideo(`El video pesa ${pesoLegible(f.size)}; el máximo es 8 MB. Acórtalo a 10 o 20 segundos.`); return }
    // Duración: se lee del propio archivo
    const url = URL.createObjectURL(f)
    const v = document.createElement('video')
    v.preload = 'metadata'
    v.onloadedmetadata = () => { setVideo({ archivo: f, segundos: v.duration }); URL.revokeObjectURL(url) }
    v.onerror = () => { setErrorVideo('No se pudo leer el video. Prueba con otro MP4 (H.264).'); URL.revokeObjectURL(url) }
    v.src = url
  }

  const guardar = useMutation({
    mutationFn: async () => {
      if (!mapaValido) throw new Error('La ubicación debe ser un enlace de Google Maps (en Maps: Compartir → Copiar vínculo), Waze u OpenStreetMap.')
      if (modo === 'youtube' && !idYt) throw new Error('No se reconoce el enlace de YouTube. Copia la dirección del video (por ejemplo https://youtu.be/…).')
      if (modo === 'mp4' && !video && !b.versionVideo) throw new Error('Elige el video MP4 o cambia la opción de video.')
      await api(`/api/beneficios/${b.id}`, {
        method: 'PUT', body: {
          titulo: titulo.trim(), subtitulo: subtitulo.trim() || null, encabezado: encabezado.trim(), texto: texto.trim(),
          etiquetas: listaEtiquetas, enlaceTexto: enlaceUrl ? enlaceTexto.trim() || null : null, enlaceUrl: enlaceUrl || null,
          videoYoutube: modo === 'youtube' ? idYt : null,
          ubicacionUrl: mapa || null, ubicacionTexto: mapa ? ubicacionTexto.trim() || null : null, visible, nuevo,
        },
      })
      if (imagen.archivo) {
        const fd = new FormData()
        fd.append('imagen', imagen.archivo)
        await api(`/api/beneficios/${b.id}/imagen`, { method: 'POST', body: fd })
      } else if (imagen.quitar) {
        await api(`/api/beneficios/${b.id}/imagen`, { method: 'DELETE' })
      }
      if (modo === 'mp4' && video) {
        const fd = new FormData()
        fd.append('video', video.archivo)
        await api(`/api/beneficios/${b.id}/video`, { method: 'POST', body: fd })
      } else if (modo !== 'mp4' && b.versionVideo) {
        await api(`/api/beneficios/${b.id}/video`, { method: 'DELETE' })
      }
    },
    onSuccess: () => { alGuardar(); alCerrar() },
    onError: (e) => setError(mensajeDeError(e)),
  })

  function enviar(e: FormEvent) {
    e.preventDefault()
    setError(null)
    guardar.mutate()
  }

  const faltaEnlace = !!enlaceUrl && !enlaceTexto.trim()
  return (
    <form onSubmit={enviar} className="grid gap-6 md:grid-cols-[1fr_300px]">
      <div className="min-w-0 space-y-4">
        {error && <Aviso>{error}</Aviso>}
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo etiqueta="Título" name="titulo" maxLength={60} value={titulo} onChange={(e) => setTitulo(e.target.value)} ayuda="Se ve en la tarjeta cerrada." />
          <Campo etiqueta="Encabezado" name="encabezado" maxLength={60} value={encabezado} onChange={(e) => setEncabezado(e.target.value)} ayuda="En dorado, sobre el texto." />
        </div>
        <Campo etiqueta="Subtítulo de la barra del video (opcional)" name="subtitulo" maxLength={80} value={subtitulo} onChange={(e) => setSubtitulo(e.target.value)}
          ayuda="Aparece junto al sello: «SIGTRASALUD Lima Norte · …»." />
        <div>
          <label htmlFor="texto" className="mb-1 block text-sm font-medium text-slate-700">Texto</label>
          <textarea id="texto" rows={5} maxLength={600} value={texto} onChange={(e) => setTexto(e.target.value)}
            className="block w-full rounded-lg border-0 px-3 py-2 text-sm shadow-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-marca-600" />
          <p className="mt-1 text-xs text-slate-500">{texto.length} / 600 caracteres. Entre 2 y 4 líneas se lee mejor.</p>
        </div>
        <Campo etiqueta="Etiquetas (separadas por comas, hasta 4)" name="etiquetas" value={etiquetas} onChange={(e) => setEtiquetas(e.target.value)}
          error={listaEtiquetas.length > 4 ? 'Solo se permiten 4 etiquetas.' : listaEtiquetas.some((t) => t.length > 30) ? 'Cada etiqueta tiene hasta 30 caracteres.' : undefined}
          ayuda="Por ejemplo: Salud, Legal, Educación" />

        <fieldset className="grid gap-4 rounded-lg p-4 ring-1 ring-slate-200 sm:grid-cols-2">
          <legend className="px-1 text-sm font-medium text-slate-700">Enlace (abajo a la derecha)</legend>
          <Selector etiqueta="Lleva a" name="destino" value={destino}
            onChange={(e) => { const d = DESTINOS.find((x) => x.a === e.target.value); setDestino(e.target.value); if (d?.sugerido && !enlaceTexto.trim()) setEnlaceTexto(d.sugerido) }}>
            {DESTINOS.map((d) => <option key={d.a} value={d.a}>{d.texto}</option>)}
          </Selector>
          {destino && <Campo etiqueta="Texto del enlace" name="enlaceTexto" maxLength={40} value={enlaceTexto} onChange={(e) => setEnlaceTexto(e.target.value)} error={faltaEnlace ? 'Escribe el texto del enlace.' : undefined} />}
          {destino === 'otro' && (
            <div className="sm:col-span-2">
              <Campo etiqueta="Dirección" name="otraDireccion" type="url" maxLength={300} value={otraDireccion} onChange={(e) => setOtraDireccion(e.target.value)}
                ayuda="Debe empezar con https:// (se abre en otra pestaña). Por ejemplo, el WhatsApp del sindicato: https://wa.me/51…" />
            </div>
          )}
        </fieldset>

        <fieldset className="grid gap-4 rounded-lg p-4 ring-1 ring-slate-200 sm:grid-cols-2">
          <legend className="px-1 text-sm font-medium text-slate-700">Ubicación (opcional, abajo a la izquierda con el ícono 📍)</legend>
          <div className="sm:col-span-2">
            <Campo etiqueta="Enlace del mapa" name="ubicacionUrl" type="url" maxLength={1000} value={ubicacionUrl} onChange={(e) => setUbicacionUrl(e.target.value)}
              placeholder="https://maps.app.goo.gl/…" error={!mapaValido ? 'Pega un enlace de Google Maps, Waze u OpenStreetMap (empieza con https://).' : undefined}
              ayuda="En Google Maps busca el lugar y toca Compartir → Copiar vínculo. Déjalo vacío si la tarjeta no tiene un lugar." />
          </div>
          {mapa && (
            <div className="sm:col-span-2">
              <Campo etiqueta="Nombre del lugar (opcional)" name="ubicacionTexto" maxLength={80} value={ubicacionTexto} onChange={(e) => setUbicacionTexto(e.target.value)}
                placeholder="Por ejemplo: Pro Policlínico – Av. Túpac Amaru 1234, Comas" ayuda="Se ve junto al ícono. Si lo dejas vacío dice «Ver ubicación»." />
            </div>
          )}
        </fieldset>

        <SubidorImagen etiqueta="Foto de fondo (opcional)" formato={FORMATO_FONDO_BENEFICIO} nombreArchivo={`beneficio_${b.clave}`}
          valor={imagen} alCambiar={setImagen} rutaActual={b.versionImagen ? `/api/beneficios/${b.id}/imagen?v=${b.versionImagen}` : null}
          ayuda="JPG, PNG o WebP de hasta 5 MB, horizontal. Se guarda en 1200 × 675 px (16:9). Sin foto se usa la ilustración."
          vistas={(url) => <VistasFondoBeneficio url={url} titulo={titulo} />} />

        <fieldset className="space-y-3 rounded-lg p-4 ring-1 ring-slate-200">
          <legend className="px-1 text-sm font-medium text-slate-700">Video (se reproduce solo, sin sonido, al abrir la tarjeta)</legend>
          <div className="flex flex-wrap gap-4 text-sm">
            {([['ninguno', 'Sin video (se ve la foto)'], ['mp4', 'Subir un MP4 corto'], ['youtube', 'Enlace de YouTube']] as const).map(([v, t]) => (
              <label key={v} className="flex items-center gap-2">
                <input type="radio" name="modoVideo" value={v} checked={modo === v} onChange={() => setModo(v)} /> {t}
              </label>
            ))}
          </div>
          {modo === 'mp4' && (
            <div className="space-y-2">
              <input type="file" accept="video/mp4,.mp4" onChange={(e) => elegirVideo(e.target.files?.[0])}
                className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-marca-50 file:px-3 file:py-2 file:text-sm file:font-medium file:text-marca-700 hover:file:bg-marca-100" />
              {errorVideo && <p className="text-xs text-red-600">{errorVideo}</p>}
              {video && (
                <p className="text-xs text-slate-600">
                  {video.archivo.name} · {pesoLegible(video.archivo.size)} · {Math.round(video.segundos)} s
                  {video.segundos > SEGUNDOS_SUGERIDOS && <span className="text-amber-700"> · es largo: de 10 a 20 segundos carga más rápido</span>}
                </p>
              )}
              {!video && b.versionVideo && <p className="text-xs text-slate-500">Ya hay un video guardado. Elige otro solo si quieres reemplazarlo.</p>}
              <p className="text-xs text-slate-500">MP4 de hasta 8 MB, horizontal (16:9), de 10 a 20 segundos. No se escucha: el video va sin sonido.</p>
            </div>
          )}
          {modo === 'youtube' && (
            <Campo etiqueta="Enlace del video" name="youtube" value={youtube} onChange={(e) => setYoutube(e.target.value)}
              placeholder="https://youtu.be/…" error={youtube.trim() && !idYt ? 'No se reconoce el enlace de YouTube.' : undefined}
              ayuda="Copia la dirección del video desde YouTube (Compartir → Copiar). Se reproduce sin sonido; el visitante puede activarlo." />
          )}
          {modo !== 'mp4' && b.versionVideo && <p className="text-xs text-amber-700">Al guardar se quitará el video MP4 que ya estaba subido.</p>}
        </fieldset>

        <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
          <label className="flex items-center gap-2"><input type="checkbox" checked={visible} onChange={(e) => setVisible(e.target.checked)} className="rounded border-slate-300" /> Mostrar en la página pública</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={nuevo} onChange={(e) => setNuevo(e.target.checked)} className="rounded border-slate-300" /> Etiqueta «Nuevo»</label>
        </div>
        <div className="flex justify-end gap-2">
          <Boton type="button" variante="secundario" onClick={alCerrar}>Cancelar</Boton>
          <Boton type="submit" cargando={guardar.isPending}
            disabled={!titulo.trim() || !encabezado.trim() || !texto.trim() || faltaEnlace || listaEtiquetas.length > 4}>Guardar</Boton>
        </div>
      </div>

      <div>
        <p className="mb-2 text-sm font-medium text-slate-700">Vista previa (abierta)</p>
        <div className="md:sticky md:top-0">
          <TarjetasBeneficios key={`${previa.video?.tipo}-${previa.video?.tipo === 'mp4' ? previa.video.src : previa.video?.tipo === 'youtube' ? previa.video.id : ''}`}
            tarjetas={[previa]} quieto={false} inerte />
          <p className="mt-2 text-xs text-slate-500">En la computadora la tarjeta abierta es más ancha; en el celular se ve así.</p>
        </div>
      </div>
    </form>
  )
}
