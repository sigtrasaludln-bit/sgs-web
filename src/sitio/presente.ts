import { SITIO } from './contenido'

/** Fechas de la campaña del Presente Navideño, ya convertidas a instantes (hora de Lima). */
const e = SITIO.presente.entrega
export const INICIO_ENTREGA = new Date(e.inicio).getTime()
export const FIN_ENTREGA = new Date(`${e.fin}T23:59:59-05:00`).getTime()
export const LIMITE_REGULARIZACION = new Date(`${e.limiteRegularizacion}T23:59:59-05:00`).getTime()

const partesLima = (ahora: number) => {
  const [anio, mes] = new Date(ahora).toLocaleDateString('en-CA', { timeZone: 'America/Lima' }).split('-').map(Number)
  return { anio, mes }
}

/** Campaña que toca mostrar: al empezar un año nuevo pasa sola a la de ese año, aunque sus fechas aún no estén en contenido.ts. */
export const anioCampania = (ahora: number) => Math.max(e.anio, partesLima(ahora).anio)
/** Fechas de entrega y regularización de un año, o null si todavía no se publican. */
export const fechasDe = (anio: number) => (anio === e.anio ? e : null)
/** Mes en curso (1 a 12, hora de Lima). */
export const mesActual = (ahora: number) => partesLima(ahora).mes

/**
 * En qué momento estamos. De enero a octubre se juntan los aportes; el 1 de noviembre se abre la campaña:
 * «anuncio» si el año aún no tiene fechas aprobadas y, si las tiene, regularizar, esperar, entregar o terminada.
 */
export type Fase = 'aporta' | 'anuncio' | 'regulariza' | 'espera' | 'entrega' | 'terminada'
export function faseDelPresente(ahora: number): Fase {
  const { anio, mes } = partesLima(ahora)
  if (anio >= e.anio && mes < 11) return 'aporta'
  if (anio > e.anio) return 'anuncio'
  if (ahora <= LIMITE_REGULARIZACION) return 'regulariza'
  if (ahora < INICIO_ENTREGA) return 'espera'
  if (ahora <= FIN_ENTREGA) return 'entrega'
  return 'terminada'
}

/** El servidor aún no tiene la regla del año: no es un error de la persona. */
export const sinCampania = (mensaje: string) => mensaje.startsWith('No hay regla del Presente')
/** Explica qué pasa en lugar de mostrar el mensaje técnico. */
export const avisoDeCampania = (mensaje: string) => (sinCampania(mensaje)
  ? 'La consulta de este año todavía no está abierta: la Junta Directiva está por aprobar la nueva campaña. Si necesitas revisar tus aportes, escríbenos por WhatsApp.'
  : mensaje)

/** Días que faltan para un instante (el último tramo cuenta como un día). */
export const diasHasta = (hasta: number, ahora: number) => Math.max(0, Math.ceil((hasta - ahora) / 864e5))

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
