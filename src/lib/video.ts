// Videos de comunicados: solo YouTube o TikTok. El backend guarda el enlace en forma canónica
// (https://www.youtube.com/watch?v=ID o https://www.tiktok.com/@usuario/video/ID); aquí se arma el reproductor.

export type Video =
  | { tipo: 'youtube'; id: string; embed: string; miniatura: string; ver: string; vertical: boolean }
  | { tipo: 'tiktok'; id: string; embed: string; miniatura: null; ver: string; vertical: true }

export const NOMBRE_RED: Record<Video['tipo'], string> = { youtube: 'YouTube', tiktok: 'TikTok' }

const YOUTUBE = /^https?:\/\/(?:www\.|m\.|music\.)?(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|live\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{11})(?:[?&#/].*)?$/
const TIKTOK = /^https?:\/\/(?:www\.|m\.)?tiktok\.com\/@([A-Za-z0-9._]{1,40})\/video\/(\d{8,25})(?:[?#/].*)?$/
const TIKTOK_CORTO = /^https?:\/\/(?:vm|vt)\.tiktok\.com\//

/** Reconoce un enlace de YouTube o TikTok (canónico o como lo copió el usuario). */
export function leerVideo(url: string | null | undefined): Video | null {
  const u = url?.trim()
  if (!u) return null
  const y = YOUTUBE.exec(u)
  if (y) {
    const id = y[1]
    return { tipo: 'youtube', id, embed: `https://www.youtube-nocookie.com/embed/${id}?rel=0`, miniatura: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`, ver: `https://www.youtube.com/watch?v=${id}`, vertical: u.includes('/shorts/') }
  }
  const t = TIKTOK.exec(u)
  if (t) {
    const id = t[2]
    return { tipo: 'tiktok', id, embed: `https://www.tiktok.com/player/v1/${id}?rel=0`, miniatura: null, ver: `https://www.tiktok.com/@${t[1]}/video/${id}`, vertical: true }
  }
  return null
}

/**
 * Dirección del reproductor al ponerlo en marcha. silencio: los navegadores solo permiten que un video arranque solo
 * si empieza sin sonido; la persona lo activa con el botón de volumen del reproductor.
 */
export function urlReproductor(video: Video, silencio: boolean): string {
  if (video.tipo === 'youtube') return `${video.embed}&autoplay=1&playsinline=1${silencio ? '&mute=1' : ''}`
  // player/v1 es el reproductor vigente de TikTok. No se usa muted=1: dejaría el volumen bloqueado en cero
  return `${video.embed}&autoplay=1`
}

/** Mensaje para el panel mientras se escribe el enlace (null si está bien o vacío). */
export function problemaDeVideo(url: string): string | null {
  const u = url.trim()
  if (!u || leerVideo(u)) return null
  if (TIKTOK_CORTO.test(u)) return 'Es un enlace corto de TikTok: ábrelo en el navegador y copia el enlace completo (tiktok.com/@usuario/video/…).'
  return 'Pega un enlace de YouTube (youtube.com o youtu.be) o de TikTok (tiktok.com/@usuario/video/…).'
}

export const tamanoLegible = (bytes: number) =>
  bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`
