/*
 * Fondo de la portada en modo día: mapa del mundo en puntos con señales que viajan en arco entre ciudades,
 * con Lima al centro de la red. Versión propia inspirada en el «Signal Map» de React Bits Pro (ver mapa/mapaSenales.ts).
 * Solo se anima de día y mientras la portada está a la vista.
 */
import { useEffect, useRef } from 'react'
import { crearMapaSenales } from './mapa/mapaSenales'
import { PUNTOS_MUNDO } from './mapa/puntos'
import { MUNDO } from './mapa/rejillas'

export default function MapaDia() {
  const lienzo = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const el = lienzo.current
    if (!el) return
    const mapa = crearMapaSenales(el, {
      rejilla: MUNDO,
      puntos: PUNTOS_MUNDO,
      ajuste: 'auto',
      etiquetas: 'ninguna',
      interactivo: false,
      colores: { puntos: 'rgba(215,231,247,.2)', acento: '#9fd0ff', cabeza: '#ffffff', llegada: '#f7d154', marcador: 'rgba(255,255,255,.8)', borde: 'transparent' },
    })
    const raiz = el.closest<HTMLElement>('[data-modo]')
    const revisar = () => mapa.pausar(raiz?.dataset.modo === 'noche' || document.hidden)
    const mo = new MutationObserver(revisar)
    if (raiz) mo.observe(raiz, { attributes: true, attributeFilter: ['data-modo'] })
    document.addEventListener('visibilitychange', revisar)
    revisar()
    return () => { mo.disconnect(); document.removeEventListener('visibilitychange', revisar); mapa.destruir() }
  }, [])

  return <canvas ref={lienzo} className="mapa-dia" aria-hidden />
}
