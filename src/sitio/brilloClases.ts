// Clases del botón con reflejo (Uiverse.io, mrhyddenn, licencia MIT); los estilos están en index.css.

/**
 * Tonos: `oro` borde dorado sobre fondo oscuro · `oscuro` borde celeste sobre fondo oscuro ·
 * `claro` borde azul sobre fondo claro (se adapta al modo noche) · `solido` relleno azul.
 */
export type TonoBrillo = 'oro' | 'oscuro' | 'claro' | 'solido'

/** Clases del botón con reflejo, para usarlas en un enlace que necesite atributos propios (target, rel…). */
export function claseBrillo(tono: TonoBrillo = 'oscuro', chico = false, extra = '') {
  const t = { oro: 'brl-principal', oscuro: '', claro: 'brl-claro', solido: 'brl-solido' }[tono]
  return ['brl-boton', t, chico && 'brl-chico', extra].filter(Boolean).join(' ')
}
