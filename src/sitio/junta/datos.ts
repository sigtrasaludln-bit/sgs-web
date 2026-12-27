/*
 * Junta Directiva y constancia ROSSP (se editan en el panel: Web: Junta Directiva).
 * La página pública la muestra en un popup desde la tarjeta del ROSSP en «Documentos institucionales»,
 * y se abre sola con el enlace …/#constancia-rossp.
 */
import { useQuery } from '@tanstack/react-query'
import { api } from '../../lib/api'

/** foto (ruta), profesion y whatsapp: solo lo que la persona autorizó publicar en «Nuestro equipo». */
export type CargoJunta = { cargo: string; nombre: string | null; foto?: string | null; profesion?: string | null; whatsapp?: string | null }

/** Lo que responde GET /api/publico/junta. Fechas «2028-02-22». */
export type JuntaPublica = {
  rossp: string; expediente: string | null; resolucion: string | null; periodo: string
  vigenciaDesde: string | null; vigenciaHasta: string | null; vigente: boolean
  cargos: CargoJunta[]; actualizadoEn: string
}

export const ANCLA_CONSTANCIA = 'constancia-rossp'

export const juntaPublica = async () => (await api<JuntaPublica | undefined>('/api/publico/junta', { token: '' })) ?? null

export function useJunta() {
  return useQuery({ queryKey: ['publico-junta'], queryFn: juntaPublica, staleTime: 5 * 60_000 })
}

/** «MARIA ELENA CCACCYA» → «Maria Elena Ccaccya». */
export const nombrePropio = (s: string) => s.toLocaleLowerCase('es').replace(/(^|[\s-])(\p{L})/gu, (_, a: string, b: string) => a + b.toLocaleUpperCase('es'))

/** Iniciales del primer nombre y del apellido paterno (con dos nombres y dos apellidos, el penúltimo). */
export function iniciales(nombre: string | null): string {
  const p = (nombre ?? '').trim().split(/\s+/).filter(Boolean)
  if (!p.length) return '—'
  const apellido = p.length >= 4 ? p[p.length - 2] : p.length >= 2 ? p[1] : ''
  return (p[0][0] + (apellido[0] ?? '')).toLocaleUpperCase('es')
}

/** «2028-02-22» → «22 de febrero de 2028». */
export function fechaJunta(iso: string | null): string {
  if (!iso) return ''
  const [a, m, d] = iso.split('-').map(Number)
  return new Date(Date.UTC(a, m - 1, d, 12)).toLocaleDateString('es-PE', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
}

/** Porcentaje del periodo ya transcurrido y meses que faltan (null si faltan las fechas). */
export function avanceVigencia(desde: string | null, hasta: string | null, ahora: number) {
  if (!hasta) return null
  const fin = Date.parse(`${hasta}T23:59:59-05:00`)
  const meses = Math.max(0, Math.round((fin - ahora) / (30.44 * 86_400_000)))
  if (!desde) return { avance: null, meses }
  const ini = Date.parse(`${desde}T00:00:00-05:00`)
  return { avance: Math.min(100, Math.max(0, ((ahora - ini) / (fin - ini)) * 100)), meses }
}
