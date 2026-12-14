/*
 * «¿Puedo afiliarme?»: datos del verificador.
 * La lista de establecimientos viene del catálogo del sistema (GET /api/publico/establecimientos);
 * esta copia (los 37 de la migración V3) solo se usa si la API no responde.
 */
export const ESTABLECIMIENTOS_RESPALDO = [
  'C.S AÑO NUEVO',
  'C.S CARMEN ALTO',
  'C.S GUSTAVO LANATA',
  'C.S HUSARES DE JUNIN',
  'C.S JUAN PABLO II',
  'C.S LA ENSENADA',
  'C.S LA FLOR',
  'C.S LOS OLIVOS DE PRO',
  'C.S MARISCAL CASTILLA',
  'C.S PERU 3ERA ZONA',
  'C.S SAN JUAN DE AMANCAES',
  'C.S SAN PEDRO DE CARABAYLLO',
  'C.S SANTA LUZMILA I',
  'C.S VALDIVIEZO',
  'C.S VIRGEN DE LAS MERCEDES',
  'C.S. CARLOS PHILLIPS',
  'C.S. LUIS ALBERTO BASAIGOTIA',
  'C.S. SAN JOSE - ANCON',
  'C.S.M.C CARABAYLLO',
  'C.S.M.C QHALI KAY',
  'C.S.M.C RICHARY',
  'C.S.M.I ANCON',
  'C.S.M.I DEMA ZAPALLAL',
  'C.S.M.I JUAN PABLO II',
  'C.S.M.I LAURA RODRIGUEZ',
  'C.S.M.I LOS SUREÑOS',
  'C.S.M.I MEXICO',
  'C.S.M.I PROGRESO',
  'C.S.M.I SANTA LUZMILA II',
  'P.S 11 DE JULIO',
  'P.S JESUS OROPEZA CHONTA',
  'P.S LOS GERANIOS',
  'P.S PRIMAVERA',
  'P.S PROFAM',
  'P.S RIO SANTA',
  'SEDE ADMINISTRATIVA',
  'SMA MFR ANCON',
]

/** Opciones de cada requisito. valor vacío = no cumple. */
export const CONDICIONES = [
  { valor: 'Nombrado · D.L. 276', texto: 'Nombrado (D.L. 276)' },
  { valor: 'CAS · D.L. 1057', texto: 'CAS (D.L. 1057)' },
  { valor: '', texto: 'Otra condición' },
]
export const DOCUMENTOS = [
  { valor: 'DNI', texto: 'Sí, DNI' },
  { valor: 'Carnet de Extranjería', texto: 'Sí, Carnet de Extranjería' },
  { valor: '', texto: 'No por ahora' },
]

/** Qué decir cuando no se cumple un requisito (a confirmar por la directiva). */
export const MENSAJES_NO = {
  condicion: 'La afiliación es para trabajadores nombrados (D.L. 276) y CAS (D.L. 1057). Si tienes dudas sobre tu caso, escríbenos.',
  establecimiento: 'Afiliamos a quienes trabajan en la DIRIS Lima Norte. Si tu establecimiento pertenece a la DIRIS y no aparece, avísanos.',
  documento: 'Cuando tengas tu documento vigente, vuelve: te esperamos.',
}

/** Sin tildes y en minúsculas, para buscar «ancon» y encontrar «ANCÓN». */
export const normalizar = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
