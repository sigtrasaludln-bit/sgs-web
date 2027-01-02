/*
 * Colores de Nombrado (DL 276) y CAS (DL 1057) en la sábana de aportes.
 * Cada usuario elige los suyos y se recuerdan en este navegador (clave por usuario).
 * No se ofrecen rojo ni amarillo: en la sábana ya significan «falta registro» y «2.3».
 */
export type RegimenSabana = 'DL 276' | 'DL 1057'
export type ColoresRegimen = Record<RegimenSabana, string>

export const COLORES_REGIMEN: { nombre: string; hex: string }[] = [
  { nombre: 'Azul', hex: '#0284C7' },
  { nombre: 'Verde', hex: '#65A30D' },
  { nombre: 'Turquesa', hex: '#0D9488' },
  { nombre: 'Naranja', hex: '#EA580C' },
  { nombre: 'Morado', hex: '#7C3AED' },
  { nombre: 'Rosa', hex: '#DB2777' },
  { nombre: 'Índigo', hex: '#4F46E5' },
  { nombre: 'Marrón', hex: '#92400E' },
]

export const COLORES_REGIMEN_DEFECTO: ColoresRegimen = { 'DL 276': '#0284C7', 'DL 1057': '#65A30D' }

const clave = (usuario: string) => `sgs.sabana.regimen.${usuario.trim().toLowerCase()}`
const valido = (hex: unknown): hex is string => typeof hex === 'string' && COLORES_REGIMEN.some((c) => c.hex === hex)

export function leerColoresRegimen(usuario: string): ColoresRegimen {
  try {
    const v = JSON.parse(localStorage.getItem(clave(usuario)) ?? 'null') as Partial<ColoresRegimen> | null
    const n = valido(v?.['DL 276']) ? v['DL 276'] : COLORES_REGIMEN_DEFECTO['DL 276']
    const c = valido(v?.['DL 1057']) ? v['DL 1057'] : COLORES_REGIMEN_DEFECTO['DL 1057']
    return n === c ? COLORES_REGIMEN_DEFECTO : { 'DL 276': n, 'DL 1057': c }
  } catch {
    return COLORES_REGIMEN_DEFECTO
  }
}

export function guardarColoresRegimen(usuario: string, colores: ColoresRegimen) {
  try { localStorage.setItem(clave(usuario), JSON.stringify(colores)) } catch { /* sin almacenamiento */ }
}
