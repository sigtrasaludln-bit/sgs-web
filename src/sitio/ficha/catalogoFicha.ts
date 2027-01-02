/* Agrupación y nombres amables de los catálogos que se eligen en la ficha (ListaCatalogo). */

export const ORDEN_ESTABLECIMIENTOS = ['Centros de salud', 'Centros materno infantiles', 'Centros de salud mental comunitaria', 'Puestos de salud', 'Otros']
export const grupoEstablecimiento = (n: string) =>
  /^C\.?S\.?\s*M\.?I\b/.test(n) ? ORDEN_ESTABLECIMIENTOS[1]
    : /^C\.?S\.?\s*M\.?C\b/.test(n) ? ORDEN_ESTABLECIMIENTOS[2]
      : /^C\.?S\b/.test(n) ? ORDEN_ESTABLECIMIENTOS[0]
        : /^P\.?S\b/.test(n) ? ORDEN_ESTABLECIMIENTOS[3] : ORDEN_ESTABLECIMIENTOS[4]

export const ORDEN_OCUPACIONES = ['Médicos y odontólogos', 'Enfermería y obstetricia', 'Técnicos y auxiliares', 'Tecnólogos médicos', 'Otros profesionales', 'Administrativo y apoyo']
export const grupoOcupacion = (n: string) =>
  /^MEDIC|CIRUJANO|ODONTO/.test(n) ? ORDEN_OCUPACIONES[0]
    : /ENFERMER|OBSTETR/.test(n) && !/^TEC/.test(n) ? ORDEN_OCUPACIONES[1]
      : /^TM\b|TECNOLOG|FISIOTERAPEUTA/.test(n) ? ORDEN_OCUPACIONES[3]
        : /^TEC|TECNICO|AUXILIAR ASISTENCIAL/.test(n) ? ORDEN_OCUPACIONES[2]
          : /PSICOLOG|QUIMICO|SOCIAL|NUTRICION|BIOLOG/.test(n) ? ORDEN_OCUPACIONES[4] : ORDEN_OCUPACIONES[5]

const PALABRAS: Record<string, string> = {
  MEDICO: 'Médico', 'TEC.': 'Técnico', TECNICO: 'Técnico', TM: 'Tecnólogo médico en', QUIMICO: 'Químico', 'PSICOLOGO/A': 'Psicólogo/a',
  GINECOLOGO: 'ginecólogo', TRAUMATOLOGIA: 'traumatología', REHABILITACION: 'rehabilitación', FARMACEUTICO: 'farmacéutico',
  OPTOMETRIA: 'optometría', RADIOLOGIA: 'radiología', ENFERMERIA: 'enfermería',
}
/** «TEC. EN ENFERMERIA» → «Técnico en enfermería» (solo para mostrar). */
export const nombreOcupacion = (n: string) =>
  n.split(' ').map((w, i) => PALABRAS[w] ?? (i ? w.toLowerCase() : w.charAt(0) + w.slice(1).toLowerCase())).join(' ')

export const OCUPACIONES_FRECUENTES = ['MEDICO GENERAL', 'ENFERMERA/O', 'OBSTETRA', 'TEC. EN ENFERMERIA', 'ASISTENTE ADMINISTRATIVO']
