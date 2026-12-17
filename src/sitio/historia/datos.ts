/**
 * Textos de «Nuestra historia» (relato en 5 escenas con Zoom Scroll, al final de la portada).
 * Edítalos aquí sin tocar el diseño. Lo que va entre *asteriscos* se pinta en dorado.
 * No repite lo que ya muestra la portada (hitos, documentos, cifras): cuenta el porqué.
 * La misión y la visión son una propuesta: revísalas con la Junta Directiva.
 */
export const HISTORIA = {
  origen: {
    capitulo: 'El origen',
    titulo: '¿Quién cuida a quienes *cuidan*?',
    texto: 'Cada día, en los centros y puestos de salud de Lima Norte, alguien vacuna, atiende, orienta y acompaña a miles de vecinos. Esa vocación sostiene la salud de la comunidad, pero hacía falta algo más: que alguien velara también por quienes la ejercen.',
    pista: 'Desliza para conocer nuestra historia',
  },
  decision: {
    capitulo: 'Una sola voz',
    titulo: 'De muchas voces, *una sola*',
    texto: 'Nombrados y CAS de distintos establecimientos decidieron dejar de reclamar cada uno por su lado. Se reunieron, se organizaron y en febrero de 2024 le pusieron nombre a esa decisión: SIGTRASALUD Lima Norte.',
    sello: 'Nuestro sello lo dice sin palabras: seis personas distintas, *un mismo abrazo*.',
  },
  mision: {
    capitulo: 'Lo que nos guía',
    titulo: 'Defender, representar y *cuidar* a quienes cuidan',
    texto: 'Nuestra misión es representar y defender los derechos e intereses de los trabajadores de salud de la DIRIS Lima Norte, promoviendo su bienestar colectivo y fortaleciendo la unidad y la solidaridad, con un trabajo responsable y transparente.',
    // icono: unidad | solidaridad | transparencia | compromiso | respeto | participacion
    valores: [
      { icono: 'unidad', titulo: 'Unidad', texto: 'Una sola voz para todos los establecimientos.' },
      { icono: 'solidaridad', titulo: 'Solidaridad', texto: 'Nadie enfrenta solo sus problemas.' },
      { icono: 'transparencia', titulo: 'Transparencia', texto: 'Cuentas claras y decisiones informadas.' },
      { icono: 'compromiso', titulo: 'Compromiso', texto: 'Cumplimos lo que acordamos.' },
      { icono: 'respeto', titulo: 'Respeto', texto: 'Trato digno para cada trabajador.' },
      { icono: 'participacion', titulo: 'Participación', texto: 'Tu voz y tu voto construyen el sindicato.' },
    ],
  },
  vision: {
    capitulo: 'Hacia el futuro',
    titulo: 'Lo que viene lo construimos *juntos*',
    // Aparecen una tras otra desde el horizonte (lo que va entre *asteriscos* va en dorado)
    rumbo: [
      'Que cada *voz* sea escuchada',
      'Que ningún *derecho* quede atrás',
      'Cuentas *claras*, a la vista de todos',
      'Un sindicato a un *clic* de distancia',
      'Las decisiones, *entre todos*',
    ],
    texto: 'Nuestra visión: ser una organización sindical representativa, fortalecida y moderna, reconocida por su transparencia y la participación de sus integrantes, comprometida con el futuro y el bienestar de quienes cuidan la salud de Lima Norte.',
  },
  cierre: {
    frases: ['Nuestra *identidad* nos une.', 'Nuestro *compromiso* nos fortalece.', 'Nuestra *visión* nos impulsa hacia el futuro.'],
    frase: '«Unidos por nuestros derechos, comprometidos con nuestro bienestar y construyendo juntos nuestro futuro»',
    gracias: '¡Gracias por visitar nuestra página!',
    redes: 'Síguenos en nuestras redes y entérate de todo',
  },
}
