/** Vista previa del comprobante de un movimiento de Tesorería (bandeja y ventana de vista previa). */
import { useEffect, useState } from 'react'
import { urlDeImagen } from './api'
import type { Movimiento } from './tipos'

/** Trae el comprobante con la sesión y dice si es PDF o imagen. */
export function useComprobante(m: Movimiento | undefined) {
  const ruta = m?.tieneComprobante ? `/api/tesoreria/movimientos/${m.id}/comprobante` : null
  const [archivo, setArchivo] = useState<{ ruta: string; url: string; pdf: boolean } | { ruta: string; error: true } | null>(null)
  useEffect(() => {
    if (!ruta) return
    let vivo = true
    let creada: string | null = null
    urlDeImagen(ruta)
      .then(async (url) => {
        creada = url
        const tipo = (await (await fetch(url)).blob()).type
        if (vivo) setArchivo({ ruta, url, pdf: tipo === 'application/pdf' })
        else URL.revokeObjectURL(url)
      })
      .catch(() => { if (vivo) setArchivo({ ruta, error: true }) })
    return () => { vivo = false; if (creada) URL.revokeObjectURL(creada) }
  }, [ruta])
  return ruta && archivo?.ruta === ruta ? archivo : null
}

