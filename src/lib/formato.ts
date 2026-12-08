export const MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Set', 'Oct', 'Nov', 'Dic']
export const MESES_LARGOS = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Setiembre', 'Octubre', 'Noviembre', 'Diciembre',
]

const soles = new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN', minimumFractionDigits: 2 })

export function enSoles(valor: number | null | undefined): string {
  return soles.format(Number(valor ?? 0))
}

/** "2026-12-01" -> "01/12/2026" sin cambiar de zona horaria. */
export function fecha(iso: string | null | undefined): string {
  if (!iso) return '—'
  const [a, m, d] = iso.slice(0, 10).split('-')
  return `${d}/${m}/${a}`
}

export function fechaHora(iso: string | null | undefined): string {
  if (!iso) return '—'
  return new Date(iso).toLocaleString('es-PE', { timeZone: 'America/Lima', dateStyle: 'short', timeStyle: 'short' })
}

/** Fecha de hoy en Lima, en formato yyyy-mm-dd. */
export function hoyLima(): string {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'America/Lima' })
}

export function anioActual(): number {
  return Number(hoyLima().slice(0, 4))
}

/** "DNI 40001002" o "CE 004698692". Sin tipo, se deduce por la cantidad de dígitos. */
export function documento(numero: string, tipo?: string | null): string {
  return `${tipo ?? (numero.length === 8 ? 'DNI' : 'CE')} ${numero}`
}

export const CARGOS: Record<string, string> = {
  SG: 'Secretaría General',
  SSG: 'Sub Secretaría General',
  SE: 'Secretaría de Economía',
  SO: 'Secretaría de Organización',
  SD: 'Secretaría de Defensa',
  SSD: 'Sub Secretaría de Defensa',
  SAA: 'Secretaría de Actas y Archivo',
  SCD: 'Secretaría de Control y Disciplina',
  SMDH: 'Secretaría de la Mujer, DD.HH. y Asistencia Laboral',
}
