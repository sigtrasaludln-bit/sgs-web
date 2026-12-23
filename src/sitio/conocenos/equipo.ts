import { SITIO } from '../contenido'

/*
 * Datos extra de cada integrante para «Nuestro equipo» (/nosotros). Los nombres y cargos salen de la Junta
 * Directiva (base de datos, se editan en el panel); aquí se completa lo que la base todavía no guarda.
 * La clave es el cargo tal como figura en la Junta (mayúsculas y tildes no importan).
 * - foto: archivo en public/nosotros/equipo/ (vertical 4:5, p. ej. 480×600, .webp). Sin foto se ven las iniciales.
 * - profesion: una línea, p. ej. «Licenciada en Enfermería». Si está vacía no se muestra.
 * - whatsapp: 9 cifras. Solo si la persona aceptó publicarlo.
 */
export type ExtraIntegrante = { foto?: string; profesion?: string; whatsapp?: string }

const tel = (cargo: string) => SITIO.contacto.telefonos.find((t) => t.cargo === cargo)?.numero

export const EXTRA_EQUIPO: Record<string, ExtraIntegrante> = {
  'secretaría general': { whatsapp: tel('Sec. General') },
  'sub secretaría general': {},
  'secretaría de organización': { whatsapp: tel('Sec. de Organización') },
  'secretaría de defensa': { whatsapp: tel('Sec. de Defensa') },
}

const clave = (cargo: string) => cargo.trim().toLowerCase().replace(/\s+/g, ' ')
export const extraDe = (cargo: string): ExtraIntegrante => EXTRA_EQUIPO[clave(cargo)] ?? {}

/** Responsable del diseño y desarrollo de la web: va al final de «Nuestro equipo». */
export const DISENO_WEB = {
  etiqueta: 'Diseño y desarrollo web',
  nombre: 'Eduardo Rodriguez Cervantes',
  profesion: 'Estudiante de Ingeniería de Sistemas Computacionales',
  foto: '/nosotros/equipo/eduardo-rodriguez.webp',
  whatsapp: '997788190',
}
