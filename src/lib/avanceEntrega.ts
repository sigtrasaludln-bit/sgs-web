/** Cálculo del avance de la entrega del Presente Navideño (panel: Presente e Inicio). */
import type { Presente as FilaPresente } from './tipos'

export type GrupoEntrega = { nombre: string; entregados: number; total: number }

export const porcentaje = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0)
/** Fecha AAAA-MM-DD en hora de Lima. */
export const diaLima = (iso: string) => new Date(iso).toLocaleDateString('en-CA', { timeZone: 'America/Lima' })

/**
 * Cuentan los que acreditan y los que ya recibieron (por si alguno cambió de estado después).
 * dias: entregas de los últimos `cantidadDias` días hasta `hoy` (AAAA-MM-DD, en Lima).
 */
export function calcularAvance(filas: FilaPresente[], hoy: string, cantidadDias = 7) {
  const elegibles = filas.filter((f) => f.estado === 'ACREDITA' || f.entrega)
  const mapa = new Map<string, GrupoEntrega>()
  const porDia = new Map<string, number>()
  for (const f of elegibles) {
    const g = mapa.get(f.establecimiento) ?? { nombre: f.establecimiento, entregados: 0, total: 0 }
    g.total++
    if (f.entrega) {
      g.entregados++
      const d = diaLima(f.entrega.fecha)
      porDia.set(d, (porDia.get(d) ?? 0) + 1)
    }
    mapa.set(f.establecimiento, g)
  }
  const dias = Array.from({ length: cantidadDias }, (_, i) => {
    const d = new Date(`${hoy}T12:00:00`)
    d.setDate(d.getDate() - (cantidadDias - 1 - i))
    const clave = d.toLocaleDateString('en-CA')
    return { clave, etiqueta: d.toLocaleDateString('es-PE', { weekday: 'short', day: 'numeric' }), n: porDia.get(clave) ?? 0 }
  })
  const grupos = [...mapa.values()]
  const entregados = elegibles.filter((f) => f.entrega).length
  return {
    entregados, total: elegibles.length, grupos, dias, hoy: porDia.get(hoy) ?? 0,
    completos: grupos.filter((g) => g.entregados === g.total).length,
    /** Los más atrasados primero (menor %; a igual %, más pendientes). */
    atrasados: [...grupos].filter((g) => g.entregados < g.total)
      .sort((a, b) => porcentaje(a.entregados, a.total) - porcentaje(b.entregados, b.total) || (b.total - b.entregados) - (a.total - a.entregados)),
  }
}
