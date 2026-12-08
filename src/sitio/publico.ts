import { api } from '../lib/api'

export type ComunicadoPublico = { id: number; titulo: string; resumen: string | null; contenido: string; fijado: boolean; publicadoEn: string }
export type DocumentoPublico = { id: number; tipo: string; numero: string | null; titulo: string; fechaDocumento: string; descripcion: string | null; tieneArchivo: boolean }

// Peticiones sin token: la página pública no usa la sesión.
export const comunicadosPublicos = () => api<ComunicadoPublico[]>('/api/publico/comunicados', { token: '' })
export const comunicadoPublico = (id: string) => api<ComunicadoPublico>(`/api/publico/comunicados/${id}`, { token: '' })
export const documentosPublicos = () => api<DocumentoPublico[]>('/api/publico/documentos', { token: '' })

export const TIPOS_DOC: Record<string, string> = { ACTA: 'Acta', RESOLUCION: 'Resolución', CONVENIO: 'Convenio', OFICIO: 'Oficio', INFORME: 'Informe', OTRO: 'Documento' }

export function fechaLarga(iso: string): string {
  const d = iso.length === 10 ? new Date(`${iso}T12:00:00`) : new Date(iso)
  return d.toLocaleDateString('es-PE', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Lima' })
}
