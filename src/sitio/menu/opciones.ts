// Opciones del menú «Nosotros» (cabecera de escritorio y menú del celular).
// «a» puede ser una ruta con ancla (/nosotros#equipo) o un ancla de la portada (/#contacto).

export type OpcionNosotros = { a: string; texto: string; detalle: string; icono: keyof typeof ICONOS }

export const GRUPOS_NOSOTROS: { titulo: string; opciones: OpcionNosotros[] }[] = [
  {
    titulo: 'Quiénes somos',
    opciones: [
      { a: '/nosotros', texto: 'Conócenos', detalle: 'Quiénes somos y a quiénes representamos', icono: 'gente' },
      { a: '/nosotros#historia-origen', texto: 'Nuestra historia', detalle: 'Cómo nació el sindicato: el origen', icono: 'reloj' },
      { a: '/nosotros#historia-mision', texto: 'Misión y visión', detalle: 'Lo que hacemos y hacia dónde vamos', icono: 'ojo' },
    ],
  },
  {
    titulo: 'Organización',
    opciones: [
      { a: '/nosotros#equipo', texto: 'Junta Directiva', detalle: 'Nuestro equipo y la constancia ROSSP', icono: 'insignia' },
      { a: '/nosotros#convenios', texto: 'Confederaciones y convenios', detalle: 'Con quiénes trabajamos', icono: 'mano' },
      { a: '/#contacto', texto: 'Contáctanos', detalle: 'Local, teléfonos y correo', icono: 'pin' },
    ],
  },
  {
    titulo: 'Comunidad',
    opciones: [
      { a: '/comunidad', texto: 'Zona de comunidad', detalle: 'Vive las canciones del sindicato', icono: 'nota' },
    ],
  },
]

/** Trazos de los íconos (24×24, stroke). */
export const ICONOS = {
  gente: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75',
  reloj: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M12 7v5l3 2',
  ojo: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6',
  insignia: 'M12 14a6 6 0 1 0 0-12 6 6 0 0 0 0 12M15.5 13 17 22l-5-3-5 3 1.5-9',
  mano: 'm11 17 2 2a1 1 0 1 0 3-3m-2-2 2.5 2.5a1 1 0 1 0 3-3l-3.9-3.9a3 3 0 0 0-4.2 0l-.9.9a1 1 0 1 1-3-3l2.8-2.8a5 5 0 0 1 6 .8L21 9M3 13l6 6M3 7h3l3 3',
  pin: 'M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12zM12 12.6a2.6 2.6 0 1 0 0-5.2 2.6 2.6 0 0 0 0 5.2',
  nota: 'M9 18V5l12-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM21 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
} as const

