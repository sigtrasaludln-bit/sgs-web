import { useEffect, useRef, useState } from 'react'
import { urlDeImagen } from '../lib/api'

export type ValorImagen = { archivo: File | null; quitar: boolean }

/** Muestra una imagen protegida del panel (necesita la sesión), con una silueta mientras carga o si falla. */
export function ImagenProtegida({ ruta, alt, className, alCargar }: { ruta: string; alt: string; className?: string; alCargar?: (url: string | null) => void }) {
  const [url, setUrl] = useState<string | null>(null)
  const aviso = useRef(alCargar)
  useEffect(() => { aviso.current = alCargar })
  useEffect(() => {
    let vivo = true
    let creada: string | null = null
    urlDeImagen(ruta).then((u) => { creada = u; if (vivo) { setUrl(u); aviso.current?.(u) } else URL.revokeObjectURL(u) }).catch(() => {})
    return () => { vivo = false; if (creada) URL.revokeObjectURL(creada); aviso.current?.(null) }
  }, [ruta])
  return url ? <img src={url} alt={alt} className={className} /> : <span className={`block bg-slate-100 ${className ?? ''}`} aria-hidden />
}
