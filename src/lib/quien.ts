import type { Movimiento } from './tipos'

/** «Juan Pérez · Secretaría de Economía» (o lo que se sepa). */
export const quien = (nombre?: string | null, cargo?: string | null) => [nombre, cargo].filter(Boolean).join(' · ') || 'Cuenta no encontrada'

/** Quién registró el movimiento: «Tú» si fue la cuenta de la sesión. */
export const registro = (m: Movimiento) => (m.propio ? 'Tú' : quien(m.registradoPorNombre, m.registradoPorCargo))

/** Quién lo revisó (aprobó, observó o anuló), si ya se revisó. */
export const revision = (m: Movimiento) => (m.revisadoPor ? quien(m.revisadoPorNombre, m.revisadoPorCargo) : null)

/** Verbo de la revisión según el estado. */
export const verboRevision = (m: Movimiento) =>
  m.estado === 'APROBADO' ? 'Aprobó' : m.estado === 'OBSERVADO' ? 'Observó' : m.estado === 'ANULADO' ? 'Anuló' : 'Revisó'
