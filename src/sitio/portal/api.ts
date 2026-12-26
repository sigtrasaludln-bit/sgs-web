/*
 * Portal del afiliado: ingreso con documento + código enviado al correo.
 * La sesión va en una cookie HttpOnly que pone el servidor (el navegador la envía sola; JavaScript no la ve).
 * Las peticiones de escritura llevan «X-Portal: 1» (protección extra contra peticiones de otros sitios).
 */
import { api } from '../../lib/api'
import type { MesConsulta } from '../publico'

const PORTAL = { 'X-Portal': '1' }

export type Solicitud = { desafio: string; minutos: number; reenviarEnSegundos: number }

export type PresentePortal = {
  anio: number; mesInicio: number; mesFin: number; estado: 'ACREDITA' | 'DEBE' | 'NO_RECIBE'; deuda: number
  meses: MesConsulta[]; entregado: boolean; entregadoEn: string | null; motivoNoRecibe?: string | null
}

export type Yo = {
  nombre: string; nombreCompleto: string; tipoDocumento: string; documento: string; establecimiento: string
  ocupacion: string | null; condicionLaboral: string; fechaAfiliacion: string; correo: string | null; celular: string | null
  presente: PresentePortal
}

// token: '' → nunca envía el token del panel de la directiva
export const solicitarCodigo = (documento: string) =>
  api<Solicitud>('/api/portal/acceso/solicitar', { method: 'POST', body: { documento }, token: '', headers: PORTAL })

export const verificarCodigo = (datos: { documento: string; desafio: string; codigo: string; recordar: boolean }) =>
  api<{ nombre: string }>('/api/portal/acceso/verificar', { method: 'POST', body: datos, token: '', headers: PORTAL })

export const misDatos = () => api<Yo>('/api/portal/yo', { token: '' })
export const salir = () => api<void>('/api/portal/salir', { method: 'POST', token: '', headers: PORTAL })
export const salirDeTodos = () => api<void>('/api/portal/salir-todas', { method: 'POST', token: '', headers: PORTAL })
