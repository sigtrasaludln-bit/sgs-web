/** Duración total de la pantalla de bienvenida (ms): logo ~2.4 s + desvanecido 0.9 s. */
export const DURACION_BIENVENIDA = 3300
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
