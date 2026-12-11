import type { ArteDocumento } from './artesDocumentos'
/**
 * Textos de la página pública. Edítalos aquí sin tocar el diseño.
 * Lo que está vacío ('') no se muestra. Revisa con la Junta Directiva antes de publicar.
 */
export const SITIO = {
  nombre: 'SIGTRASALUD Lima Norte',
  lema: 'Sindicato de trabajadores de los establecimientos de salud de la DIRIS Lima Norte',
  // Si tienen logo, ponlo en public/logo.png y escribe aquí '/logo.png'.
  logo: '',

  quienesSomos: [
    'Somos la organización que representa y defiende los derechos laborales de los trabajadores nombrados (D.L. 276) y CAS (D.L. 1057) de los centros, puestos y centros de salud mental comunitaria de la DIRIS Lima Norte.',
    'Trabajamos por condiciones dignas, el respeto de los acuerdos colectivos y el bienestar de cada afiliado y su familia.',
  ],
  registro: 'Organización sindical inscrita en el Registro de Organizaciones Sindicales de Servidores Públicos (ROSSP).',

  afiliacion: {
    // Beneficios que se muestran en «¿Por qué afiliarme?» (icono: presente | defensa | representacion | capacitacion)
    beneficios: [
      { icono: 'presente', titulo: 'Presente Navideño', texto: 'Cada año, para los afiliados con sus aportes al día.' },
      { icono: 'defensa', titulo: 'Defensa legal y laboral', texto: 'Asesoría ante despidos, sanciones o cambios de condición.' },
      { icono: 'representacion', titulo: 'Representación', texto: 'Tu voz ante la DIRIS Lima Norte y en la negociación colectiva.' },
      { icono: 'capacitacion', titulo: 'Capacitaciones', texto: 'Cursos y talleres para tu desarrollo profesional.' },
    ],
    requisitos: [
      'Soy nombrado (D.L. 276) o CAS (D.L. 1057)',
      'Trabajo en un EESS de la DIRIS Lima Norte',
      'Tengo mi DNI o Carnet de Extranjería',
    ],
    // imagen: ruta de una foto en public/ (p. ej. '/afiliacion/paso1.webp'); si está vacía se usa la ilustración.
    pasos: [
      { titulo: 'Verifica que puedes afiliarte', texto: 'Pueden afiliarse los trabajadores nombrados (D.L. 276) y CAS (D.L. 1057) de cualquier establecimiento de salud de la DIRIS Lima Norte.', etiquetas: ['Nombrado', 'CAS', 'DIRIS Lima Norte'], imagen: '' },
      { titulo: 'Llena tu ficha', texto: 'Con tu DNI o Carnet de Extranjería. Puedes hacerlo con el delegado de tu establecimiento o con la Junta Directiva.', etiquetas: ['DNI o CE', '5 minutos'], imagen: '' },
      { titulo: 'Autoriza tu cuota', texto: 'La cuota es de S/ 12 al mes y se descuenta por planilla: S/ 10 de cuota sindical y S/ 2 para el Presente Navideño.', etiquetas: ['S/ 12 al mes', 'Por planilla'], imagen: '' },
      { titulo: '¡Bienvenido al sindicato!', texto: 'Desde ese momento eres parte de SIGTRASALUD Lima Norte: con voz, voto y todos los beneficios.', etiquetas: [], imagen: '' },
    ],
    // Enlace al formulario de afiliación en línea. Mientras esté vacío, el botón dice «Ficha en línea: muy pronto».
    formulario: '',
  },

  presente: {
    // Fechas de la campaña: actualízalas cada año (hora de Lima). La portada muestra la cuenta regresiva
    // y la consulta muestra el plazo y los días de recojo.
    entrega: {
      anio: 2026,
      inicio: '2026-12-14T08:00:00-05:00', // inicio de la entrega (fecha y hora)
      fin: '2026-12-21',                    // último día de entrega
      limiteRegularizacion: '2026-12-13',   // último día para regularizar meses pendientes
    },
    cuotaMensual: 2,        // S/ al mes para el presente (incluido en la cuota de S/ 12)
    regularizacionMes: 2.3, // S/ por cada mes pendiente
    titulo: 'Presente Navideño',
    texto: 'Cada año, los afiliados con sus aportes de enero a noviembre al día reciben el Presente Navideño. Si te falta algún mes, puedes regularizarlo con S/ 2.30 por mes antes de la entrega. Los casos especiales los evalúa la Secretaría General.',
  },

  // Datos de contacto: deja '' lo que no tengan; no se mostrará.
  contacto: {
    correo: '',
    whatsapp: '',       // solo números, con código de país: 51987654321
    facebook: '',       // enlace completo
    direccion: '',
    horario: '',
  },
  // Documentos institucionales (sección «Documentos» de la portada). En el título, lo que va entre *asteriscos*
  // se pinta en dorado. «numero» enlaza la tarjeta con el documento publicado en el panel (módulo Documentos):
  // cuando publiques uno con ese mismo número, el botón «Ver documento» se activa solo.
  documentosInstitucionales: [
    { etiqueta: 'Constitución', titulo: 'Fundado el *23 de febrero* de 2024', numero: '', boton: 'Acta de constitución', arte: 'cubos',
      texto: 'Fecha en que los trabajadores de los establecimientos de salud de la DIRIS Lima Norte constituyeron el sindicato.' },
    { etiqueta: 'SUNAT', titulo: 'RUC N.° *20614344629*', numero: '20614344629', boton: 'Ficha RUC', arte: 'red', copiar: '20614344629',
      texto: 'Registro Único de Contribuyentes del sindicato.' },
    { etiqueta: 'FENTRASSALUD', titulo: 'Resolución Sindical\nN.° 002-2026-CEN-FENTRASSALUD', numero: '002-2026-CEN-FENTRASSALUD', boton: 'Ver documento', arte: 'malla',
      texto: 'Emitida por el Comité Ejecutivo Nacional de FENTRASSALUD.' },
    { etiqueta: 'CTE Perú', titulo: 'Resolución Sindical\nN.° 004-CEN-CTE PERÚ-2026', numero: '004-CEN-CTE PERÚ-2026', boton: 'Ver documento', arte: 'nube',
      texto: 'Emitida por el Comité Ejecutivo Nacional de la CTE Perú.' },
    { etiqueta: 'DIRIS Lima Norte', titulo: 'RA N.° D001249-2026-\nORH-DIRIS.LN', numero: 'D001249-2026-ORH-DIRIS.LN', boton: 'Ver documento', arte: 'esfera',
      texto: 'Resolución Administrativa de la Oficina de Recursos Humanos de la DIRIS Lima Norte.' },
    { etiqueta: 'Ministerio de Trabajo', titulo: 'ROSSP N.° 25528-2024/MTPE', numero: '25528-2024/MTPE', boton: 'Ver documento', arte: 'ondas',
      texto: 'Inscripción en el Registro de Organizaciones Sindicales de Servidores Públicos.' },
  ] as { etiqueta: string; titulo: string; numero: string; boton: string; arte: ArteDocumento; texto: string; copiar?: string }[],
}
