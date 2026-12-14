/** Datos del sello: figuras del abrazo y ajustes compartidos. */
import f01 from './img/f01.webp'
import f02 from './img/f02.webp'
import f03 from './img/f03.webp'
import f04 from './img/f04.webp'
import f05 from './img/f05.webp'
import f06 from './img/f06.webp'
import f07 from './img/f07.webp'
import f08 from './img/f08.webp'
import f09 from './img/f09.webp'
import f10 from './img/f10.webp'
import pRojo from './img/persona-rojo.webp'
import pNaranja from './img/persona-naranja.webp'
import pAmarillo from './img/persona-amarillo.webp'
import pVerde from './img/persona-verde.webp'
import pAzul from './img/persona-azul.webp'
import pMorado from './img/persona-morado.webp'

// Posición de cada figura en el dibujo original (px) y su punto de giro.
export const CENTRO = { x: 1063.37, y: 996.53 }
export const FIGURAS = [
  { src: f01, x: 600, y: 15, w: 644, h: 445, cx: 870.9, cy: 244.7 },
  { src: f02, x: 1020, y: 21, w: 665, h: 497, cx: 1347.9, cy: 274.3 },
  { src: f03, x: 1446, y: 363, w: 465, h: 553, cx: 1717.4, cy: 578.3 },
  { src: f04, x: 1640, y: 730, w: 443, h: 685, cx: 1840, cy: 1042.5 },
  { src: f05, x: 1396, y: 1180, w: 504, h: 579, cx: 1665.9, cy: 1492 },
  { src: f06, x: 886, y: 1534, w: 639, h: 436, cx: 1258.8, cy: 1752.7 },
  { src: f07, x: 443, y: 1498, w: 662, h: 467, cx: 774.8, cy: 1722.7 },
  { src: f08, x: 215, y: 1077, w: 467, h: 550, cx: 404.2, cy: 1413.6 },
  { src: f09, x: 45, y: 575, w: 452, h: 686, cx: 287.2, cy: 944.8 },
  { src: f10, x: 225, y: 229, w: 507, h: 582, cx: 466.5, cy: 499.7 },
]
export const FIGURAS_ABRAZO = FIGURAS.map((f) => f.src)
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
