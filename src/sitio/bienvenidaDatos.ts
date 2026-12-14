/**
 * Entrada de la portada (ms): el logo es la pantalla de carga; luego se apaga hacia el negro
 * (SIGTRASALUD es lo último que queda) y aparece la página con los menús.
 */
export const CARGA_BIENVENIDA = 2400
export const NEGRO_BIENVENIDA = 900
export const SALIDA_BIENVENIDA = 900
const CLAVE = 'sgs.bienvenida-vista'

/** Se muestra una vez por visita (pestaña), y nunca con «reducir movimiento». */
export function debeMostrarBienvenida(quieto: boolean) {
  if (quieto) return false
  try {
    return sessionStorage.getItem(CLAVE) !== '1'
  } catch {
    return false
  }
}

export function marcarBienvenidaVista() {
  try {
    sessionStorage.setItem(CLAVE, '1')
  } catch {
    /* sin almacenamiento: se mostrará otra vez */
  }
}
