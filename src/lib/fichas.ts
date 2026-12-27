/** Ficha de cada integrante de la Junta en «Nuestro equipo» (V31): tipos y rutas de la API. */

/** Quién marcó la autorización de la persona y cuándo (por = null: se registró al pasar los datos al sistema). */
export type Autorizacion = { por: string | null; en: string }

/** Ficha de un integrante de la Junta en «Nuestro equipo» (V31). */
export type Ficha = {
  orden: number; cargo: string; nombre: string | null
  tieneFoto: boolean; fotoSha256: string | null; profesion: string | null; celular: string | null
  mostrarFoto: boolean; mostrarProfesion: boolean; mostrarWhatsapp: boolean
  profesionAutorizada: Autorizacion | null; whatsappAutorizado: Autorizacion | null
  usuarioId: number | null; usuarioNombre: string | null; actualizadoPor: string | null; actualizadoEn: string | null
}
export type Cuenta = { id: number; nombre: string; cargo: string }

/** Rutas de la API: las del panel (por cargo) o las de «Mi ficha». */
export const rutasPanel = (cargo: string) => ({
  datos: `/api/junta/fichas?cargo=${encodeURIComponent(cargo)}`,
  foto: `/api/junta/fichas/foto?cargo=${encodeURIComponent(cargo)}`,
})
export const RUTAS_MI_FICHA = { datos: '/api/mi-ficha', foto: '/api/mi-ficha/foto' }
