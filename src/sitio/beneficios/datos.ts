/*
 * Tarjetas de «¿Por qué afiliarme?».
 * Los textos, la imagen y el video se editan en el panel (Panel → Web: ¿Por qué afiliarme?).
 * Si la API no responde, la portada usa los textos de contenido.ts (SITIO.afiliacion.beneficios).
 */
import { SITIO } from '../contenido'
import presente from './img/presente.svg'
import defensa from './img/defensa.svg'
import representacion from './img/representacion.svg'
import capacitacion from './img/capacitacion.svg'
import convenios from './img/convenios.svg'

export type VideoBeneficio = { tipo: 'mp4'; src: string } | { tipo: 'youtube'; id: string } | null

/** Lo que dibuja una tarjeta, venga de la API, de contenido.ts o del formulario del panel. */
export type TarjetaBeneficio = {
  clave: string
  icono: string
  titulo: string
  subtitulo: string | null
  encabezado: string
  texto: string
  etiquetas: string[]
  enlace: { texto: string; a: string } | null
  /** Enlace a un mapa (Google Maps, Waze u OpenStreetMap) y, si se quiere, el nombre del lugar. */
  ubicacion: { url: string; texto: string | null } | null
  nuevo: boolean
  abierta: boolean
  /** Foto de fondo subida; si no hay, se usa la ilustración del icono. */
  imagen: string | null
  video: VideoBeneficio
}

/** Lo que responde GET /api/publico/beneficios (y, con más campos, /api/beneficios). */
export type BeneficioApi = {
  id: number; clave: string; icono: string; nuevo: boolean; abiertaPorDefecto: boolean
  titulo: string; subtitulo: string | null; encabezado: string; texto: string; etiquetas: string[]
  enlaceTexto: string | null; enlaceUrl: string | null; videoYoutube: string | null
  ubicacionUrl: string | null; ubicacionTexto: string | null
  versionImagen: string | null; versionVideo: string | null
}

// Íconos de 24 × 24 (trazo). «heart-handshake» es de Lucide (lucide.dev, licencia ISC).
export const ICONOS_BENEFICIO: Record<string, string> = {
  presente: 'M3 13h18M12 9v12M12 9c-2-4-6-4-6-1s6 1 6 1zm0 0c2-4 6-4 6-1s-6 1-6 1zM3 9h18v12H3z',
  defensa: 'M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6zm-3 9 2 2 4-4',
  representacion: 'M5 8a3 3 0 1 0 6 0 3 3 0 1 0-6 0M13 8a3 3 0 1 0 6 0 3 3 0 1 0-6 0M2 20c0-3 3-5 6-5s6 2 6 5M14 15c3 0 6 2 6 5',
  capacitacion: 'M2 8l10-5 10 5-10 5zM6 10v5c3 2 9 2 12 0v-5',
  convenios: 'M19.414 14.414C21 12.828 22 11.5 22 9.5a5.5 5.5 0 0 0-9.591-3.676.6.6 0 0 1-.818.001A5.5 5.5 0 0 0 2 9.5c0 2.3 1.5 4 3 5.5l5.535 5.362a2 2 0 0 0 2.879.052 2.12 2.12 0 0 0-.004-3 2.124 2.124 0 1 0 3-3 2.124 2.124 0 0 0 3.004 0 2 2 0 0 0 0-2.828l-1.881-1.882a2.41 2.41 0 0 0-3.409 0l-1.71 1.71a2 2 0 0 1-2.828 0 2 2 0 0 1 0-2.828l2.823-2.762',
}

/** Ilustración de cada icono: fondo de la tarjeta mientras no se suba una foto. */
export const ILUSTRACIONES: Record<string, string> = { presente, defensa, representacion, capacitacion, convenios }

/** Una tarjeta pública de la API, con las direcciones de su imagen y su video. */
export function desdeApi(b: BeneficioApi): TarjetaBeneficio {
  const base = `/api/publico/beneficios/${b.id}`
  return {
    clave: b.clave, icono: b.icono, titulo: b.titulo, subtitulo: b.subtitulo, encabezado: b.encabezado, texto: b.texto,
    etiquetas: b.etiquetas, nuevo: b.nuevo, abierta: b.abiertaPorDefecto,
    enlace: b.enlaceTexto && b.enlaceUrl ? { texto: b.enlaceTexto, a: b.enlaceUrl } : null,
    ubicacion: b.ubicacionUrl && esEnlaceDeMapa(b.ubicacionUrl) ? { url: b.ubicacionUrl, texto: b.ubicacionTexto } : null,
    imagen: b.versionImagen ? `${base}/imagen?v=${b.versionImagen}` : null,
    video: b.versionVideo ? { tipo: 'mp4', src: `${base}/video?v=${b.versionVideo}` } : b.videoYoutube ? { tipo: 'youtube', id: b.videoYoutube } : null,
  }
}

/** Respaldo: los textos de contenido.ts (si la API no responde, la sección no queda vacía). */
export function desdeContenido(): TarjetaBeneficio[] {
  return SITIO.afiliacion.beneficios.map((b) => ({
    clave: b.icono, icono: b.icono, titulo: b.titulo, subtitulo: b.subtitulo, encabezado: b.encabezado, texto: b.texto,
    etiquetas: b.etiquetas ?? [], enlace: b.enlace ?? null, ubicacion: null, nuevo: !!b.nuevo, abierta: !!b.abierta, imagen: null, video: null,
  }))
}

/**
 * ¿Es un enlace de Google Maps (corto o largo), Waze u OpenStreetMap? Lo mismo que acepta el servidor.
 * Solo https: así el ícono de ubicación nunca abre otra cosa que un mapa.
 */
export function esEnlaceDeMapa(texto: string): boolean {
  const dominio = '(com|[a-z]{2}|com\\.[a-z]{2}|co\\.[a-z]{2})'
  return new RegExp(`^https://(maps\\.app\\.goo\\.gl/|goo\\.gl/maps/|(www\\.)?google\\.${dominio}/maps|maps\\.google\\.${dominio}/`
    + '|(www\\.)?waze\\.com/|(www\\.)?openstreetmap\\.org/|osm\\.org/)\\S*$').test(texto.trim())
}

/** El identificador de 11 caracteres de un enlace de YouTube (watch, youtu.be, shorts, embed), o null. */
export function idYoutube(texto: string): string | null {
  const t = texto.trim()
  if (/^[A-Za-z0-9_-]{11}$/.test(t)) return t
  const m = /(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#]*&)?v=|embed\/|shorts\/|live\/))([A-Za-z0-9_-]{11})/.exec(t)
  return m ? m[1] : null
}
