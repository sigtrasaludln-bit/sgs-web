import type { ArteDocumento } from './artesDocumentos'
/**
 * Textos de la página pública. Edítalos aquí sin tocar el diseño.
 * Lo que está vacío ('') no se muestra. Revisa con la Junta Directiva antes de publicar.
 */
export const SITIO = {
  nombre: 'SIGTRASALUD Lima Norte',
  lema: 'Defensa laboral, beneficios y representación para quienes cuidan la salud de Lima Norte',
  // Si tienen logo, ponlo en public/logo.png y escribe aquí '/logo.png'.
  logo: '',

  quienesSomos: {
    // Tres partes: la del medio va resaltada en dorado
    frase: ['Defendemos a quienes', 'cuidan la salud', 'de Lima Norte'],
    texto: 'Representamos a los trabajadores de los centros, puestos y centros de salud mental comunitaria de la DIRIS Lima Norte. Trabajamos por condiciones dignas, el respeto de los acuerdos colectivos y el bienestar de cada afiliado y su familia.',
    regimenes: [{ nombre: 'Nombrados', ley: 'D.L. 276' }, { nombre: 'CAS', ley: 'D.L. 1057' }],
    // Registro de Organizaciones Sindicales de Servidores Públicos
    registro: { titulo: 'Sindicato inscrito en el Ministerio de Trabajo', detalle: 'ROSSP N.° 25528-2024/MTPE' },
  },

  // Pie de página
  registro: 'Organización sindical inscrita en el Registro de Organizaciones Sindicales de Servidores Públicos (ROSSP).',

  // Sección «Quiénes somos»: lo que nos mueve y nuestra historia. Las cifras (afiliados activos y establecimientos)
  // salen en vivo del sistema; si no responde, se ocultan o se usa el catálogo de respaldo.
  nosotros: {
    fundacion: '2024-02-23',
    // icono: unidad | dignidad | acuerdos | familia
    valores: [
      { icono: 'unidad', titulo: 'Unidad', texto: 'Nombrados y CAS de todos los establecimientos, juntos y con una sola voz ante la DIRIS Lima Norte.' },
      { icono: 'dignidad', titulo: 'Condiciones dignas', texto: 'Trabajamos por un trato justo, recursos suficientes y un ambiente de trabajo seguro en cada establecimiento.' },
      { icono: 'acuerdos', titulo: 'Acuerdos que se cumplen', texto: 'Vigilamos que se respeten los acuerdos colectivos y te informamos de cada avance en asambleas y comunicados.' },
      { icono: 'familia', titulo: 'Bienestar para tu familia', texto: 'Presente Navideño, convenios en salud, asesoría legal y estudios para ti y tu familia directa.' },
    ],
    // Hitos en orden; «fecha» es el texto que se muestra.
    historia: [
      { fecha: '23 de febrero de 2024', titulo: 'Nace el sindicato', texto: 'Los trabajadores de los establecimientos de salud de la DIRIS Lima Norte constituyen SIGTRASALUD Lima Norte.' },
      { fecha: '2024', titulo: 'Inscripción en el Ministerio de Trabajo', texto: 'Registro de Organizaciones Sindicales de Servidores Públicos: ROSSP N.° 25528-2024/MTPE.' },
      { fecha: '2026', titulo: 'Respaldo sindical nacional', texto: 'Resoluciones sindicales de FENTRASSALUD (N.° 002-2026-CEN) y de la CTE Perú (N.° 004-CEN-2026).' },
      { fecha: '2026', titulo: 'Resolución de la DIRIS Lima Norte', texto: 'Resolución Administrativa N.° D001249-2026-ORH-DIRIS.LN de la Oficina de Recursos Humanos.' },
      { fecha: 'Diciembre de 2026', titulo: 'Nueva web y consulta en línea', texto: 'Cada afiliado revisa sus aportes y su Presente Navideño desde cualquier lugar, con su documento.' },
    ],
  },

  afiliacion: {
    // Beneficios que se muestran en «¿Por qué afiliarme?» (icono: presente | defensa | representacion | capacitacion | convenios).
    // nuevo: muestra la etiqueta «Nuevo» y el recuadro dorado; etiquetas y enlace son opcionales.
    // «¿Por qué afiliarme?»: se editan en el panel (Web: ¿Por qué afiliarme?). Estos textos son el respaldo
    // que se muestra solo si la API no responde. abierta: la tarjeta que aparece abierta al cargar.
    beneficios: [
      { icono: 'presente', titulo: 'Presente Navideño', subtitulo: 'Entrega en tu establecimiento', encabezado: '¿Cómo funciona?',
        texto: 'Cada diciembre entregamos el Presente Navideño a los afiliados que tienen sus aportes de enero a noviembre al día. Lo recoges en tu propio establecimiento con tu DNI o CE; si te falta algún mes, puedes regularizarlo antes de la entrega.',
        etiquetas: ['S/ 2 al mes', 'Diciembre', 'En tu establecimiento'], enlace: { texto: 'Consulta si te corresponde', a: '/consulta' } },
      { icono: 'defensa', titulo: 'Defensa legal y laboral', subtitulo: 'Asesoría y acompañamiento', encabezado: '¿En qué te ayudamos?',
        texto: 'Te orientamos y acompañamos ante despidos, sanciones, procesos administrativos, cambios de condición o cualquier vulneración de tus derechos laborales, como nombrado (D.L. 276) o CAS (D.L. 1057).',
        etiquetas: ['Asesoría', 'Acompañamiento', 'Nombrados y CAS'] },
      { icono: 'representacion', titulo: 'Representación', subtitulo: 'Unidos por nuestros derechos', encabezado: 'Tu voz cuenta', abierta: true,
        texto: 'Representamos a los trabajadores ante la DIRIS Lima Norte y en la negociación colectiva: llevamos tus propuestas, defendemos los acuerdos y te informamos de cada avance en asambleas y comunicados.',
        etiquetas: ['Negociación colectiva', 'Asambleas', 'Voz y voto'], enlace: { texto: 'Ver comunicados', a: '/comunicados' } },
      { icono: 'capacitacion', titulo: 'Capacitaciones', subtitulo: 'Cursos y talleres para afiliados', encabezado: 'Sigue creciendo',
        texto: 'Organizamos cursos, talleres y charlas para tu desarrollo profesional y para que conozcas mejor tus derechos laborales. Las fechas se anuncian en los comunicados del sindicato.',
        etiquetas: ['Cursos', 'Talleres', 'Derechos laborales'], enlace: { texto: 'Ver próximas fechas', a: '/comunicados' } },
      { icono: 'convenios', titulo: 'Convenios exclusivos', subtitulo: 'Para ti y tu familia directa', encabezado: 'Beneficios para tu familia', nuevo: true,
        texto: 'Gracias a nuestros convenios, tú y tu familia directa acceden a beneficios en salud, asesoría legal y estudios con instituciones aliadas como Pro Policlínico, Roggeroni Abogados y CIDEPS.',
        etiquetas: ['Salud', 'Legal', 'Educación'], enlace: { texto: 'Ver convenios', a: '#convenios' } },
    ] as {
      icono: string; titulo: string; subtitulo: string; encabezado: string; texto: string
      nuevo?: boolean; abierta?: boolean; etiquetas?: string[]; enlace?: { texto: string; a: string }
    }[],
    requisitos: [
      'Soy nombrado (D.L. 276) o CAS (D.L. 1057)',
      'Trabajo en un EESS de la DIRIS Lima Norte',
      'Tengo mi DNI o Carnet de Extranjería',
    ],
    // imagen: ruta de una foto en public/ (p. ej. '/afiliacion/paso1.webp'); si está vacía se usa la ilustración.
    pasos: [
      { titulo: 'Verifica que puedes afiliarte', rotulo: 'Requisitos', texto: 'Pueden afiliarse los trabajadores nombrados (D.L. 276) y CAS (D.L. 1057) de cualquier establecimiento de salud de la DIRIS Lima Norte. Solo necesitas tu DNI o Carnet de Extranjería.', etiquetas: ['Nombrado', 'CAS', 'DIRIS Lima Norte'], imagen: '/afiliacion/paso1.webp' },
      { titulo: 'Llena tu hoja de afiliación', rotulo: 'Tu ficha', texto: 'Complétala en línea desde esta página o en papel con el delegado de tu establecimiento. Ten a la mano tu DNI o CE, tu cargo y tu establecimiento: toma unos 5 minutos.', etiquetas: ['En línea o en papel', 'DNI o CE', '5 minutos'], imagen: '/afiliacion/paso2.webp' },
      { titulo: 'Autoriza tu cuota', rotulo: 'Tu aporte', texto: 'Firma la autorización de descuento por planilla: S/ 12 al mes (S/ 10 de cuota sindical y S/ 2 para el Presente Navideño). Pon tu huella y entrégala a tu delegado o a la Junta Directiva.', etiquetas: ['S/ 12 al mes', 'Por planilla', 'Firma y huella'], imagen: '/afiliacion/paso3.webp' },
      { titulo: '¡Bienvenido al sindicato!', rotulo: 'Bienvenida', texto: 'Desde ese momento eres parte de SIGTRASALUD Lima Norte: con voz, voto, defensa legal y acceso a todos nuestros beneficios y convenios. Revisa tus aportes y beneficios cuando quieras en «Mi consulta».', etiquetas: ['Voz y voto', 'Defensa legal', 'Beneficios'], imagen: '/afiliacion/paso4.mp4' }, // video corto (30 cuadros por segundo); póster: paso4-poster.webp
    ],
    // Fila final de los pasos: enlace a la hoja de afiliación (usa «formulario»).
    hoja: {
      titulo: 'Abrir la hoja de afiliación',
      texto: 'Llénala en línea, revísala e imprímela (o guárdala en PDF). Después fírmala, pon tu huella y entrégala junto con la autorización de descuento.',
      etiquetas: ['Llenar en línea', 'Imprimir', 'Gratis'],
      imagen: '/afiliacion/hoja.webp', // vacía = ilustración
    },
    // Enlace a la hoja de afiliación en línea. Mientras esté vacío, la fila final dice «Hoja de afiliación: muy pronto».
    formulario: '/afiliacion/ficha',
  },

  presente: {
    // Cuando la Junta Directiva apruebe la campaña del año, actualiza aquí el año, las fechas (hora de Lima) y los montos.
    // Desde el 1 de noviembre la portada muestra los plazos y los días que faltan. Mientras el año en curso no esté aquí,
    // la web pasa sola a la campaña nueva y avisa que las fechas están por anunciarse.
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
    correo: 'sigtrasaludln@gmail.com',
    whatsapp: '51927996883', // WhatsApp principal (Secretaría General). Solo números, con código de país.
    facebook: '',       // enlace completo
    direccion: 'Cal. 7 Mz P5 Lte 31 – Urb. Pro (2da) – Los Olivos – Lima',
    // Lo que se busca en Google Maps (mapa de fondo y botón «Cómo llegar»). Si tienen las coordenadas
    // exactas del local, pueden ponerlas aquí, por ejemplo: '-11.9234,-77.0412'
    mapa: 'Calle 7 Mz P5 Lote 31, Urbanización Pro Segunda Etapa, Los Olivos, Lima, Perú',
    horario: 'Lunes a viernes de 9:00 a. m. a 4:00 p. m.',
    // Para el aviso «Abierto ahora / Cerrado» (hora de Lima). Días: 1 = lunes … 7 = domingo.
    atencion: { dias: [1, 2, 3, 4, 5], desde: 9, hasta: 16 },
    // Teléfonos de la Junta Directiva (tarjeta «Llámanos»). Solo números de 9 cifras.
    telefonos: [
      { iniciales: 'SG', cargo: 'Sec. General', numero: '927996883' },
      { iniciales: 'SO', cargo: 'Sec. de Organización', numero: '993911915' },
    ],
  },
  // Redes sociales del sindicato (enlace completo a la página del sindicato, por ejemplo
  // 'https://www.facebook.com/sigtrasaludlimanorte'). Se muestran al final de «Nuestra historia».
  // Una red vacía ('') no se muestra: así nunca se enlaza a la portada general de la red.
  // WhatsApp: el ícono abre el chat con el número de «contacto.whatsapp».
  redes: {
    facebook: '',
    instagram: '',
    tiktok: '',
    youtube: '',
    whatsapp: '',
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
