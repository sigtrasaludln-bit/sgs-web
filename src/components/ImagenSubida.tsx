import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { urlDeImagen } from '../lib/api'

export type ValorImagen = { archivo: File | null; quitar: boolean }

/** Muestra una imagen protegida del panel (necesita la sesión), con una silueta mientras carga o si falla. */
export function ImagenProtegida({ ruta, alt, className }: { ruta: string; alt: string; className?: string }) {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    let vivo = true
    let creada: string | null = null
    urlDeImagen(ruta).then((u) => { creada = u; if (vivo) setUrl(u); else URL.revokeObjectURL(u) }).catch(() => {})
    return () => { vivo = false; if (creada) URL.revokeObjectURL(creada) }
  }, [ruta])
  return url ? <img src={url} alt={alt} className={className} /> : <span className={`block bg-slate-100 ${className ?? ''}`} aria-hidden />
}

/**
 * Campo para elegir una imagen JPG o PNG, con vista previa y opción de quitarla.
 * No sube nada: devuelve el archivo elegido (o la orden de quitar) y el formulario lo envía al guardar.
 */
export function ImagenSubida({ etiqueta, ayuda, rutaActual, maxBytes, forma = 'rect', valor, alCambiar }: {
  etiqueta: string
  ayuda?: string
  /** Ruta de la API de la imagen ya guardada, o null si no hay. */
  rutaActual: string | null
  maxBytes: number
  forma?: 'rect' | 'circulo'
  valor: ValorImagen
  alCambiar: (v: ValorImagen) => void
}) {
  const id = useId()
  const entrada = useRef<HTMLInputElement>(null)
  const [error, setError] = useState<string | null>(null)
  const local = useMemo(() => (valor.archivo ? URL.createObjectURL(valor.archivo) : null), [valor.archivo])
  useEffect(() => () => { if (local) URL.revokeObjectURL(local) }, [local])

  function elegir(f: File | undefined) {
    setError(null)
    if (!f) return
    if (!['image/jpeg', 'image/png'].includes(f.type)) { setError('Elige una imagen JPG o PNG.'); return }
    if (f.size > maxBytes) { setError(`La imagen pesa más de ${Math.round(maxBytes / 1024)} KB. Redúcela e intenta de nuevo.`); return }
    alCambiar({ archivo: f, quitar: false })
  }

  const caja = forma === 'circulo' ? 'size-24 rounded-full ring-2 ring-oro-500' : 'aspect-[16/10] w-full max-w-xs rounded-xl ring-1 ring-slate-200'
  const hayActual = !!rutaActual && !valor.quitar
  return (
    <div>
      <p className="mb-1 text-sm font-medium text-slate-700">{etiqueta}</p>
      <div className={`flex gap-4 ${forma === 'circulo' ? 'items-center' : 'flex-col'}`}>
        <div className={`overflow-hidden bg-slate-50 ${caja}`}>
          {local ? <img src={local} alt="Vista previa" className="size-full object-cover" />
            : hayActual ? <ImagenProtegida ruta={rutaActual} alt="Imagen actual" className="size-full object-cover" />
              : <span className="grid size-full place-items-center p-2 text-center text-xs text-slate-400">Sin imagen</span>}
        </div>
        <div className="flex flex-wrap gap-2">
          <input ref={entrada} id={id} type="file" accept="image/jpeg,image/png" className="sr-only"
            onChange={(e) => { elegir(e.target.files?.[0]); e.target.value = '' }} />
          <label htmlFor={id} className="cursor-pointer rounded-lg px-3 py-2 text-sm font-medium text-marca-700 ring-1 ring-inset ring-marca-600/30 hover:bg-marca-50">
            {local || hayActual ? 'Cambiar imagen' : 'Elegir imagen'}
          </label>
          {(local || hayActual) && (
            <button type="button" onClick={() => alCambiar({ archivo: null, quitar: !!rutaActual })}
              className="rounded-lg px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50">Quitar</button>
          )}
        </div>
      </div>
      {error ? <p className="mt-1 text-xs text-red-600">{error}</p> : ayuda && <p className="mt-1 text-xs text-slate-500">{ayuda}</p>}
    </div>
  )
}
