import type { ArteDocumento } from './artesDocumentos'
import { api } from '../lib/api'
import type { BeneficioApi } from './beneficios/datos'

export type ComunicadoPublico = {
  id: number; titulo: string; resumen: string | null; contenido: string; fijado: boolean; publicadoEn: string
  /** Secretaría que lo emite (código y nombre) */
  emisorCargo: string | null; emisor: string | null
  tieneImagen: boolean; tieneFotoEmisor: boolean
  /** Enlace de YouTube o TikTok (opcional) y PDF adjunto (opcional) */
  videoUrl?: string | null; pdf?: { nombre: string; tamanio: number } | null
  /** Con imagen y video: qué se ve primero (VIDEO: además se reproduce en la tarjeta de la portada) */
  destacar?: 'IMAGEN' | 'VIDEO'
}
export const imagenDeComunicado = (c: ComunicadoPublico) => (c.tieneImagen ? `/api/publico/comunicados/${c.id}/imagen` : null)
export const pdfDeComunicado = (c: ComunicadoPublico) => (c.pdf ? `/api/publico/comunicados/${c.id}/pdf` : null)
export const fotoDeEmisor = (c: ComunicadoPublico) => (c.tieneFotoEmisor && c.emisorCargo ? `/api/publico/fotos/${c.emisorCargo}` : null)
export type DocumentoPublico = { id: number; tipo: string; numero: string | null; titulo: string; fechaDocumento: string; descripcion: string | null; tieneArchivo: boolean }

// Peticiones sin token: la página pública no usa la sesión.
export const comunicadosPublicos = () => api<ComunicadoPublico[]>('/api/publico/comunicados', { token: '' })
export const comunicadoPublico = (id: string) => api<ComunicadoPublico>(`/api/publico/comunicados/${id}`, { token: '' })
export const documentosPublicos = () => api<DocumentoPublico[]>('/api/publico/documentos', { token: '' })

/** Tarjeta de «Documentos institucionales» (se edita en el panel: Web: Documentos institucionales). */
export type TarjetaDocumento = {
  id?: number; etiqueta: string; titulo: string; texto: string; boton: string; arte: ArteDocumento
  numero: string | null; copiar: string | null; documentoId: number | null; activo: boolean
  /** false: la tarjeta no muestra el botón del documento (ni «próximamente»). Sin dato: se muestra */
  mostrarBoton?: boolean
}
export const tarjetasDocumentos = () => api<TarjetaDocumento[]>('/api/publico/documentos-institucionales', { token: '' })

/** regimen: DL 276 = nombrado, DL 1057 = CAS */
export type ConsultaRequest = { documento: string; regimen: 'DL 276' | 'DL 1057'; celular4: string }
export type MesConsulta = { mes: number; situacion: 'CUMPLIDO' | 'EXONERADO' | 'PENDIENTE' | 'SIN_REGISTRO'; monto: number }
export type ConsultaResponse = {
  nombre: string; establecimiento: string; anio: number; mesInicio: number; mesFin: number
  estado: 'ACREDITA' | 'DEBE' | 'NO_RECIBE'; deuda: number; meses: MesConsulta[]; entregado: boolean; entregadoEn: string | null
  /** Solo con NO_RECIBE: el motivo en una frase */
  motivoNoRecibe?: string | null
}
export const consultarAfiliado = (datos: ConsultaRequest) =>
  api<ConsultaResponse>('/api/publico/consulta', { method: 'POST', body: datos, token: '' })

export const TIPOS_DOC: Record<string, string> = { ACTA: 'Acta', RESOLUCION: 'Resolución sindical', CONVENIO: 'Convenio', OFICIO: 'Oficio', OFICIO_CIRCULAR: 'Oficio circular', INFORME: 'Informe', OTRO: 'Documento' }

export function fechaLarga(iso: string): string {
  const d = iso.length === 10 ? new Date(`${iso}T12:00:00`) : new Date(iso)
  return d.toLocaleDateString('es-PE', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Lima' })
}

/** Cifras públicas (solo totales, sin datos personales). */
export const estadisticasPublicas = () => api<{ afiliadosActivos: number }>('/api/publico/estadisticas', { token: '' })

/** Tarjetas visibles de «¿Por qué afiliarme?» (se editan en el panel). */
export const beneficiosPublicos = () => api<BeneficioApi[]>('/api/publico/beneficios', { token: '' })

/** Nombres de los establecimientos activos (para «¿Puedo afiliarme?»). */
export const establecimientosPublicos = () => api<string[]>('/api/publico/establecimientos', { token: '' })
