/** Formatos de imagen de cada módulo: forma, proporción, tamaño final y calidad JPEG. */
export type FormatoImagen = {
  forma: 'circulo' | 'rect'
  /** ancho / alto */
  aspecto: number
  ancho: number
  alto: number
  /** 0 a 1 */
  calidad: number
}

/** Foto de perfil de usuarios (y de la directiva en la web): círculo 1:1, 400 × 400, JPEG 90 %. */
export const FORMATO_FOTO_USUARIO: FormatoImagen = { forma: 'circulo', aspecto: 1, ancho: 400, alto: 400, calidad: 0.9 }

/** Imagen de portada de comunicados: 16:9, 1200 × 675, JPEG 85 %. */
export const FORMATO_PORTADA_COMUNICADO: FormatoImagen = { forma: 'rect', aspecto: 16 / 9, ancho: 1200, alto: 675, calidad: 0.85 }

/** Lo que se acepta al elegir la foto original (antes de recortarla). */
export const TIPOS_ORIGEN = ['image/jpeg', 'image/png', 'image/webp']
export const MAX_ORIGEN = 5 * 1024 * 1024

export function pesoLegible(bytes: number): string {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

/** Foto de fondo de las tarjetas de «¿Por qué afiliarme?»: 16:9, 1200 × 675, JPEG 85 %. */
export const FORMATO_FONDO_BENEFICIO: FormatoImagen = { forma: 'rect', aspecto: 16 / 9, ancho: 1200, alto: 675, calidad: 0.85 }

/** Foto de cada integrante en «Nuestro equipo» (/nosotros): vertical 4:5, 480 × 600, JPEG 85 %. */
export const FORMATO_FOTO_EQUIPO: FormatoImagen = { forma: 'rect', aspecto: 4 / 5, ancho: 480, alto: 600, calidad: 0.85 }
