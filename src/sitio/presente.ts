import { SITIO } from './contenido'

/** Fechas de la campaña del Presente Navideño, ya convertidas a instantes (hora de Lima). */
const e = SITIO.presente.entrega
export const INICIO_ENTREGA = new Date(e.inicio).getTime()
export const FIN_ENTREGA = new Date(`${e.fin}T23:59:59-05:00`).getTime()
export const LIMITE_REGULARIZACION = new Date(`${e.limiteRegularizacion}T23:59:59-05:00`).getTime()

/** En qué momento de la campaña estamos: regularizar, esperar la entrega, entregando o terminada. */
export type Fase = 'regulariza' | 'espera' | 'entrega' | 'terminada'
export function faseDelPresente(ahora: number): Fase {
  if (ahora <= LIMITE_REGULARIZACION) return 'regulariza'
  if (ahora < INICIO_ENTREGA) return 'espera'
  if (ahora <= FIN_ENTREGA) return 'entrega'
  return 'terminada'
}

/** Días, horas, minutos y segundos que faltan para un instante. */
export function faltan(hasta: number, ahora: number) {
  let r = Math.max(0, hasta - ahora)
  const dias = Math.floor(r / 864e5); r -= dias * 864e5
  const horas = Math.floor(r / 36e5); r -= horas * 36e5
  const min = Math.floor(r / 6e4); r -= min * 6e4
  return { dias, horas, min, seg: Math.floor(r / 1e3) }
}

/** «15 al 19 de diciembre» a partir de las fechas de la campaña. */
export function rangoEntrega(): string {
  const dia = (iso: string) => Number(iso.slice(8, 10))
  const mes = new Date(`${e.fin}T12:00:00-05:00`).toLocaleDateString('es-PE', { month: 'long', timeZone: 'America/Lima' }).toLowerCase()
  return `${dia(e.inicio)} al ${dia(e.fin)} de ${mes}`
}

/** «13 de diciembre». */
export function diaYMes(iso: string): string {
  return new Date(`${iso.slice(0, 10)}T12:00:00-05:00`).toLocaleDateString('es-PE', { day: 'numeric', month: 'long', timeZone: 'America/Lima' })
}

/** Posiciones fijas de los puntitos dorados de la tarjeta (izquierda %, arriba %, retraso s). */
export const PUNTOS_PRESENTE: [number, number, number][] = [
  [62, 8, 0.2], [78, 14, 1.4], [91, 6, 2.6], [70, 30, 0.8], [86, 34, 2.1], [96, 22, 1.1], [58, 48, 2.9],
  [74, 56, 0.5], [90, 62, 1.8], [64, 74, 2.4], [82, 80, 0.1], [95, 88, 1.6], [55, 92, 2.2], [68, 18, 3.0],
]
