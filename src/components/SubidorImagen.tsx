import { useCallback, useEffect, useId, useMemo, useRef, useState, type DragEvent, type ReactNode } from 'react'
import Cropper from 'cropperjs'
import 'cropperjs/dist/cropper.css'
import { Boton, Dialogo } from './ui'
import { ImagenProtegida, type ValorImagen } from './ImagenSubida'
import { MAX_ORIGEN, pesoLegible, TIPOS_ORIGEN, type FormatoImagen } from './formatosImagen'

/**
 * Subidor de imágenes con editor (Cropper.js) y vista previa en vivo. Se usa igual en todos los módulos:
 *
 *   <SubidorImagen etiqueta="Foto" formato={FORMATO_FOTO_USUARIO} nombreArchivo="usuario_15"
 *     rutaActual={...} valor={foto} alCambiar={setFoto} vistas={(url) => <MisVistas url={url} />} />
 *
 * 1. Se elige la foto (botón o arrastrar y soltar): JPG, PNG o WebP de hasta 5 MB.
 * 2. En el editor el marco queda fijo y la foto se arrastra, se acerca/aleja y se gira.
 *    Las vistas previas del módulo se actualizan mientras se ajusta.
 * 3. «Recortar» genera en el navegador la imagen final (JPEG al tamaño exacto del formato) y la muestra
 *    con su tamaño y peso para confirmarla.
 * 4. El formulario la envía con FormData al guardar (como antes). No sube nada por su cuenta.
 */
export function SubidorImagen({ etiqueta, ayuda, formato, nombreArchivo, rutaActual, valor, alCambiar, vistas }: {
  etiqueta: string
  ayuda?: string
  formato: FormatoImagen
  /** Base del nombre del archivo final, por ejemplo «usuario_15» → usuario_15_20261212.jpg */
  nombreArchivo: string
  /** Ruta de la API de la imagen ya guardada, o null si no hay. */
  rutaActual: string | null
  valor: ValorImagen
  alCambiar: (v: ValorImagen) => void
  /** Cómo se verá publicada: recibe la URL de la imagen (o null si aún no hay) y dibuja las vistas del módulo. */
  vistas: (url: string | null) => ReactNode
}) {
  const id = useId()
  const [error, setError] = useState<string | null>(null)
  const [origen, setOrigen] = useState<string | null>(null) // foto original elegida (para el editor)
  const [editando, setEditando] = useState(false)
  const [arrastrando, setArrastrando] = useState(false)
  const [actual, setActual] = useState<string | null>(null) // URL de la imagen ya guardada (para las vistas)

  useEffect(() => () => { if (origen) URL.revokeObjectURL(origen) }, [origen])
  // URL de la imagen final aceptada (la que se enviará)
  const final = useMemo(() => (valor.archivo ? URL.createObjectURL(valor.archivo) : null), [valor.archivo])
  useEffect(() => () => { if (final) URL.revokeObjectURL(final) }, [final])

  const elegir = useCallback((f: File | undefined | null) => {
    setError(null)
    if (!f) return
    const e = validar(f)
    if (e) { setError(e); return }
    setOrigen(URL.createObjectURL(f))
    setEditando(true)
  }, [])

  function soltar(e: DragEvent) {
    e.preventDefault()
    setArrastrando(false)
    elegir(e.dataTransfer.files?.[0])
  }

  const hayActual = !!rutaActual && !valor.quitar
  const imagenCampo = final ?? (hayActual ? actual : null)
  const circulo = formato.forma === 'circulo'

  return (
    <div>
      <p className="mb-1 text-sm font-medium text-slate-700">{etiqueta}</p>
      <div
        onDragOver={(e) => { e.preventDefault(); setArrastrando(true) }}
        onDragLeave={() => setArrastrando(false)}
        onDrop={soltar}
        className={`rounded-xl border-2 border-dashed p-4 transition ${arrastrando ? 'border-marca-600 bg-marca-50' : 'border-slate-200 bg-slate-50/60'}`}
      >
        <div className={`flex gap-4 ${circulo ? 'items-center' : 'flex-col sm:flex-row sm:items-center'}`}>
          <div className={`flex-none overflow-hidden bg-white ring-2 ring-oro-500 ${circulo ? 'size-24 rounded-full' : formato.aspecto < 1 ? 'w-28 rounded-lg' : 'w-full rounded-lg sm:w-56'}`}
            style={circulo ? undefined : { aspectRatio: formato.aspecto }}>
            {final ? <img src={final} alt="Imagen nueva" className="size-full object-cover" />
              : hayActual ? <ImagenActual ruta={rutaActual} alCargar={setActual} />
                : <span className="grid size-full place-items-center p-2 text-center text-xs text-slate-400">Sin imagen</span>}
          </div>
          <div className="min-w-0 space-y-2">
            <p className="text-sm text-slate-600">
              {final && valor.archivo
                ? <>Nueva imagen lista: <b>{formato.ancho} × {formato.alto} px</b> · {pesoLegible(valor.archivo.size)}. Se guardará al guardar el formulario.</>
                : hayActual ? 'Imagen actual. Puedes reemplazarla.' : 'Arrastra una foto aquí o súbela desde tu equipo.'}
            </p>
            <div className="flex flex-wrap gap-2">
              <input id={id} type="file" accept={TIPOS_ORIGEN.join(',')} className="sr-only"
                onChange={(e) => { elegir(e.target.files?.[0]); e.target.value = '' }} />
              <label htmlFor={id} className="cursor-pointer rounded-lg bg-marca-700 px-3 py-2 text-sm font-medium text-white hover:bg-marca-800">
                {imagenCampo ? 'Cambiar foto' : 'Subir imagen'}
              </label>
              {origen && (
                <button type="button" onClick={() => setEditando(true)}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-marca-700 ring-1 ring-inset ring-marca-600/30 hover:bg-marca-50">Ajustar de nuevo</button>
              )}
              {(final || hayActual) && (
                <button type="button" onClick={() => { alCambiar({ archivo: null, quitar: !!rutaActual }); setOrigen(null) }}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50">Quitar</button>
              )}
              {valor.quitar && rutaActual && (
                <button type="button" onClick={() => alCambiar({ archivo: null, quitar: false })}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100">Deshacer</button>
              )}
            </div>
          </div>
        </div>
      </div>
      {error ? <p role="alert" className="mt-1 text-xs text-red-600">{error}</p>
        : <p className="mt-1 text-xs text-slate-500">{ayuda ?? `JPG, PNG o WebP de hasta 5 MB. Se guarda en ${formato.ancho} × ${formato.alto} px.`}</p>}
      {(final || hayActual) && !editando && (
        <details className="mt-2 text-sm">
          <summary className="cursor-pointer text-marca-700">Ver cómo se verá publicada</summary>
          <div className="mt-3">{vistas(imagenCampo)}</div>
        </details>
      )}

      <Dialogo abierto={editando} titulo="Ajustar imagen" ancho="amplio" alCerrar={() => setEditando(false)}>
        {origen && (
          <Editor
            origen={origen}
            formato={formato}
            nombreArchivo={nombreArchivo}
            vistas={vistas}
            alCambiarFoto={(f) => elegir(f)}
            alCancelar={() => setEditando(false)}
            alAceptar={(archivo) => { alCambiar({ archivo, quitar: false }); setEditando(false) }}
          />
        )}
      </Dialogo>
    </div>
  )
}

/** Valida el archivo elegido. Devuelve el mensaje de error o null. */
function validar(f: File): string | null {
  if (!TIPOS_ORIGEN.includes(f.type)) return 'Formato no permitido. Usa una imagen JPG, PNG o WebP.'
  if (f.size > MAX_ORIGEN) return `La imagen pesa ${pesoLegible(f.size)}; el máximo es 5 MB.`
  return null
}

/** Imagen ya guardada (protegida por la sesión): la muestra y avisa su URL para las vistas previas. */
function ImagenActual({ ruta, alCargar }: { ruta: string; alCargar: (u: string | null) => void }) {
  return <ImagenProtegida ruta={ruta} alt="Imagen actual" className="size-full object-cover" alCargar={alCargar} />
}

function Editor({ origen, formato, nombreArchivo, vistas, alCambiarFoto, alCancelar, alAceptar }: {
  origen: string
  formato: FormatoImagen
  nombreArchivo: string
  vistas: (url: string | null) => ReactNode
  alCambiarFoto: (f: File | undefined) => void
  alCancelar: () => void
  alAceptar: (f: File) => void
}) {
  const imagen = useRef<HTMLImageElement>(null)
  const cropper = useRef<Cropper | null>(null)
  const pendiente = useRef(0)
  const idCambiar = useId()
  const [vista, setVista] = useState<string | null>(null)
  const [listo, setListo] = useState(false)
  const [fallo, setFallo] = useState(false)
  const [resultado, setResultado] = useState<{ archivo: File; url: string } | null>(null)
  const [procesando, setProcesando] = useState(false)

  // Vista previa en vivo: como mucho una vez por cuadro, a un tamaño liviano.
  const actualizarVista = useCallback(() => {
    cancelAnimationFrame(pendiente.current)
    pendiente.current = requestAnimationFrame(() => {
      const c = cropper.current
      if (!c) return
      const ancho = Math.min(formato.ancho, 480)
      const lienzo = c.getCroppedCanvas({ width: ancho, height: Math.round(ancho / formato.aspecto), fillColor: '#fff', imageSmoothingQuality: 'high' })
      if (lienzo) setVista(lienzo.toDataURL('image/jpeg', 0.82))
    })
  }, [formato])

  useEffect(() => {
    const el = imagen.current
    if (!el || resultado) return
    setListo(false)
    const c = new Cropper(el, {
      aspectRatio: formato.aspecto,
      viewMode: 1, // la foto siempre cubre el marco
      dragMode: 'move', // se arrastra la foto, no el marco
      autoCropArea: 0.88,
      cropBoxMovable: false,
      cropBoxResizable: false,
      toggleDragModeOnDblclick: false,
      guides: false,
      center: false,
      highlight: false,
      background: false,
      responsive: true,
      checkOrientation: true,
      ready: () => { setListo(true); actualizarVista() },
      crop: actualizarVista,
    })
    cropper.current = c
    return () => { cancelAnimationFrame(pendiente.current); c.destroy(); cropper.current = null }
  }, [origen, formato, actualizarVista, resultado])

  useEffect(() => () => { if (resultado) URL.revokeObjectURL(resultado.url) }, [resultado])

  function recortar() {
    const c = cropper.current
    if (!c) return
    setProcesando(true)
    const lienzo = c.getCroppedCanvas({ width: formato.ancho, height: formato.alto, fillColor: '#fff', imageSmoothingEnabled: true, imageSmoothingQuality: 'high' })
    lienzo.toBlob((blob) => {
      setProcesando(false)
      if (!blob) return
      const archivo = new File([blob], `${nombreArchivo}_${fechaCorta()}.jpg`, { type: 'image/jpeg' })
      setResultado({ archivo, url: URL.createObjectURL(blob) })
    }, 'image/jpeg', formato.calidad)
  }

  const boton = 'inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-marca-800 ring-1 ring-inset ring-marca-600/25 hover:bg-marca-50 disabled:opacity-40'
  const circulo = formato.forma === 'circulo'

  if (resultado) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-slate-600">Así quedó la imagen que se guardará. Revísala antes de confirmar.</p>
        <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_260px]">
          <div className="grid place-items-center rounded-xl bg-slate-100 p-4">
            <img src={resultado.url} alt="Imagen final" className={`max-h-72 max-w-full shadow ${circulo ? 'rounded-full ring-4 ring-oro-500' : 'rounded-lg'}`} />
          </div>
          <div className="space-y-3 text-sm">
            <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 rounded-lg bg-marca-50 p-3">
              <dt className="text-slate-500">Tamaño</dt><dd className="font-semibold text-marca-900">{formato.ancho} × {formato.alto} px</dd>
              <dt className="text-slate-500">Peso</dt><dd className="font-semibold text-marca-900">{pesoLegible(resultado.archivo.size)}</dd>
              <dt className="text-slate-500">Formato</dt><dd className="font-semibold text-marca-900">JPEG {Math.round(formato.calidad * 100)} %</dd>
            </dl>
            <p className="text-xs text-slate-500">Se enviará al guardar el formulario.</p>
          </div>
        </div>
        <div className="flex flex-wrap justify-end gap-2">
          <Boton type="button" variante="secundario" onClick={() => setResultado(null)}>Volver a ajustar</Boton>
          <Boton type="button" onClick={() => alAceptar(resultado.archivo)}>Usar esta imagen</Boton>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_260px]">
        <div className="min-w-0">
          <div className={`editor-imagen h-72 overflow-hidden rounded-xl bg-slate-900 sm:h-80 ${circulo ? 'editor-circulo' : ''}`}>
            <img ref={imagen} src={origen} alt="Foto a recortar" className="block max-w-full" onError={() => setFallo(true)} />
          </div>
          {fallo
            ? <p role="alert" className="mt-2 text-sm text-red-600">No se pudo leer la imagen. Prueba con otra foto.</p>
            : <p className="mt-2 text-center text-sm text-slate-500">✋ Arrastra la foto para centrarla</p>}
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            <button type="button" className={boton} disabled={!listo} onClick={() => cropper.current?.zoom(0.1)} aria-label="Acercar">＋ Acercar</button>
            <button type="button" className={boton} disabled={!listo} onClick={() => cropper.current?.zoom(-0.1)} aria-label="Alejar">－ Alejar</button>
            <button type="button" className={boton} disabled={!listo} onClick={() => cropper.current?.rotate(90)} aria-label="Girar 90 grados">↻ Girar</button>
            <button type="button" className={boton} disabled={!listo} onClick={() => cropper.current?.reset()}>⟲ Restablecer</button>
            <input id={idCambiar} type="file" accept={TIPOS_ORIGEN.join(',')} className="sr-only"
              onChange={(e) => { alCambiarFoto(e.target.files?.[0]); e.target.value = '' }} />
            <label htmlFor={idCambiar} className={`${boton} cursor-pointer`}>🖼 Cambiar foto</label>
          </div>
        </div>
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-marca-700">Vista previa en vivo</p>
          {vistas(vista)}
        </div>
      </div>
      <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-4">
        <Boton type="button" variante="secundario" onClick={alCancelar}>Cancelar</Boton>
        <Boton type="button" disabled={!listo} cargando={procesando} onClick={recortar}>Recortar y revisar</Boton>
      </div>
    </div>
  )
}

function fechaCorta() {
  const p = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())
  return p.replaceAll('-', '')
}
