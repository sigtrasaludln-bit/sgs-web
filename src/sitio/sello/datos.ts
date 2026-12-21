/** Datos del sello: figuras del abrazo y ajustes compartidos. */
import pRojo from './img/persona-rojo.webp'
import pNaranja from './img/persona-naranja.webp'
import pAmarillo from './img/persona-amarillo.webp'
import pVerde from './img/persona-verde.webp'
import pAzul from './img/persona-azul.webp'
import pMorado from './img/persona-morado.webp'

// Posición de las 10 figuras del dibujo original (px). Sus imágenes (img/f01…f10) se retiraron el 20/12/2026:
// el sello usa ahora las 6 personas. Se conservan las medidas porque la cantidad de figuras fija el ritmo
// de la animación (INICIO_OLA en Sello.tsx).
export const CENTRO = { x: 1063.37, y: 996.53 }
export const FIGURAS = [
  { x: 600, y: 15, w: 644, h: 445, cx: 870.9, cy: 244.7 },
  { x: 1020, y: 21, w: 665, h: 497, cx: 1347.9, cy: 274.3 },
  { x: 1446, y: 363, w: 465, h: 553, cx: 1717.4, cy: 578.3 },
  { x: 1640, y: 730, w: 443, h: 685, cx: 1840, cy: 1042.5 },
  { x: 1396, y: 1180, w: 504, h: 579, cx: 1665.9, cy: 1492 },
  { x: 886, y: 1534, w: 639, h: 436, cx: 1258.8, cy: 1752.7 },
  { x: 443, y: 1498, w: 662, h: 467, cx: 774.8, cy: 1722.7 },
  { x: 215, y: 1077, w: 467, h: 550, cx: 404.2, cy: 1413.6 },
  { x: 45, y: 575, w: 452, h: 686, cx: 287.2, cy: 944.8 },
  { x: 225, y: 229, w: 507, h: 582, cx: 466.5, cy: 499.7 },
]
export const RADIO_ORIGINAL = Math.max(...FIGURAS.flatMap((f) => [CENTRO.x - f.x, f.x + f.w - CENTRO.x, CENTRO.y - f.y, f.y + f.h - CENTRO.y]))

/**
 * Abrazo de 6 personas (pantalla de bienvenida): en sentido horario desde arriba, con la cabeza hacia afuera.
 * Medidas en fracción del radio del abrazo.
 */
export const PERSONAS = [pRojo, pNaranja, pAmarillo, pVerde, pAzul, pMorado]
export const PERSONA = { ancho: 0.75, distancia: 0.6, proporcion: 250 / 256 }

export function prefiereQuieto() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}
