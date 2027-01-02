/*
 * Agenda sindical: tipos de evento, visibilidad y llamadas a la API.
 * Quién ve qué lo decide el servidor según la sesión (la web nunca recibe lo que no le toca):
 *   PUB = todo el público · AFI = afiliados con sesión en «Mi cuenta» · DIR = solo la Junta Directiva (panel).
 * Cumpleaños: saludo en grupo a los cumpleañeros del mes, sin nombres ni fechas de nacimiento (Ley 29733).
 */
import { api } from '../../lib/api'

export type TipoEvento = 'AFI' | 'REU' | 'ALM' | 'CAP' | 'CUM' | 'ASA'
export type Visibilidad = 'PUB' | 'AFI' | 'DIR'

export type EventoAgenda = {
  id: number; fecha: string; hora: string | null; lugar: string | null; titulo: string; descripcion: string | null
  tipo: TipoEvento; visibilidad: Visibilidad
}
export type EventoPanel = EventoAgenda & { actualizadoEn: string }
/** reservados: eventos para afiliados de ese mes que esta sesión no ve (solo en la vista pública). */
export type AgendaMes = { mes: string; hoy: string; rol: Visibilidad; eventos: EventoAgenda[]; reservados: number }
export type Proximos = { hoy: string; eventos: EventoAgenda[]; reservados: number }

export const TIPOS: Record<TipoEvento, { nombre: string; color: string; c2: string; icono: string }> = {
  AFI: { nombre: 'Afiliación', color: '#0B4DA2', c2: '#1D7AD6', icono: '<circle cx="8" cy="6.5" r="3"/><path d="M2.5 17c.6-3 2.8-4.6 5.5-4.6s4.9 1.6 5.5 4.6"/><path d="M15.5 6v5M13 8.5h5"/>' },
  REU: { nombre: 'Reunión', color: '#1D7AD6', c2: '#5AA2EA', icono: '<path d="M3 5.5A2.5 2.5 0 0 1 5.5 3h9A2.5 2.5 0 0 1 17 5.5v5a2.5 2.5 0 0 1-2.5 2.5H9l-4 3.5V13h.5A2.5 2.5 0 0 1 3 10.5z"/><path d="M7 7.5h6M7 10h4"/>' },
  ALM: { nombre: 'Almuerzo', color: '#0E9F6E', c2: '#34C38F', icono: '<path d="M5 2.5v6a2 2 0 0 0 2 2v7M3 2.5V7a2 2 0 0 0 2 2M9 2.5V7a2 2 0 0 1-2 2"/><path d="M14.5 17.5V2.5c-2 1-3 3.2-3 6v3.5h3"/>' },
  CAP: { nombre: 'Capacitación', color: '#6D5BD0', c2: '#9B8CF0', icono: '<path d="M2 8l8-4 8 4-8 4-8-4z"/><path d="M5 9.5V14c0 1.2 2.2 2.5 5 2.5s5-1.3 5-2.5V9.5"/><path d="M18 8v5"/>' },
  CUM: { nombre: 'Cumpleaños', color: '#DB2777', c2: '#F472B6', icono: '<path d="M3 17.5h14M4 17.5v-5.5a1.5 1.5 0 0 1 1.5-1.5h9a1.5 1.5 0 0 1 1.5 1.5v5.5"/><path d="M4 13.5c1.3 1 2.7 1 4 0s2.7-1 4 0 2.7 1 4 0"/><path d="M7 10.5V8M10 10.5V8M13 10.5V8"/><path d="M7 5.5c-.6-.7 0-1.6 0-2.5.6.6 1 1.5 0 2.5zM10 5.5c-.6-.7 0-1.6 0-2.5.6.6 1 1.5 0 2.5zM13 5.5c-.6-.7 0-1.6 0-2.5.6.6 1 1.5 0 2.5z"/>' },
  ASA: { nombre: 'Asamblea', color: '#C2410C', c2: '#F97316', icono: '<path d="M3 8.5v3a1 1 0 0 0 1 1h2l6 4V3.5l-6 4H4a1 1 0 0 0-1 1z"/><path d="M15 7.5a3.5 3.5 0 0 1 0 5M6.5 12.5l1 4.5"/>' },
}

export const VISIBILIDAD: Record<Visibilidad, { nombre: string; detalle: string; icono: string }> = {
  PUB: { nombre: 'Público', detalle: 'Lo ve cualquier persona en la web', icono: '<circle cx="6" cy="6" r="4.5"/><path d="M1.5 6h9"/>' },
  AFI: { nombre: 'Afiliados', detalle: 'Solo afiliados con sesión en «Mi cuenta»', icono: '<rect x="2.5" y="5.5" width="7" height="5" rx="1"/><path d="M4 5.5V4a2 2 0 0 1 4 0v1.5"/>' },
  DIR: { nombre: 'Solo directiva', detalle: 'Solo se ve aquí, en el panel', icono: '<path d="M6 1l4 1.6v2.8c0 2.4-1.6 4.2-4 5.1-2.4-.9-4-2.7-4-5.1V2.6z"/>' },
}

export const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
export const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']
const mayus = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** «2027-01» ± n meses. */
export function moverMes(mes: string, n: number): string {
  const [a, m] = mes.split('-').map(Number)
  const d = new Date(a, m - 1 + n, 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}
/** El mes actual en Lima («2027-01»). */
export function mesActual(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima', year: 'numeric', month: '2-digit' }).format(new Date()).slice(0, 7)
}
export const nombreMes = (mes: string) => mayus(MESES[Number(mes.slice(5, 7)) - 1])
/** Fecha «2027-01-08» como fecha local (sin desfase de zona horaria). */
export const fechaDe = (iso: string) => { const [a, m, d] = iso.split('-').map(Number); return new Date(a, m - 1, d) }
export const diasEntre = (desde: string, hasta: string) => Math.round((fechaDe(hasta).getTime() - fechaDe(desde).getTime()) / 864e5)

/** «14:30» → «2:30 p. m.»; sin hora: «Por confirmar». */
export function horaLegible(h: string | null): string {
  if (!h) return 'Por confirmar'
  const [H, M] = h.split(':').map(Number)
  return `${H % 12 || 12}:${String(M).padStart(2, '0')} ${H < 12 ? 'a. m.' : 'p. m.'}`
}

/** Archivo .ics para «Agregar a mi calendario» (hora de Lima; sin hora: todo el día). */
export function enlaceCalendario(e: EventoAgenda): string {
  const f = e.fecha.replaceAll('-', '')
  const esc = (s: string) => s.replace(/[\\,;]/g, (c) => `\\${c}`).replace(/\n/g, '\\n')
  let tiempo: string[]
  if (e.hora) {
    const [H, M] = e.hora.split(':').map(Number)
    const p = (n: number) => String(n).padStart(2, '0')
    tiempo = [`DTSTART;TZID=America/Lima:${f}T${p(H)}${p(M)}00`, `DTEND;TZID=America/Lima:${f}T${p(Math.min(H + 2, 23))}${p(M)}00`]
  } else {
    const sig = fechaDe(e.fecha); sig.setDate(sig.getDate() + 1)
    tiempo = [`DTSTART;VALUE=DATE:${f}`, `DTEND;VALUE=DATE:${sig.getFullYear()}${String(sig.getMonth() + 1).padStart(2, '0')}${String(sig.getDate()).padStart(2, '0')}`]
  }
  const txt = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//SIGTRASALUD Lima Norte//Agenda//ES', 'BEGIN:VEVENT', `UID:agenda-${e.id}@sigtrasalud`,
    ...tiempo, `SUMMARY:${esc(e.titulo)}`, ...(e.lugar ? [`LOCATION:${esc(e.lugar)}`] : []), ...(e.descripcion ? [`DESCRIPTION:${esc(e.descripcion)}`] : []),
    'END:VEVENT', 'END:VCALENDAR'].join('\r\n')
  return 'data:text/calendar;charset=utf-8,' + encodeURIComponent(txt)
}

/** Texto para compartir por WhatsApp (sin número: la persona elige a quién). */
export function enlaceWhatsApp(e: EventoAgenda): string {
  const f = fechaDe(e.fecha)
  const partes = [e.titulo, `${DIAS[f.getDay()]} ${f.getDate()} de ${MESES[f.getMonth()]}${e.hora ? `, ${horaLegible(e.hora)}` : ''}`, e.lugar].filter(Boolean)
  return 'https://wa.me/?text=' + encodeURIComponent(`${partes.join(' · ')}. SIGTRASALUD Lima Norte`)
}

export const nombreArchivo = (e: EventoAgenda) => `${e.titulo.replace(/[^\wÀ-ÿ]+/g, '-').replace(/^-|-$/g, '')}.ics`

// token: '' → la web pública nunca envía el token del panel
export const agendaSegunSesion = (mes: string) => api<AgendaMes>(`/api/portal/agenda?mes=${mes}`, { token: '' })
export const proximosEventos = () => api<Proximos>('/api/publico/agenda/proximos', { token: '' })
// Panel
export const agendaPanel = (mes: string) => api<EventoPanel[]>(`/api/agenda?mes=${mes}`)

/** Hoy en Lima («2027-01-01»). */
export function hoyLima(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())
}
